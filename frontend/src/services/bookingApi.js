/* Frontend API client for Auth & Online/Offline Slot Bookings */

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')
export const TOKEN_STORAGE_KEY = 'maalik_auth_token'

export function getStoredToken() {
  if (typeof window === 'undefined') return ''
  return localStorage.getItem(TOKEN_STORAGE_KEY) || ''
}

export function setStoredToken(token) {
  if (typeof window === 'undefined') return
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token)
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
  }
}

async function requestJson(path, options = {}) {
  const token = getStoredToken()
  const { headers: optionHeaders, ...restOptions } = options
  const res = await fetch(`${API_BASE}${path}`, {
    ...restOptions,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(optionHeaders || {}),
    },
  })

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`)
  }
  return data
}

// Auth API
export function loginUser({ identifier, password }) {
  return requestJson('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier, password }),
  })
}

export function registerUser({ name, phone, email, password }) {
  return requestJson('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, phone, email, password }),
  })
}

export function fetchCurrentUser() {
  return requestJson('/api/auth/me')
}

// Slot & Booking API
export function fetchSlotAvailability({ date, mode, type = 'consultation', department = '' }) {
  const params = new URLSearchParams({
    date,
    mode,
    type,
    ...(department ? { department } : {}),
  })
  return requestJson(`/api/slots?${params.toString()}`)
}

export function createBooking(payload) {
  return requestJson('/api/bookings', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function fetchBookings({ ref = '', phone = '', date = '', mode = '', mine = false } = {}) {
  const params = new URLSearchParams()
  if (ref) params.set('ref', ref)
  if (phone) params.set('phone', phone)
  if (date) params.set('date', date)
  if (mode) params.set('mode', mode)
  if (mine) params.set('mine', 'true')
  const qs = params.toString()
  return requestJson(`/api/bookings${qs ? `?${qs}` : ''}`)
}

export function updateBookingStatus(idOrRef, status) {
  return requestJson(`/api/bookings/${encodeURIComponent(idOrRef)}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}

// Admin & Doctor Portal API
export function fetchAdminOverview() {
  return requestJson('/api/admin/overview')
}

export function fetchAdminUsers() {
  return requestJson('/api/admin/users')
}

export function createAdminUser(payload) {
  return requestJson('/api/admin/users', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateAdminUserAccess(userId, payload) {
  return requestJson(`/api/admin/users/${encodeURIComponent(userId)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function deleteAdminUser(userId) {
  return requestJson(`/api/admin/users/${encodeURIComponent(userId)}`, {
    method: 'DELETE',
  })
}

export function saveConsultation(bookingIdOrRef, payload) {
  return requestJson(`/api/admin/bookings/${encodeURIComponent(bookingIdOrRef)}/consultation`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function deleteAdminBooking(bookingIdOrRef) {
  return requestJson(`/api/admin/bookings/${encodeURIComponent(bookingIdOrRef)}`, {
    method: 'DELETE',
  })
}

export function fetchBlockedSlots() {
  return requestJson('/api/admin/blocked-slots')
}

export function createBlockedSlot(payload) {
  return requestJson('/api/admin/blocked-slots', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function deleteBlockedSlot(id) {
  return requestJson(`/api/admin/blocked-slots/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export function fetchMedicines() {
  return requestJson('/api/admin/medicines')
}

export function createMedicine(payload) {
  return requestJson('/api/admin/medicines', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function deleteMedicine(id) {
  return requestJson(`/api/admin/medicines/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

// Life Care Help Funnel API
export function fetchLifeCareQuestions() {
  return requestJson('/api/life-care-help/questions')
}

export function sendLifeCareOtp({ name, phone }) {
  return requestJson('/api/life-care-help/otp/send', {
    method: 'POST',
    body: JSON.stringify({ name, phone }),
  })
}

export function verifyLifeCareOtp({ phone, otp }) {
  return requestJson('/api/life-care-help/otp/verify', {
    method: 'POST',
    body: JSON.stringify({ phone, otp }),
  })
}

export function verifyLifeCareSession(helpToken) {
  return requestJson('/api/life-care-help/session', {
    headers: {
      Authorization: `Bearer ${helpToken}`,
    },
  })
}

export function submitLifeCareEnquiry(helpToken, answers, attachments = []) {
  return requestJson('/api/life-care-help/enquiries', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${helpToken}`,
    },
    body: JSON.stringify({ answers, attachments }),
  })
}

export function trackLifeCareTicket({ ticketId, phone }) {
  const params = new URLSearchParams({ ticketId, phone })
  return requestJson(`/api/life-care-help/tickets/track?${params.toString()}`)
}

export function fetchAdminLifeCareEnquiries({ q = '', status = '' } = {}) {
  const params = new URLSearchParams()
  if (q) params.set('q', q)
  if (status) params.set('status', status)
  const qs = params.toString()
  return requestJson(`/api/admin/life-care-enquiries${qs ? `?${qs}` : ''}`)
}

export function updateAdminLifeCareEnquiry(id, payload) {
  return requestJson(`/api/admin/life-care-enquiries/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function deleteAdminLifeCareEnquiry(id) {
  return requestJson(`/api/admin/life-care-enquiries/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export function convertAdminEnquiryToBooking(id, payload = {}) {
  return requestJson(`/api/admin/life-care-enquiries/${encodeURIComponent(id)}/convert`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function fetchAdminLifeCareQuestions() {
  return requestJson('/api/admin/life-care-questions')
}

export function createAdminLifeCareQuestion(payload) {
  return requestJson('/api/admin/life-care-questions', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateAdminLifeCareQuestion(id, payload) {
  return requestJson(`/api/admin/life-care-questions/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function deleteAdminLifeCareQuestion(id) {
  return requestJson(`/api/admin/life-care-questions/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

// Video Testimonials API
export function fetchPublicTestimonials(category = '') {
  const qs = category && category !== 'All' ? `?category=${encodeURIComponent(category)}` : ''
  return requestJson(`/api/testimonials${qs}`)
}

export function fetchPublicTestimonialBySlug(slug) {
  return requestJson(`/api/testimonials/${encodeURIComponent(slug)}`)
}

export function fetchAdminTestimonials() {
  return requestJson('/api/admin/testimonials')
}

export function createAdminTestimonial(payload) {
  return requestJson('/api/admin/testimonials', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateAdminTestimonial(id, payload) {
  return requestJson(`/api/admin/testimonials/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function deleteAdminTestimonial(id) {
  return requestJson(`/api/admin/testimonials/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}
