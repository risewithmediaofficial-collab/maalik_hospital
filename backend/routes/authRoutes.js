import { Router } from 'express'
import { registerUser, loginUser, getUserById } from '../services/authService.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

router.post('/register', async (req, res, next) => {
  try {
    const result = await registerUser(req.body || {})
    res.status(201).json(result)
  } catch (err) {
    next(err)
  }
})

router.post('/login', async (req, res, next) => {
  try {
    const result = await loginUser(req.body || {})
    res.json(result)
  } catch (err) {
    next(err)
  }
})

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await getUserById(req.user.sub)
    res.json({ user })
  } catch (err) {
    next(err)
  }
})

export default router
