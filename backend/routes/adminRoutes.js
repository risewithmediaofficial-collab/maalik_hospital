import { Router } from 'express'
import { requireAuth, requireRole } from '../middleware/auth.js'
import {
  getAdminOverview,
  listAllUsers,
  createStaffOrDoctorAccount,
  updateUserAccess,
  deleteUserAccount,
  saveBookingConsultation,
  deleteBooking,
  listBlockedSlots,
  createBlockedSlot,
  deleteBlockedSlot,
  listMedicines,
  createMedicine,
  deleteMedicine,
} from '../services/adminService.js'
import {
  listLifeCareEnquiries,
  updateLifeCareEnquiry,
  deleteLifeCareEnquiry,
  convertEnquiryToBooking,
  listAllLifeCareQuestions,
  createLifeCareQuestion,
  updateLifeCareQuestion,
  deleteLifeCareQuestion,
} from '../services/lifeCareService.js'
import {
  listTestimonials,
  createTestimonial,
  updateTestimonial,
  deleteTestimonial,
} from '../services/testimonialService.js'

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

router.delete('/bookings/:id', requireRole('admin'), async (req, res, next) => {
  try {
    const result = await deleteBooking(req.params.id)
    res.json(result)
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

// Life Care Help – Enquiries (Admin sees all; Doctor sees tickets assigned to them)
router.get('/life-care-enquiries', requireRole('admin', 'doctor'), async (req, res, next) => {
  try {
    const enquiries = await listLifeCareEnquiries(
      {
        q: req.query.q || '',
        status: req.query.status || '',
      },
      req.user
    )
    res.json({ enquiries })
  } catch (err) {
    next(err)
  }
})

router.patch('/life-care-enquiries/:id', requireRole('admin', 'doctor'), async (req, res, next) => {
  try {
    const enquiry = await updateLifeCareEnquiry(req.params.id, req.body || {}, req.user)
    res.json({ enquiry })
  } catch (err) {
    next(err)
  }
})

router.delete('/life-care-enquiries/:id', requireRole('admin'), async (req, res, next) => {
  try {
    const result = await deleteLifeCareEnquiry(req.params.id)
    res.json(result)
  } catch (err) {
    next(err)
  }
})

router.post('/life-care-enquiries/:id/convert', requireRole('admin', 'doctor'), async (req, res, next) => {
  try {
    const result = await convertEnquiryToBooking(req.params.id, req.body || {}, req.user)
    res.status(201).json(result)
  } catch (err) {
    next(err)
  }
})

// Life Care Help – Dynamic Questions Manager (Admin)
router.get('/life-care-questions', requireRole('admin'), async (_req, res, next) => {
  try {
    const questions = await listAllLifeCareQuestions()
    res.json({ questions })
  } catch (err) {
    next(err)
  }
})

router.post('/life-care-questions', requireRole('admin'), async (req, res, next) => {
  try {
    const question = await createLifeCareQuestion(req.body || {})
    res.status(201).json({ question })
  } catch (err) {
    next(err)
  }
})

router.patch('/life-care-questions/:id', requireRole('admin'), async (req, res, next) => {
  try {
    const question = await updateLifeCareQuestion(req.params.id, req.body || {})
    res.json({ question })
  } catch (err) {
    next(err)
  }
})

router.delete('/life-care-questions/:id', requireRole('admin'), async (req, res, next) => {
  try {
    const result = await deleteLifeCareQuestion(req.params.id)
    res.json(result)
  } catch (err) {
    next(err)
  }
})

// Video Testimonials Manager (Admin)
router.get('/testimonials', requireRole('admin'), async (_req, res, next) => {
  try {
    const testimonials = await listTestimonials({ includeInactive: true })
    res.json({ testimonials })
  } catch (err) {
    next(err)
  }
})

router.post('/testimonials', requireRole('admin'), async (req, res, next) => {
  try {
    const testimonial = await createTestimonial(req.body || {})
    res.status(201).json({ testimonial })
  } catch (err) {
    next(err)
  }
})

router.patch('/testimonials/:id', requireRole('admin'), async (req, res, next) => {
  try {
    const testimonial = await updateTestimonial(req.params.id, req.body || {})
    res.json({ testimonial })
  } catch (err) {
    next(err)
  }
})

router.delete('/testimonials/:id', requireRole('admin'), async (req, res, next) => {
  try {
    const result = await deleteTestimonial(req.params.id)
    res.json(result)
  } catch (err) {
    next(err)
  }
})

export default router
