import { Router } from 'express'
import { requireAuth, requireRole } from '../middleware/auth.js'
import {
  getAdminOverview,
  listAllUsers,
  createStaffOrDoctorAccount,
  updateUserAccess,
  deleteUserAccount,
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
