import { Router } from 'express'
import { requireAuth, requireRole } from '../middleware/auth.js'
import {
  getAdminOverview,
  listAllUsers,
  createStaffOrDoctorAccount,
  updateUserAccess,
  deleteUserAccount,
  saveBookingConsultation,
  listBlockedSlots,
  createBlockedSlot,
  deleteBlockedSlot,
  listMedicines,
  createMedicine,
  deleteMedicine,
} from '../services/adminService.js'

const router = Router()

router.use(requireAuth)

// Accessible by both Admin and Doctors
router.get('/overview', requireRole('admin', 'doctor'), async (req, res, next) => {
  try {
    const data = await getAdminOverview(req.user)
    res.json(data)
  } catch (err) {
    next(err)
  }
})

router.patch('/bookings/:id/consultation', requireRole('admin', 'doctor'), async (req, res, next) => {
  try {
    const booking = await saveBookingConsultation(req.params.id, req.body || {}, req.user)
    res.json({ booking })
  } catch (err) {
    next(err)
  }
})

router.get('/blocked-slots', requireRole('admin', 'doctor'), async (_req, res, next) => {
  try {
    const blockedSlots = await listBlockedSlots()
    res.json({ blockedSlots })
  } catch (err) {
    next(err)
  }
})

router.post('/blocked-slots', requireRole('admin', 'doctor'), async (req, res, next) => {
  try {
    const blockedSlot = await createBlockedSlot(req.body || {}, req.user)
    res.status(201).json({ blockedSlot })
  } catch (err) {
    next(err)
  }
})

router.delete('/blocked-slots/:id', requireRole('admin', 'doctor'), async (req, res, next) => {
  try {
    const result = await deleteBlockedSlot(req.params.id)
    res.json(result)
  } catch (err) {
    next(err)
  }
})

router.get('/medicines', requireRole('admin', 'doctor'), async (_req, res, next) => {
  try {
    const medicines = await listMedicines()
    res.json({ medicines })
  } catch (err) {
    next(err)
  }
})

router.post('/medicines', requireRole('admin'), async (req, res, next) => {
  try {
    const medicine = await createMedicine(req.body || {})
    res.status(201).json({ medicine })
  } catch (err) {
    next(err)
  }
})

router.delete('/medicines/:id', requireRole('admin'), async (req, res, next) => {
  try {
    const result = await deleteMedicine(req.params.id)
    res.json(result)
  } catch (err) {
    next(err)
  }
})

// Admin-only full access control routes
router.get('/users', requireRole('admin'), async (_req, res, next) => {
  try {
    const users = await listAllUsers()
    res.json({ users })
  } catch (err) {
    next(err)
  }
})

router.post('/users', requireRole('admin'), async (req, res, next) => {
  try {
    const user = await createStaffOrDoctorAccount(req.body || {})
    res.status(201).json({ user })
  } catch (err) {
    next(err)
  }
})

router.patch('/users/:id', requireRole('admin'), async (req, res, next) => {
  try {
    const user = await updateUserAccess(req.params.id, req.body || {})
    res.json({ user })
  } catch (err) {
    next(err)
  }
})

router.delete('/users/:id', requireRole('admin'), async (req, res, next) => {
  try {
    const result = await deleteUserAccount(req.params.id, req.user.sub)
    res.json(result)
  } catch (err) {
    next(err)
  }
})

export default router
