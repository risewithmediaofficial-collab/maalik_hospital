import { Router } from 'express'
import {
  listTestimonials,
  getTestimonialBySlug,
} from '../services/testimonialService.js'

const router = Router()

router.get('/', async (req, res, next) => {
  try {
    const testimonials = await listTestimonials({
      category: req.query.category || '',
    })
    res.json({ testimonials })
  } catch (err) {
    next(err)
  }
})

router.get('/:slug', async (req, res, next) => {
  try {
    const testimonial = await getTestimonialBySlug(req.params.slug)
    res.json({ testimonial })
  } catch (err) {
    next(err)
  }
})

export default router
