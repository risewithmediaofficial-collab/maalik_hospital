import crypto from 'node:crypto'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import OtpVerification from '../models/OtpVerification.js'
import LifeCareEnquiry from '../models/LifeCareEnquiry.js'
import LifeCareQuestion from '../models/LifeCareQuestion.js'
import { User } from '../models/User.js'
import { Booking } from '../models/Booking.js'
import { generateBookingReference } from '../bookingCore.js'
import {
  LIFE_CARE_INTRO_VIDEO_URL,
  LIFE_CARE_QUESTIONS,
} from '../config/lifeCareQuestions.js'
import { getJwtSecret } from '../middleware/auth.js'

const OTP_EXPIRY_SECONDS = 5 * 60 // 5 minutes
const RESEND_COOLDOWN_SECONDS = 30
const MAX_RESENDS_PER_WINDOW = 3
const RESEND_WINDOW_MS = 15 * 60 * 1000 // 15 minutes
const MAX_VERIFY_ATTEMPTS = 5
const VALID_STATUSES = ['New', 'In Progress', 'Resolved']
const MAX_ATTACHMENTS = 2
const MAX_ATTACHMENT_DATA_LENGTH = 3 * 1024 * 1024 // ~2.2MB binary in base64

function createError(message, statusCode = 400) {
  const err = new Error(message)
  err.statusCode = statusCode
  return err
}

export function normalizePhone(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '')
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2)
  }
  return digits
}

function hashOtp(phone, otp) {
  return crypto
    .createHmac('sha256', getJwtSecret())
    .update(`${phone}:${otp}`)
    .digest('hex')
}

function generateTicketId() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  const rand = crypto.randomInt(1000, 9999)
  return `LCH-${y}${m}${d}-${rand}`
}

async function generateUniqueTicketId() {
  for (let i = 0; i < 6; i += 1) {
    const candidate = generateTicketId()
    const exists = await LifeCareEnquiry.exists({ ticketId: candidate })
    if (!exists) return candidate
  }
  return `LCH-${Date.now().toString().slice(-8)}`
}

async function dispatchNotificationWebhook(eventType, payload) {
  const url =
    eventType === 'otp'
      ? process.env.SMS_WEBHOOK_URL || ''
      : process.env.WHATSAPP_WEBHOOK_URL || process.env.SMS_WEBHOOK_URL || ''

  if (!url) return

  try {
    await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event: eventType, ...payload }),
    })
  } catch (err) {
    console.warn(`[Notification Webhook:${eventType}] failed:`, err.message)
  }
}

function serializeQuestion(doc) {
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : doc
  return {
    id: obj.questionId,
    _id: obj._id.toString(),
    questionId: obj.questionId,
    label: obj.label,
    type: obj.type,
    required: Boolean(obj.required),
    placeholder: obj.placeholder || '',
    options: obj.options || [],
    optionsFrom: obj.optionsFrom || '',
    conditionalOn:
      obj.conditionalOn?.questionId && obj.conditionalOn?.equals
        ? {
            questionId: obj.conditionalOn.questionId,
            equals: obj.conditionalOn.equals,
          }
        : null,
    order: obj.order ?? 0,
    active: obj.active !== false,
  }
}

export async function ensureDefaultLifeCareQuestions() {
  for (let idx = 0; idx < LIFE_CARE_QUESTIONS.length; idx += 1) {
    const q = LIFE_CARE_QUESTIONS[idx]
    const exists = await LifeCareQuestion.findOne({ questionId: q.id })
    if (!exists) {
      await LifeCareQuestion.create({
        questionId: q.id,
        label: q.label,
        type: q.type,
        required: Boolean(q.required),
        placeholder: q.placeholder || '',
        options: q.options || [],
        optionsFrom: q.optionsFrom || '',
        conditionalOn: q.conditionalOn
          ? { questionId: q.conditionalOn.questionId, equals: q.conditionalOn.equals }
          : { questionId: '', equals: '' },
        order: idx + 1,
        active: true,
      })
    } else if (['doctor_preference', 'previous_doctor', 'preferred_doctor'].includes(q.id)) {
      exists.label = q.label
      exists.options = q.options || []
      exists.optionsFrom = q.optionsFrom || ''
      exists.conditionalOn = q.conditionalOn
        ? { questionId: q.conditionalOn.questionId, equals: q.conditionalOn.equals }
        : { questionId: '', equals: '' }
      exists.order = idx + 1
      await exists.save()
    }
  }
}

function isQuestionConditionMet(question, allQuestionsMap, answersMap) {
  let current = question
  const visited = new Set()
  while (current?.conditionalOn?.questionId) {
    const parentId = current.conditionalOn.questionId
    if (visited.has(parentId)) break
    visited.add(parentId)
    const parentVal = String(answersMap[parentId] || '').trim()
    if (parentVal !== current.conditionalOn.equals) {
      return false
    }
    current = allQuestionsMap.get(parentId)
  }
  return true
}

export async function getLifeCareConfig() {
  await ensureDefaultLifeCareQuestions()
  const [docs, doctorUsers] = await Promise.all([
    LifeCareQuestion.find({ active: true }).sort({ order: 1, createdAt: 1 }).lean(),
    User.find({ role: 'doctor' }).select('name speciality').sort({ name: 1 }).lean(),
  ])

  const doctorLabels = doctorUsers.map((d) =>
    d.speciality ? `${d.name} (${d.speciality})` : d.name
  )

  const questions = docs.map((doc) => {
    const serialized = serializeQuestion(doc)
    if (serialized.optionsFrom === 'doctors') {
      if (serialized.questionId === 'previous_doctor') {
        serialized.options = [...doctorLabels, 'Other / Outside Doctor']
      } else {
        serialized.options = [...doctorLabels, 'Any Available Specialist']
      }
    }
    return serialized
  })

  return {
    introVideoUrl: LIFE_CARE_INTRO_VIDEO_URL,
    questions,
    doctors: doctorLabels,
  }
}

export async function listAllLifeCareQuestions() {
  await ensureDefaultLifeCareQuestions()
  const docs = await LifeCareQuestion.find().sort({ order: 1, createdAt: 1 }).lean()
  return docs.map(serializeQuestion)
}

export async function createLifeCareQuestion(body = {}) {
  await ensureDefaultLifeCareQuestions()
  const label = String(body.label || '').trim()
  if (!label) throw createError('Question label is required.', 400)

  const count = await LifeCareQuestion.countDocuments()
  const rawId = String(body.questionId || `q_${Date.now().toString().slice(-6)}`)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')

  const options = Array.isArray(body.options)
    ? body.options.map((o) => String(o).trim()).filter(Boolean)
    : String(body.options || '')
        .split(',')
        .map((o) => o.trim())
        .filter(Boolean)

  const doc = await LifeCareQuestion.create({
    questionId: rawId,
    label,
    type: ['select', 'radio', 'date', 'textarea', 'text'].includes(body.type)
      ? body.type
      : 'text',
    required: body.required !== false,
    placeholder: String(body.placeholder || '').trim(),
    options,
    conditionalOn:
      body.conditionalOn?.questionId && body.conditionalOn?.equals
        ? {
            questionId: String(body.conditionalOn.questionId).trim(),
            equals: String(body.conditionalOn.equals).trim(),
          }
        : { questionId: '', equals: '' },
    order: Number.isFinite(Number(body.order)) ? Number(body.order) : count + 1,
    active: body.active !== false,
  })
  return serializeQuestion(doc)
}

export async function updateLifeCareQuestion(id, body = {}) {
  const doc = await LifeCareQuestion.findById(id)
  if (!doc) throw createError('Question not found.', 404)

  if (body.label !== undefined) doc.label = String(body.label).trim()
  if (body.type !== undefined && ['select', 'radio', 'date', 'textarea', 'text'].includes(body.type)) {
    doc.type = body.type
  }
  if (body.required !== undefined) doc.required = Boolean(body.required)
  if (body.placeholder !== undefined) doc.placeholder = String(body.placeholder).trim()
  if (body.options !== undefined) {
    doc.options = Array.isArray(body.options)
      ? body.options.map((o) => String(o).trim()).filter(Boolean)
      : String(body.options || '')
          .split(',')
          .map((o) => o.trim())
          .filter(Boolean)
  }
  if (body.order !== undefined) doc.order = Number(body.order) || 0
  if (body.active !== undefined) doc.active = Boolean(body.active)
  if (body.conditionalOn !== undefined) {
    doc.conditionalOn =
      body.conditionalOn?.questionId && body.conditionalOn?.equals
        ? {
            questionId: String(body.conditionalOn.questionId).trim(),
            equals: String(body.conditionalOn.equals).trim(),
          }
        : { questionId: '', equals: '' }
  }

  await doc.save()
  return serializeQuestion(doc)
}

export async function deleteLifeCareQuestion(id) {
  const deleted = await LifeCareQuestion.findByIdAndDelete(id)
  if (!deleted) throw createError('Question not found.', 404)
  return { ok: true }
}

export async function sendLifeCareOtp({ name, phone }) {
  const cleanName = String(name || '').trim()
  const cleanPhone = normalizePhone(phone)

  if (cleanName.length < 2) {
    throw createError('Please enter your full name (at least 2 characters).', 400)
  }
  if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
    throw createError('Please enter a valid 10-digit Indian mobile number.', 400)
  }

  const now = new Date()
  const existing = await OtpVerification.findOne({ phone: cleanPhone, consumed: false }).sort({
    createdAt: -1,
  })

  if (existing) {
    const secondsSinceLastSend = Math.floor((now - existing.lastSentAt) / 1000)
    if (secondsSinceLastSend < RESEND_COOLDOWN_SECONDS) {
      const waitSec = RESEND_COOLDOWN_SECONDS - secondsSinceLastSend
      throw createError(`Please wait ${waitSec}s before requesting a new OTP.`, 429)
    }

    const windowExpired = now - existing.windowStartedAt > RESEND_WINDOW_MS
    const nextResendCount = windowExpired ? 0 : existing.resendCount + 1
    if (!windowExpired && nextResendCount > MAX_RESENDS_PER_WINDOW) {
      throw createError(
        'OTP resend limit reached. Please try again after 15 minutes.',
        429
      )
    }

    const otp = String(crypto.randomInt(100000, 999999))
    existing.name = cleanName
    existing.otpHash = hashOtp(cleanPhone, otp)
    existing.expiresAt = new Date(now.getTime() + OTP_EXPIRY_SECONDS * 1000)
    existing.attempts = 0
    existing.resendCount = nextResendCount
    existing.windowStartedAt = windowExpired ? now : existing.windowStartedAt
    existing.lastSentAt = now
    existing.verified = false
    existing.verifiedAt = null
    await existing.save()

    console.log(`[LifeCareHelp OTP] ${cleanPhone} (${cleanName}): ${otp}`)
    await dispatchNotificationWebhook('otp', { phone: cleanPhone, name: cleanName, otp })

    return {
      ok: true,
      message: `OTP sent to ${cleanPhone}. Valid for 5 minutes.`,
      expiresInSeconds: OTP_EXPIRY_SECONDS,
      cooldownSeconds: RESEND_COOLDOWN_SECONDS,
      resendsRemaining: Math.max(0, MAX_RESENDS_PER_WINDOW - nextResendCount),
      ...(process.env.NODE_ENV !== 'production' && process.env.SMS_GATEWAY_ENABLED !== 'true'
        ? { devOtp: otp }
        : {}),
    }
  }

  const otp = String(crypto.randomInt(100000, 999999))
  await OtpVerification.create({
    phone: cleanPhone,
    name: cleanName,
    otpHash: hashOtp(cleanPhone, otp),
    expiresAt: new Date(now.getTime() + OTP_EXPIRY_SECONDS * 1000),
    attempts: 0,
    resendCount: 0,
    windowStartedAt: now,
    lastSentAt: now,
    verified: false,
    consumed: false,
  })

  console.log(`[LifeCareHelp OTP] ${cleanPhone} (${cleanName}): ${otp}`)
  await dispatchNotificationWebhook('otp', { phone: cleanPhone, name: cleanName, otp })

  return {
    ok: true,
    message: `OTP sent to ${cleanPhone}. Valid for 5 minutes.`,
    expiresInSeconds: OTP_EXPIRY_SECONDS,
    cooldownSeconds: RESEND_COOLDOWN_SECONDS,
    resendsRemaining: MAX_RESENDS_PER_WINDOW,
    ...(process.env.NODE_ENV !== 'production' && process.env.SMS_GATEWAY_ENABLED !== 'true'
      ? { devOtp: otp }
      : {}),
  }
}

export async function verifyLifeCareOtp({ phone, otp }) {
  const cleanPhone = normalizePhone(phone)
  const cleanOtp = String(otp || '').trim()

  if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
    throw createError('Please enter a valid 10-digit mobile number.', 400)
  }
  if (!/^\d{6}$/.test(cleanOtp)) {
    throw createError('Please enter the 6-digit OTP.', 400)
  }

  const record = await OtpVerification.findOne({ phone: cleanPhone, consumed: false }).sort({
    createdAt: -1,
  })

  if (!record) {
    throw createError('No active OTP found for this mobile number. Please request a new OTP.', 400)
  }

  if (record.expiresAt < new Date()) {
    throw createError('OTP has expired. Please request a new OTP.', 400)
  }

  if (record.attempts >= MAX_VERIFY_ATTEMPTS) {
    throw createError(
      'Maximum verification attempts exceeded. Please request a new OTP.',
      429
    )
  }

  const expectedHash = hashOtp(cleanPhone, cleanOtp)
  if (record.otpHash !== expectedHash) {
    record.attempts += 1
    await record.save()
    const left = Math.max(0, MAX_VERIFY_ATTEMPTS - record.attempts)
    throw createError(
      left > 0
        ? `Invalid OTP. ${left} attempt${left === 1 ? '' : 's'} remaining.`
        : 'Invalid OTP. Maximum attempts exceeded; please request a new OTP.',
      400
    )
  }

  record.verified = true
  record.verifiedAt = new Date()
  await record.save()

  const helpSessionToken = jwt.sign(
    {
      purpose: 'life_care_help',
      otpId: record._id.toString(),
      phone: record.phone,
      name: record.name,
    },
    getJwtSecret(),
    { expiresIn: '30m' }
  )

  return {
    ok: true,
    helpSessionToken,
    user: {
      name: record.name,
      phone: record.phone,
    },
  }
}

export function verifyHelpSessionToken(token) {
  if (!token) {
    throw createError('OTP verification required before accessing the questionnaire.', 401)
  }
  let payload
  try {
    payload = jwt.verify(token, getJwtSecret())
  } catch {
    throw createError('Verification session expired. Please verify your mobile OTP again.', 401)
  }
  if (payload?.purpose !== 'life_care_help' || !payload?.otpId || !payload?.phone) {
    throw createError('Unauthorized help session token.', 401)
  }
  return payload
}

function sanitizeAttachments(rawList) {
  if (!Array.isArray(rawList)) return []
  const cleaned = []
  for (const item of rawList.slice(0, MAX_ATTACHMENTS)) {
    const name = String(item?.name || '').trim().slice(0, 120)
    const mimeType = String(item?.mimeType || '').trim()
    const dataUrl = String(item?.dataUrl || '').trim()
    if (!name || !dataUrl.startsWith('data:')) continue
    if (dataUrl.length > MAX_ATTACHMENT_DATA_LENGTH) {
      throw createError(`Attachment "${name}" exceeds the 2MB limit.`, 400)
    }
    cleaned.push({ name, mimeType, dataUrl })
  }
  return cleaned
}

export async function submitLifeCareEnquiry(sessionPayload, body = {}) {
  const answersMap = body.answers && typeof body.answers === 'object' ? body.answers : {}
  const attachments = sanitizeAttachments(body.attachments)

  const { questions } = await getLifeCareConfig()

  // Validate against active configurable questionnaire (respecting recursive conditionalOn)
  const questionMap = new Map(questions.map((q) => [q.id, q]))
  const formattedResponses = []
  for (const q of questions) {
    if (!isQuestionConditionMet(q, questionMap, answersMap)) {
      continue
    }
    const rawVal = answersMap[q.id]
    const answer = rawVal == null ? '' : String(rawVal).trim()
    if (q.required && !answer) {
      throw createError(`Please answer: "${q.label}"`, 400)
    }
    formattedResponses.push({
      questionId: q.id,
      questionText: q.label,
      answer,
    })
  }

  // Atomically mark OTP verification session as consumed to prevent duplicate submissions
  const otpSession = await OtpVerification.findOneAndUpdate(
    {
      _id: sessionPayload.otpId,
      phone: sessionPayload.phone,
      verified: true,
      consumed: false,
    },
    {
      $set: {
        consumed: true,
        consumedAt: new Date(),
      },
    },
    { new: true }
  )

  if (!otpSession) {
    throw createError(
      'This OTP session has already been submitted or is no longer valid. Please verify OTP again for a new enquiry.',
      409
    )
  }

  // Ensure patient details are also stored/linked in User collection
  let patientUser = await User.findOne({ phone: otpSession.phone })
  if (!patientUser) {
    const placeholderHash = await bcrypt.hash(crypto.randomBytes(16).toString('hex'), 10)
    patientUser = await User.create({
      name: otpSession.name,
      phone: otpSession.phone,
      passwordHash: placeholderHash,
      role: 'patient',
    })
  }

  // Auto-assign enquiry ticket to the selected doctor when applicable
  let autoAssignedDoctor = ''
  if (answersMap.consulted_previously === 'Yes') {
    const rawSelected =
      answersMap.doctor_preference === 'Consult Another Doctor'
        ? String(answersMap.preferred_doctor || '').trim()
        : answersMap.doctor_preference === 'Consult Same Doctor'
        ? String(answersMap.previous_doctor || '').trim()
        : ''

    if (
      rawSelected &&
      rawSelected !== 'Other / Outside Doctor' &&
      rawSelected !== 'Any Available Specialist'
    ) {
      const doctorUsers = await User.find({ role: 'doctor' })
        .select('name speciality')
        .lean()
      const matchedDoc = doctorUsers.find((d) => {
        const formatted = d.speciality ? `${d.name} (${d.speciality})` : d.name
        return rawSelected === formatted || rawSelected === d.name || rawSelected.startsWith(d.name)
      })
      autoAssignedDoctor = matchedDoc ? matchedDoc.name : rawSelected.split(' (')[0].trim()
    }
  }

  const ticketId = await generateUniqueTicketId()

  const enquiry = await LifeCareEnquiry.create({
    ticketId,
    name: otpSession.name,
    phone: otpSession.phone,
    userId: patientUser._id,
    otpVerificationId: otpSession._id,
    responses: formattedResponses,
    attachments,
    assignedTo: autoAssignedDoctor,
    status: 'New',
    remarks: '',
    submittedAt: new Date(),
  })

  await dispatchNotificationWebhook('ticket_created', {
    ticketId,
    name: otpSession.name,
    phone: otpSession.phone,
    status: 'New',
  })

  return {
    ok: true,
    enquiry: serializeEnquiry(enquiry),
  }
}

export async function trackLifeCareTicket({ ticketId, phone }) {
  const cleanTicket = String(ticketId || '').trim().toUpperCase()
  const cleanPhone = normalizePhone(phone)

  if (!cleanTicket) throw createError('Please enter your Ticket ID.', 400)
  if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
    throw createError('Please enter the 10-digit mobile number used for this ticket.', 400)
  }

  const enquiry = await LifeCareEnquiry.findOne({
    ticketId: cleanTicket,
    phone: cleanPhone,
  }).lean()

  if (!enquiry) {
    throw createError('No matching ticket found for this Ticket ID and mobile number.', 404)
  }

  return {
    ticketId: enquiry.ticketId,
    name: enquiry.name,
    status: enquiry.status,
    assignedTo: enquiry.assignedTo || '',
    convertedBookingRef: enquiry.convertedBookingRef || '',
    remarks: enquiry.remarks || '',
    submittedAt: enquiry.submittedAt || enquiry.createdAt,
    updatedAt: enquiry.updatedAt,
  }
}

export async function listLifeCareEnquiries({ q = '', status = '' } = {}, actor = null) {
  const filter = {}
  if (actor?.role === 'doctor') {
    const docName = String(actor.name || '').trim()
    if (!docName) return []
    const escapedDoc = docName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    filter.assignedTo = new RegExp(`^${escapedDoc}$`, 'i')
  }

  const cleanStatus = String(status || '').trim()
  if (cleanStatus && VALID_STATUSES.includes(cleanStatus)) {
    filter.status = cleanStatus
  }

  const cleanQuery = String(q || '').trim()
  if (cleanQuery) {
    const escaped = cleanQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const regex = new RegExp(escaped, 'i')
    filter.$or = [{ name: regex }, { phone: regex }, { ticketId: regex }]
  }

  const enquiries = await LifeCareEnquiry.find(filter).sort({ createdAt: -1 }).lean()
  return enquiries.map(serializeEnquiry)
}

export async function updateLifeCareEnquiry(id, { status, remarks, assignedTo }, actor) {
  const enquiry = await LifeCareEnquiry.findById(id)
  if (!enquiry) {
    throw createError('Life Care Help enquiry not found.', 404)
  }

  if (actor?.role === 'doctor') {
    const docName = String(actor.name || '').trim().toLowerCase()
    if (!docName || String(enquiry.assignedTo || '').trim().toLowerCase() !== docName) {
      throw createError('Access denied. This ticket is not assigned to you.', 403)
    }
  }

  if (status !== undefined) {
    if (!VALID_STATUSES.includes(status)) {
      throw createError(`Status must be one of: ${VALID_STATUSES.join(', ')}.`, 400)
    }
    enquiry.status = status
  }

  if (remarks !== undefined) {
    enquiry.remarks = String(remarks || '').trim()
  }

  if (assignedTo !== undefined && actor?.role !== 'doctor') {
    enquiry.assignedTo = String(assignedTo || '').trim()
  }

  enquiry.updatedBy = actor?.name || actor?.phone || 'Admin'
  await enquiry.save()

  return serializeEnquiry(enquiry)
}

export async function deleteLifeCareEnquiry(id) {
  const deleted = await LifeCareEnquiry.findByIdAndDelete(id)
  if (!deleted) {
    throw createError('Life Care Help enquiry not found.', 404)
  }
  return { deletedId: id }
}

export async function convertEnquiryToBooking(id, payload = {}, actor) {
  const enquiry = await LifeCareEnquiry.findById(id)
  if (!enquiry) {
    throw createError('Life Care Help enquiry not found.', 404)
  }

  if (actor?.role === 'doctor') {
    const docName = String(actor.name || '').trim().toLowerCase()
    if (!docName || String(enquiry.assignedTo || '').trim().toLowerCase() !== docName) {
      throw createError('Access denied. This ticket is not assigned to you.', 403)
    }
  }

  if (enquiry.convertedBookingRef) {
    throw createError(
      `This enquiry was already converted to booking ${enquiry.convertedBookingRef}.`,
      409
    )
  }

  const deptResp = (enquiry.responses || []).find((r) => r.questionId === 'department')?.answer || ''
  const dateResp = (enquiry.responses || []).find((r) => r.questionId === 'preferred_date')?.answer || ''
  const descResp = (enquiry.responses || []).find((r) => r.questionId === 'enquiry_description')?.answer || ''

  const bookingDate = String(payload.date || dateResp || new Date().toISOString().slice(0, 10)).trim()
  const timeSlot = String(payload.timeSlot || '10:00 AM').trim()
  const bookingMode = payload.bookingMode === 'online' ? 'online' : 'offline'
  const department = String(payload.department || deptResp || 'General Medicine').trim()
  const doctorName = String(payload.doctorName || enquiry.assignedTo || 'Any Available Specialist').trim()

  const reference = generateBookingReference()
  const booking = await Booking.create({
    reference,
    userId: enquiry.userId || null,
    booking_type: 'consultation',
    booking_mode: bookingMode,
    department,
    doctor_name: doctorName,
    booking_date: bookingDate,
    time_slot: timeSlot,
    patient_name: enquiry.name,
    phone: enquiry.phone,
    notes: `Converted from ${enquiry.ticketId}${descResp ? ` — ${descResp}` : ''}`,
    status: 'confirmed',
  })

  enquiry.convertedBookingRef = booking.reference
  if (enquiry.status === 'New') {
    enquiry.status = 'In Progress'
  }
  enquiry.updatedBy = actor?.name || actor?.phone || 'Admin'
  await enquiry.save()

  return {
    enquiry: serializeEnquiry(enquiry),
    booking: {
      id: booking._id.toString(),
      reference: booking.reference,
      booking_date: booking.booking_date,
      time_slot: booking.time_slot,
      department: booking.department,
    },
  }
}

function serializeEnquiry(doc) {
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : doc
  return {
    id: obj._id.toString(),
    ticketId: obj.ticketId,
    name: obj.name,
    phone: obj.phone,
    responses: obj.responses || [],
    attachments: obj.attachments || [],
    status: obj.status,
    assignedTo: obj.assignedTo || '',
    convertedBookingRef: obj.convertedBookingRef || '',
    remarks: obj.remarks || '',
    updatedBy: obj.updatedBy || '',
    submittedAt: obj.submittedAt || obj.createdAt,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  }
}
