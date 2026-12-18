import crypto from 'node:crypto'
import jwt from 'jsonwebtoken'

const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex')
let warnedMissingSecret = false

export function getJwtSecret() {
  const configured = (process.env.JWT_SECRET || '').trim()
  if (configured && configured !== 'maalik-hospital-jwt-secret-change-me') {
    return configured
  }
  if (process.env.NODE_ENV === 'production') {
    if (!warnedMissingSecret) {
      warnedMissingSecret = true
      console.warn('[SECURITY] JWT_SECRET is not set in production; using an ephemeral runtime secret.')
    }
    return EPHEMERAL_SECRET
  }
  return 'maalik-hospital-dev-secret-change-in-production'
}

export function signAuthToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      phone: user.phone,
      name: user.name,
    },
    getJwtSecret(),
    { expiresIn: '7d' }
  )
}

export function optionalAuth(req, _res, next) {
  const header = req.headers.authorization || ''
  if (header.startsWith('Bearer ')) {
    const token = header.slice(7).trim()
    try {
      req.user = jwt.verify(token, getJwtSecret())
    } catch {
      req.user = null
    }
  } else {
    req.user = null
  }
  next()
}

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || ''
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required. Please log in.' })
  }
  const token = header.slice(7).trim()
  try {
    req.user = jwt.verify(token, getJwtSecret())
    return next()
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session. Please log in again.' })
  }
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' })
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied. Insufficient permissions.' })
    }
    return next()
  }
}
