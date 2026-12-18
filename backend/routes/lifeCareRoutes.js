import { Router } from 'express'
import {
  getLifeCareConfig,
  sendLifeCareOtp,
  verifyLifeCareOtp,
  verifyHelpSessionToken,
  submitLifeCareEnquiry,
  trackLifeCareTicket,
} from '../services/lifeCareService.js'

const router = Router()

function extractHelpToken(req) {
  const authHeader = req.headers.authorization || ''
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim()
  }
  return String(req.headers['x-help-token'] || '').trim()
}

// Configurable questionnaire + intro video config
router.get('/questions', async (_req, res, next) => {
  try {
    const config = await getLifeCareConfig()
    res.json(config)
  } catch (err) {
    next(err)
  }
})

// Public Live Ticket Status Tracker
router.get('/tickets/track', async (req, res, next) => {
  try {
    const ticket = await trackLifeCareTicket({
      ticketId: req.query.ticketId || '',
      phone: req.query.phone || '',
    })
    res.json({ ticket })
  } catch (err) {
    next(err)
  }
})

// Step 1: Send Mobile OTP
router.post('/otp/send', async (req, res, next) => {
  try {
    const result = await sendLifeCareOtp(req.body || {})
    res.json(result)
  } catch (err) {
    next(err)
  }
})

// Step 1: Verify Mobile OTP & issue short-lived funnel session token
router.post('/otp/verify', async (req, res, next) => {
  try {
    const result = await verifyLifeCareOtp(req.body || {})
    res.json(result)
  } catch (err) {
    next(err)
  }
})

// Verify active session (used by Page 2 guard)
router.get('/session', (req, res, next) => {
  try {
    const payload = verifyHelpSessionToken(extractHelpToken(req))
    res.json({
      ok: true,
      user: {
        name: payload.name,
        phone: payload.phone,
      },
    })
  } catch (err) {
    next(err)
  }
})

// Step 2: Submit Hospital Questionnaire & generate unique Ticket ID
router.post('/enquiries', async (req, res, next) => {
  try {
    const session = verifyHelpSessionToken(extractHelpToken(req))
    const result = await submitLifeCareEnquiry(session, req.body || {})
    res.status(201).json(result)
  } catch (err) {
    next(err)
  }
})

export default router
