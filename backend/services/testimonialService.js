import Testimonial from '../models/Testimonial.js'

const DEFAULT_TESTIMONIALS = [
  {
    code: '01',
    slug: 'video-01',
    title: 'Knee Replacement Recovery Story',
    category: 'Orthopaedics',
    description:
      'Patient recovery journey after bilateral knee replacement surgery at Malik Life Care Hospital.',
    videoUrl: '',
    duration: '1:15',
    order: 1,
    active: true,
  },
  {
    code: '02',
    slug: 'video-02',
    title: 'High-Risk Maternity & Normal Delivery',
    category: 'Obstetrics & Gynaecology',
    description:
      'A mother shares her safe delivery and compassionate postnatal care experience with our OBG team.',
    videoUrl: '',
    duration: '0:58',
    order: 2,
    active: true,
  },
  {
    code: '03',
    slug: 'video-03',
    title: 'VAARIS Fertility & IVF Parenthood Journey',
    category: 'VAARIS Fertility & IVF',
    description:
      'Couple shares their heartfelt journey to parenthood at VAARIS Fertility & IVF Centre.',
    videoUrl: '',
    duration: '1:30',
    order: 3,
    active: true,
  },
  {
    code: '04',
    slug: 'video-04',
    title: 'Minimally Invasive Laparoscopic Care',
    category: 'General Surgery',
    description:
      'Fast discharge and pain-free recovery following laparoscopic surgery at our Krishnagiri centre.',
    videoUrl: '',
    duration: '1:05',
    order: 4,
    active: true,
  },
]

function createError(message, statusCode = 400) {
  const err = new Error(message)
  err.statusCode = statusCode
  return err
}

function serializeTestimonial(doc) {
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : doc
  return {
    id: obj._id.toString(),
    code: obj.code || '',
    slug: obj.slug,
    title: obj.title,
    category: obj.category || 'General Care',
    description: obj.description || '',
    videoUrl: obj.videoUrl || '',
    duration: obj.duration || '0:45',
    order: obj.order ?? 0,
    active: obj.active !== false,
    createdAt: obj.createdAt,
  }
}

export async function ensureDefaultTestimonials() {
  const count = await Testimonial.countDocuments()
  if (count === 0) {
    await Testimonial.insertMany(DEFAULT_TESTIMONIALS)
  }
}

export async function listTestimonials({ includeInactive = false, category = '' } = {}) {
  await ensureDefaultTestimonials()
  const filter = {}
  if (!includeInactive) filter.active = true
  if (category && category !== 'All') filter.category = category
  const docs = await Testimonial.find(filter).sort({ order: 1, createdAt: 1 }).lean()
  return docs.map(serializeTestimonial)
}

export async function getTestimonialBySlug(slug) {
  await ensureDefaultTestimonials()
  const doc = await Testimonial.findOne({ slug, active: true }).lean()
  if (!doc) {
    throw createError('Testimonial video not found.', 404)
  }
  return serializeTestimonial(doc)
}

export async function createTestimonial(body = {}) {
  const title = String(body.title || '').trim()
  if (!title) throw createError('Title is required.', 400)

  const count = await Testimonial.countDocuments()
  const nextNum = String(count + 1).padStart(2, '0')
  const rawSlug = String(body.slug || `video-${nextNum}-${Date.now().toString().slice(-4)}`)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')

  const doc = await Testimonial.create({
    code: String(body.code || nextNum).trim(),
    slug: rawSlug,
    title,
    category: String(body.category || 'General Care').trim(),
    description: String(body.description || '').trim(),
    videoUrl: String(body.videoUrl || '').trim(),
    duration: String(body.duration || '1:00').trim(),
    order: Number.isFinite(Number(body.order)) ? Number(body.order) : count + 1,
    active: body.active !== false,
  })
  return serializeTestimonial(doc)
}

export async function updateTestimonial(id, body = {}) {
  const doc = await Testimonial.findById(id)
  if (!doc) throw createError('Testimonial not found.', 404)

  if (body.title !== undefined) doc.title = String(body.title).trim()
  if (body.code !== undefined) doc.code = String(body.code).trim()
  if (body.category !== undefined) doc.category = String(body.category).trim()
  if (body.description !== undefined) doc.description = String(body.description).trim()
  if (body.videoUrl !== undefined) doc.videoUrl = String(body.videoUrl).trim()
  if (body.duration !== undefined) doc.duration = String(body.duration).trim()
  if (body.order !== undefined) doc.order = Number(body.order) || 0
  if (body.active !== undefined) doc.active = Boolean(body.active)

  await doc.save()
  return serializeTestimonial(doc)
}

export async function deleteTestimonial(id) {
  const deleted = await Testimonial.findByIdAndDelete(id)
  if (!deleted) throw createError('Testimonial not found.', 404)
  return { ok: true }
}
