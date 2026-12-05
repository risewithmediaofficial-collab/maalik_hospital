import bcrypt from 'bcryptjs'
import { User } from '../models/User.js'
import { normalizePhone } from '../bookingCore.js'
import { signAuthToken } from '../middleware/auth.js'

export async function registerUser({ name, email, phone, password }) {
  const cleanName = String(name || '').trim()
  const cleanEmail = String(email || '').trim().toLowerCase()
  const cleanPhone = normalizePhone(phone)
  const rawPassword = String(password || '')

  if (cleanName.length < 2) {
    throw Object.assign(new Error('Full name is required.'), { statusCode: 400 })
  }
  if (cleanPhone.length < 10) {
    throw Object.assign(new Error('Valid 10-digit phone number is required.'), { statusCode: 400 })
  }
  if (rawPassword.length < 6) {
    throw Object.assign(new Error('Password must be at least 6 characters.'), { statusCode: 400 })
  }

  const existingByPhone = await User.findOne({ phone: cleanPhone })
  if (existingByPhone) {
    throw Object.assign(new Error('An account with this phone number already exists.'), { statusCode: 409 })
  }

  if (cleanEmail) {
    const existingByEmail = await User.findOne({ email: cleanEmail })
    if (existingByEmail) {
      throw Object.assign(new Error('An account with this email already exists.'), { statusCode: 409 })
    }
  }

  const passwordHash = await bcrypt.hash(rawPassword, 10)
  const user = await User.create({
    name: cleanName,
    ...(cleanEmail ? { email: cleanEmail } : {}),
    phone: cleanPhone,
    passwordHash,
    role: 'patient',
  })

  const token = signAuthToken(user)
  return { user: user.toSafeObject(), token }
}

export async function loginUser({ identifier, password }) {
  const rawIdentifier = String(identifier || '').trim()
  const rawPassword = String(password || '')

  if (!rawIdentifier || !rawPassword) {
    throw Object.assign(new Error('Phone/email and password are required.'), { statusCode: 400 })
  }

  const normalizedPhone = normalizePhone(rawIdentifier)
  const query = rawIdentifier.includes('@')
    ? { email: rawIdentifier.toLowerCase() }
    : { phone: normalizedPhone }

  const user = await User.findOne(query)
  if (!user) {
    throw Object.assign(new Error('Invalid credentials.'), { statusCode: 401 })
  }

  const matches = await bcrypt.compare(rawPassword, user.passwordHash)
  if (!matches) {
    throw Object.assign(new Error('Invalid credentials.'), { statusCode: 401 })
  }

  const token = signAuthToken(user)
  return { user: user.toSafeObject(), token }
}

export async function getUserById(userId) {
  const user = await User.findById(userId)
  if (!user) {
    throw Object.assign(new Error('User not found.'), { statusCode: 404 })
  }
  return user.toSafeObject()
}
