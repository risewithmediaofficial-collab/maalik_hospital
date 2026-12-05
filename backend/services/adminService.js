import bcrypt from 'bcryptjs'
import { User } from '../models/User.js'
import { Booking } from '../models/Booking.js'
import { normalizePhone } from '../bookingCore.js'

const ASSIGNABLE_ROLES = ['patient', 'doctor', 'staff', 'admin']

export async function getAdminOverview(requestingUser) {
  const isAdmin = requestingUser.role === 'admin'
  let bookingFilter = {}

  if (!isAdmin && requestingUser.role === 'doctor') {
    const docUser = await User.findById(requestingUser.sub).lean()
    const clauses = [{ doctor_name: requestingUser.name }]
    if (docUser?.speciality) {
      clauses.push({ department: docUser.speciality })
    }
    bookingFilter = { $or: clauses }
  }

  const bookings = await Booking.find(bookingFilter).sort({ created_at: -1 }).limit(200)
  const mappedBookings = bookings.map((b) => b.toApiObject())

  const stats = {
    totalBookings: mappedBookings.length,
    onlineBookings: mappedBookings.filter((b) => b.booking_mode === 'online').length,
    offlineBookings: mappedBookings.filter((b) => b.booking_mode === 'offline').length,
    confirmedCount: mappedBookings.filter((b) => b.status === 'confirmed').length,
    completedCount: mappedBookings.filter((b) => b.status === 'completed').length,
    cancelledCount: mappedBookings.filter((b) => b.status === 'cancelled').length,
  }

  if (isAdmin) {
    stats.totalUsers = await User.countDocuments()
    stats.doctorCount = await User.countDocuments({ role: 'doctor' })
  }

  return { stats, bookings: mappedBookings }
}

export async function listAllUsers() {
  const users = await User.find({}).sort({ createdAt: -1 })
  return users.map((u) => u.toSafeObject())
}

export async function createStaffOrDoctorAccount({
  name,
  phone,
  email,
  password,
  role = 'doctor',
  speciality = '',
}) {
  const cleanName = String(name || '').trim()
  const cleanPhone = normalizePhone(phone)
  const cleanEmail = String(email || '').trim().toLowerCase()
  const rawPassword = String(password || '')
  const cleanRole = ASSIGNABLE_ROLES.includes(role) ? role : 'doctor'

  if (cleanName.length < 2) {
    throw Object.assign(new Error('Name is required.'), { statusCode: 400 })
  }
  if (cleanPhone.length < 10) {
    throw Object.assign(new Error('Valid 10-digit phone number is required.'), { statusCode: 400 })
  }
  if (rawPassword.length < 6) {
    throw Object.assign(new Error('Password must be at least 6 characters.'), { statusCode: 400 })
  }

  const existing = await User.findOne({
    $or: [
      { phone: cleanPhone },
      ...(cleanEmail ? [{ email: cleanEmail }] : []),
    ],
  })
  if (existing) {
    throw Object.assign(new Error('A user with this phone or email already exists.'), { statusCode: 409 })
  }

  const passwordHash = await bcrypt.hash(rawPassword, 10)
  const user = await User.create({
    name: cleanName,
    phone: cleanPhone,
    ...(cleanEmail ? { email: cleanEmail } : {}),
    passwordHash,
    role: cleanRole,
    speciality: String(speciality || '').trim(),
  })

  return user.toSafeObject()
}

export async function updateUserAccess(userId, { role, speciality }) {
  const update = {}
  if (role !== undefined) {
    if (!ASSIGNABLE_ROLES.includes(role)) {
      throw Object.assign(new Error('Invalid role value.'), { statusCode: 400 })
    }
    update.role = role
  }
  if (speciality !== undefined) {
    update.speciality = String(speciality).trim()
  }

  const user = await User.findByIdAndUpdate(userId, { $set: update }, { new: true })
  if (!user) {
    throw Object.assign(new Error('User not found.'), { statusCode: 404 })
  }
  return user.toSafeObject()
}

export async function deleteUserAccount(targetUserId, currentUserId) {
  if (targetUserId === currentUserId) {
    throw Object.assign(new Error('You cannot delete your own active admin account.'), { statusCode: 400 })
  }
  const deleted = await User.findByIdAndDelete(targetUserId)
  if (!deleted) {
    throw Object.assign(new Error('User not found.'), { statusCode: 404 })
  }
  return { deletedId: targetUserId }
}
