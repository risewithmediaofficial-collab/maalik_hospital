import { Router } from 'express'
import { optionalAuth, requireAuth } from '../middleware/auth.js'
import {
  getSlotAvailability,
  createSlotBooking,
  listSlotBookings,
  updateSlotBookingStatus,
} from '../services/bookingService.js'

const router = Router()

router.get('/slots', async (req, res, next) => {
  try {
    const date = String(req.query.date || new Date().toISOString().slice(0, 10))
    const mode = String(req.query.mode || 'offline')
    const type = String(req.query.type || 'consultation')
    const department = String(req.query.department || '')

    const data = await getSlotAvailability({ date, mode, type, department })
    res.json(data)
  } catch (err) {
    next(err)
  }
})

router.get('/bookings', optionalAuth, async (req, res, next) => {
  try {
    const bookings = await listSlotBookings(
      {
        ref: req.query.ref || '',
        phone: req.query.phone || '',
        date: req.query.date || '',
        mode: req.query.mode || '',
        mine: req.query.mine === 'true',
      },
      req.user
    )
    res.json({ bookings })
  } catch (err) {
    next(err)
  }
})

router.post('/bookings', requireAuth, async (req, res, next) => {
  try {
    const booking = await createSlotBooking(req.body || {}, req.user)
    res.status(201).json({ booking })
  } catch (err) {
    next(err)
  }
})

router.patch('/bookings/:id', requireAuth, async (req, res, next) => {
  try {
    const booking = await updateSlotBookingStatus(req.params.id, req.body?.status, req.user)
    res.json({ booking })
  } catch (err) {
    next(err)
  }
})

export default router
