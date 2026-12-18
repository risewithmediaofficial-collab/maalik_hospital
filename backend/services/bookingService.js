import mongoose from 'mongoose'
import { Booking } from '../models/Booking.js'
import { BlockedSlot } from '../models/BlockedSlot.js'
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

  const [existing, blockedDocs] = await Promise.all([
    Booking.find({
      booking_date: date,
      booking_mode: cleanMode,
      booking_type: cleanType,
      status: { $ne: 'cancelled' },
    }).lean(),
    BlockedSlot.find({
      date,
      mode: { $in: ['all', cleanMode] },
    }).lean(),
  ])

  const rawSlots = computeSlotAvailability(existing, {
    date,
    mode: cleanMode,
    type: cleanType,
    department: department || '',
  })

  const slots = rawSlots.map((slotObj) => {
    const matchedBlock = blockedDocs.find((blk) => {
      const slotMatches = blk.time_slot === 'ALL' || blk.time_slot === slotObj.time
      const deptMatches =
        !blk.department ||
        !department ||
        blk.department.toLowerCase() === department.toLowerCase()
      return slotMatches && deptMatches
    })
    if (matchedBlock) {
      return {
        ...slotObj,
        available: false,
        blocked: true,
        reason: matchedBlock.reason || 'Doctor unavailable',
      }
    }
    return slotObj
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

  const blocked = await BlockedSlot.findOne({
    date: data.date,
    mode: { $in: ['all', data.bookingMode] },
    time_slot: { $in: ['ALL', data.slot] },
    ...(data.department
      ? { $or: [{ department: '' }, { department: data.department }] }
      : {}),
  }).lean()

  if (blocked) {
    throw Object.assign(
      new Error(
        `The ${data.slot} slot on ${data.date} is currently unavailable (${blocked.reason || 'Doctor unavailable'}).`
      ),
      { statusCode: 409 }
    )
  }

  const reference = generateBookingReference(data.date)
  const defaultVideoLink =
    data.bookingMode === 'online'
      ? `https://meet.jit.si/MalikLifeCare-${reference}`
      : ''

  const booking = await Booking.create({
    reference,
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
    video_link: defaultVideoLink,
    status: 'confirmed',
  })

  return booking.toApiObject()
}

export async function listSlotBookings({ ref = '', phone = '', date = '', mode = '', mine = false }, user = null) {
  const filter = {}
  const cleanRef = String(ref || '').trim().toUpperCase()
  const cleanPhone = normalizePhone(phone)
  const cleanDate = String(date || '').trim()
  const isStaff = user && ['admin', 'doctor'].includes(user.role)

  if (!isStaff) {
    if (user?.sub && (mine || (!cleanRef && !cleanPhone))) {
      filter.$or = [
        { userId: user.sub },
        ...(user.phone ? [{ phone: normalizePhone(user.phone) }] : []),
      ]
    } else if (cleanRef) {
      filter.reference = cleanRef
      if (cleanPhone.length >= 10) {
        filter.phone = cleanPhone
      }
    } else if (cleanPhone.length >= 10) {
      filter.phone = cleanPhone
    } else {
      return []
    }
  } else {
    if (cleanRef) filter.reference = cleanRef
    if (cleanDate) filter.booking_date = cleanDate
    if (mine && user?.sub) {
      filter.$or = [
        { userId: user.sub },
        ...(user.phone ? [{ phone: normalizePhone(user.phone) }] : []),
      ]
    }
  }

  if (VALID_MODES.includes(mode)) filter.booking_mode = mode

  const rows = await Booking.find(filter).sort({ created_at: -1 }).limit(100)
  let mapped = rows.map((r) => r.toApiObject())

  if (isStaff && cleanPhone) {
    mapped = mapped.filter((b) => normalizePhone(b.phone).includes(cleanPhone))
  }
  return mapped
}

export async function updateSlotBookingStatus(idOrRef, status, user = null) {
  const cleanStatus = String(status || '').trim()
  if (!VALID_STATUSES.includes(cleanStatus)) {
    throw Object.assign(new Error('Invalid status value.'), { statusCode: 400 })
  }

  const query = mongoose.Types.ObjectId.isValid(idOrRef)
    ? { _id: idOrRef }
    : { reference: String(idOrRef || '').trim().toUpperCase() }

  const existing = await Booking.findOne(query)
  if (!existing) {
    throw Object.assign(new Error('Booking not found.'), { statusCode: 404 })
  }

  const isStaff = user && ['admin', 'doctor'].includes(user.role)
  if (!isStaff) {
    const ownsById = user?.sub && existing.userId && existing.userId.toString() === user.sub
    const ownsByPhone =
      user?.phone && normalizePhone(existing.phone) === normalizePhone(user.phone)
    if (!ownsById && !ownsByPhone) {
      throw Object.assign(new Error('Access denied. You can only update your own bookings.'), {
        statusCode: 403,
      })
    }
    if (cleanStatus !== 'cancelled') {
      throw Object.assign(new Error('Patients can only cancel their own bookings.'), {
        statusCode: 403,
      })
    }
  }

  existing.status = cleanStatus
  await existing.save()

  return existing.toApiObject()
}
