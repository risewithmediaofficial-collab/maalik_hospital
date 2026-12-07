/* Shared slot schedules, validation, and availability helpers for Node & Cloudflare Worker */

export const CONSULTATION_SLOTS = [
  '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM',
  '11:00 AM', '11:30 AM', '12:00 PM', '12:30 PM',
  '02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM',
  '04:00 PM', '04:30 PM', '05:00 PM', '05:30 PM',
  '06:00 PM', '06:30 PM', '07:00 PM',
]

export const LAB_SLOTS = [
  '08:00 AM', '08:30 AM', '09:00 AM', '09:30 AM',
  '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM',
  '02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM',
  '04:00 PM', '04:30 PM',
]

export const VALID_MODES = ['online', 'offline']
export const VALID_TYPES = ['consultation', 'lab']
export const VALID_STATUSES = ['confirmed', 'in_consultation', 'completed', 'cancelled', 'no_show']

export function getSlotsForType(bookingType) {
  return bookingType === 'lab' ? LAB_SLOTS : CONSULTATION_SLOTS
}

export function normalizePhone(phone) {
  return String(phone || '').replace(/\D/g, '')
}

export function generateBookingReference(dateStr) {
  const compactDate = String(dateStr || '').replace(/-/g, '') || '00000000'
  const rand = Math.floor(1000 + Math.random() * 9000)
  return `MLC-${compactDate}-${rand}`
}

export function generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `bk_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
}

export function validateBookingPayload(body) {
  const errors = []
  const bookingType = VALID_TYPES.includes(body?.bookingType) ? body.bookingType : 'consultation'
  const bookingMode = VALID_MODES.includes(body?.bookingMode) ? body.bookingMode : ''
  const date = String(body?.date || '').trim()
  const slot = String(body?.slot || '').trim()
  const patientName = String(body?.patientName || '').trim()
  const phone = String(body?.phone || '').trim()
  const email = String(body?.email || '').trim()
  const department = String(body?.department || '').trim()
  const doctorName = String(body?.doctorName || '').trim()
  const testName = String(body?.testName || '').trim()
  const notes = String(body?.notes || '').trim()

  if (!bookingMode) {
    errors.push('Booking mode must be "online" or "offline".')
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    errors.push('Valid date (YYYY-MM-DD) is required.')
  }
  const allowedSlots = getSlotsForType(bookingType)
  if (!allowedSlots.includes(slot)) {
    errors.push('Please select a valid time slot.')
  }
  if (patientName.length < 2) {
    errors.push('Patient name is required.')
  }
  if (normalizePhone(phone).length < 10) {
    errors.push('Valid 10-digit phone number is required.')
  }
  if (bookingType === 'consultation' && !department) {
    errors.push('Please select a department for consultation.')
  }
  if (bookingType === 'lab' && !testName) {
    errors.push('Please select a diagnostic test.')
  }

  return {
    valid: errors.length === 0,
    errors,
    data: {
      bookingType,
      bookingMode,
      department,
      doctorName,
      testName,
      date,
      slot,
      patientName,
      phone,
      email,
      notes,
    },
  }
}

export function isSameSlotScope(booking, { date, mode, type, department }) {
  if (booking.status === 'cancelled') return false
  if (booking.booking_date !== date) return false
  if (booking.booking_mode !== mode) return false
  if (booking.booking_type !== type) return false
  if (type === 'consultation' && department) {
    return (booking.department || '').toLowerCase() === department.toLowerCase()
  }
  return true
}

export function computeSlotAvailability(bookings, { date, mode, type, department }) {
  const baseSlots = getSlotsForType(type)
  const capacity = 1

  return baseSlots.map((time) => {
    const bookedCount = bookings.filter(
      (b) => b.time_slot === time && isSameSlotScope(b, { date, mode, type, department })
    ).length
    const remaining = Math.max(0, capacity - bookedCount)
    return {
      time,
      available: remaining > 0,
      bookedCount,
      capacity,
      remaining,
    }
  })
}
