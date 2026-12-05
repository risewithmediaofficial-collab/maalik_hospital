import mongoose from 'mongoose'
import { Booking } from '../models/Booking.js'
import {
  VALID_MODES,
  VALID_TYPES,
  VALID_STATUSES,
  normalizePhone,
  generateBookingReference,
  validateBookingPayload,
  computeSlotAvailability,
  isSameSlotScope,
} from '../bookingCore.js'

export async function getSlotAvailability({ date, mode, type, department }) {
  const cleanMode = VALID_MODES.includes(mode) ? mode : 'offline'
  const cleanType = VALID_TYPES.includes(type) ? type : 'consultation'

  const existing = await Booking.find({
    booking_date: date,
    booking_mode: cleanMode,
    booking_type: cleanType,
    status: { $ne: 'cancelled' },
  }).lean()

  const slots = computeSlotAvailability(existing, {
    date,
    mode: cleanMode,
    type: cleanType,
    department: department || '',
  })

  return {
    date,
    mode: cleanMode,
    type: cleanType,
    department: department || '',
    slots,
  }
}

export async function createSlotBooking(payload, user = null) {
  const { valid, errors, data } = validateBookingPayload(payload)
  if (!valid) {
    throw Object.assign(new Error(errors[0]), { statusCode: 400, errors })
  }

  const existing = await Booking.find({
    booking_date: data.date,
    booking_mode: data.bookingMode,
    booking_type: data.bookingType,
    time_slot: data.slot,
    status: { $ne: 'cancelled' },
  }).lean()

  const conflict = existing.find((b) =>
    isSameSlotScope(b, {
      date: data.date,
      mode: data.bookingMode,
      type: data.bookingType,
      department: data.department,
    })
  )

  if (conflict) {
    throw Object.assign(
      new Error(
        `The ${data.slot} (${data.bookingMode}) slot on ${data.date} is already booked. Please choose another slot.`
      ),
      { statusCode: 409 }
    )
  }

  const booking = await Booking.create({
    reference: generateBookingReference(data.date),
    userId: user?.sub && mongoose.Types.ObjectId.isValid(user.sub) ? user.sub : null,
    booking_type: data.bookingType,
    booking_mode: data.bookingMode,
    department: data.department,
    doctor_name: data.doctorName,
    test_name: data.testName,
    booking_date: data.date,
    time_slot: data.slot,
    patient_name: data.patientName,
    phone: data.phone,
    email: data.email,
    notes: data.notes,
    status: 'confirmed',
  })

  return booking.toApiObject()
}

export async function listSlotBookings({ ref = '', phone = '', date = '', mode = '', mine = false }, user = null) {
  const filter = {}
  const cleanRef = String(ref || '').trim().toUpperCase()
  const cleanPhone = normalizePhone(phone)
  const cleanDate = String(date || '').trim()

  if (cleanRef) filter.reference = cleanRef
  if (cleanDate) filter.booking_date = cleanDate
  if (VALID_MODES.includes(mode)) filter.booking_mode = mode
  if (mine && user?.sub) {
    filter.$or = [
      { userId: user.sub },
      ...(user.phone ? [{ phone: user.phone }] : []),
    ]
  }

  const rows = await Booking.find(filter).sort({ created_at: -1 }).limit(100)
  let mapped = rows.map((r) => r.toApiObject())

  if (cleanPhone) {
    mapped = mapped.filter((b) => normalizePhone(b.phone).includes(cleanPhone))
  }
  return mapped
}

export async function updateSlotBookingStatus(idOrRef, status) {
  const cleanStatus = String(status || '').trim()
  if (!VALID_STATUSES.includes(cleanStatus)) {
    throw Object.assign(new Error('Invalid status value.'), { statusCode: 400 })
  }

  const query = mongoose.Types.ObjectId.isValid(idOrRef)
    ? { _id: idOrRef }
    : { reference: String(idOrRef || '').trim().toUpperCase() }

  const booking = await Booking.findOneAndUpdate(
    query,
    { $set: { status: cleanStatus } },
    { new: true }
  )

  if (!booking) {
    throw Object.assign(new Error('Booking not found.'), { statusCode: 404 })
  }

  return booking.toApiObject()
}
