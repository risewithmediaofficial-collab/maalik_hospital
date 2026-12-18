import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { connectDB, getDbState } from './config/db.js'
import authRoutes from './routes/authRoutes.js'
import bookingRoutes from './routes/bookingRoutes.js'
import adminRoutes from './routes/adminRoutes.js'
import lifeCareRoutes from './routes/lifeCareRoutes.js'
import testimonialRoutes from './routes/testimonialRoutes.js'
import { ensureDefaultAccounts } from './services/seedService.js'

const app = express()
const PORT = Number(process.env.PORT || 8787)

const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean)

app.use(
  cors({
    origin:
      allowedOrigins.length > 0 && !allowedOrigins.includes('*')
        ? allowedOrigins
        : process.env.NODE_ENV === 'production'
          ? false
          : true,
    credentials: true,
  })
)
app.use(express.json({ limit: '6mb' }))

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    database: 'mongodb',
    state: getDbState(),
  })
})

app.use('/api/auth', authRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/life-care-help', lifeCareRoutes)
app.use('/api/testimonials', testimonialRoutes)
app.use('/api', bookingRoutes)

app.use((err, _req, res, _next) => {
  const status = err.statusCode || 500
  res.status(status).json({
    error: err.message || 'Internal server error',
    ...(err.errors ? { errors: err.errors } : {}),
  })
})

connectDB()
  .then(async () => {
    await ensureDefaultAccounts()
    app.listen(PORT, () => {
      console.log(`Maalik Hospital Backend (MongoDB) running on http://localhost:${PORT}`)
    })
  })
  .catch((err) => {
    console.error('MongoDB connection failed:', err.message)
    process.exit(1)
  })
