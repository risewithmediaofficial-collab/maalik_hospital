import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import { User } from '../models/User.js'
import { Booking } from '../models/Booking.js'
import { BlockedSlot } from '../models/BlockedSlot.js'
import { Medicine } from '../models/Medicine.js'
import { normalizePhone, VALID_STATUSES } from '../bookingCore.js'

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

export async function saveBookingConsultation(bookingIdOrRef, payload, doctorUser) {
  const query = mongoose.Types.ObjectId.isValid(bookingIdOrRef)
    ? { _id: bookingIdOrRef }
    : { reference: String(bookingIdOrRef || '').trim().toUpperCase() }

  const booking = await Booking.findOne(query)
  if (!booking) {
    throw Object.assign(new Error('Booking not found.'), { statusCode: 404 })
  }

  const nextStatus =
    payload?.status && VALID_STATUSES.includes(payload.status)
      ? payload.status
      : 'completed'

  const cleanMeds = Array.isArray(payload?.medications)
    ? payload.medications
        .filter((m) => String(m?.name || '').trim())
        .map((m) => ({
          name: String(m.name || '').trim(),
          dosage: String(m.dosage || '').trim(),
          duration: String(m.duration || '').trim(),
          instructions: String(m.instructions || '').trim(),
        }))
    : []

  const cleanLabs = Array.isArray(payload?.labTests)
    ? payload.labTests.map((t) => String(t || '').trim()).filter(Boolean)
    : []

  booking.consultation = {
    vitals: {
      bp: String(payload?.vitals?.bp || '').trim(),
      pulse: String(payload?.vitals?.pulse || '').trim(),
      temp: String(payload?.vitals?.temp || '').trim(),
      spo2: String(payload?.vitals?.spo2 || '').trim(),
      weight: String(payload?.vitals?.weight || '').trim(),
    },
    symptoms: String(payload?.symptoms || '').trim(),
    diagnosis: String(payload?.diagnosis || '').trim(),
    medications: cleanMeds,
    labTests: cleanLabs,
    advice: String(payload?.advice || '').trim(),
    followUpDate: String(payload?.followUpDate || '').trim(),
    handwrittenNote: String(payload?.handwrittenNote || ''),
    doctorName: doctorUser?.name || booking.doctor_name || '',
    updatedAt: new Date(),
  }

  if (payload?.video_link !== undefined) {
    booking.video_link = String(payload.video_link || '').trim()
  }
  booking.status = nextStatus

  await booking.save()
  return booking.toApiObject()
}

export async function listBlockedSlots() {
  const docs = await BlockedSlot.find({}).sort({ date: 1, time_slot: 1 }).limit(100)
  return docs.map((d) => d.toApiObject())
}

export async function createBlockedSlot(payload, user) {
  const date = String(payload?.date || '').trim()
  const timeSlot = String(payload?.time_slot || '').trim()
  const mode = ['all', 'online', 'offline'].includes(payload?.mode) ? payload.mode : 'all'
  const department = String(payload?.department || '').trim()
  const reason = String(payload?.reason || 'Doctor unavailable').trim()

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw Object.assign(new Error('Valid date (YYYY-MM-DD) is required.'), { statusCode: 400 })
  }
  if (!timeSlot) {
    throw Object.assign(new Error('Time slot or "ALL" is required.'), { statusCode: 400 })
  }

  const doc = await BlockedSlot.create({
    date,
    time_slot: timeSlot,
    mode,
    department,
    reason,
    createdBy: user?.sub && mongoose.Types.ObjectId.isValid(user.sub) ? user.sub : null,
    doctorName: user?.name || '',
  })

  return doc.toApiObject()
}

export async function deleteBlockedSlot(id) {
  const deleted = await BlockedSlot.findByIdAndDelete(id)
  if (!deleted) {
    throw Object.assign(new Error('Blocked slot not found.'), { statusCode: 404 })
  }
  return { deletedId: id }
}

export async function listMedicines() {
  const docs = await Medicine.find({}).sort({ name: 1 })
  return docs.map((d) => d.toApiObject())
}

export async function createMedicine(payload) {
  const name = String(payload?.name || '').trim()
  if (name.length < 2) {
    throw Object.assign(new Error('Medicine name is required.'), { statusCode: 400 })
  }

  const existing = await Medicine.findOne({ name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') })
  if (existing) {
    throw Object.assign(new Error('This medicine is already in the catalog.'), { statusCode: 409 })
  }

  const doc = await Medicine.create({
    name,
    defaultDosage: String(payload?.defaultDosage || '1-0-1').trim(),
    defaultDuration: String(payload?.defaultDuration || '5 days').trim(),
    defaultInstructions: String(payload?.defaultInstructions || 'After food').trim(),
    category: String(payload?.category || 'Tablet').trim(),
  })

  return doc.toApiObject()
}

export async function deleteMedicine(id) {
  const deleted = await Medicine.findByIdAndDelete(id)
  if (!deleted) {
    throw Object.assign(new Error('Medicine not found.'), { statusCode: 404 })
  }
  return { deletedId: id }
}

export async function deleteBooking(idOrRef) {
  const query = mongoose.isValidObjectId(idOrRef)
    ? { _id: idOrRef }
    : { reference: idOrRef }
  const deleted = await Booking.findOneAndDelete(query)
  if (!deleted) {
    throw Object.assign(new Error('Booking not found.'), { statusCode: 404 })
  }
  return { deletedId: deleted._id.toString() }
}
