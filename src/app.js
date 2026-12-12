import express from 'express'
import cors from 'cors'
import { env } from './env.js'
import { requireAuth } from './auth.js'
import { Student, Program, Staff } from './models.js'
import { crudRouter } from './crud.js'
import authRouter from './routes/auth.js'
import attendanceRouter from './routes/attendance.js'
import settingsRouter from './routes/settings.js'
import paymentsRouter from './routes/payments.js'

export function createApp() {
  const app = express()

  app.use(cors({ origin: env.clientOrigin, credentials: true }))
  app.use(express.json({ limit: '1mb' }))

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'san-vibe-on-api' })
  })

  app.use('/api/auth', authRouter)

  // Protected studio data
  app.use('/api/students', requireAuth, crudRouter(Student))
  app.use('/api/programs', requireAuth, crudRouter(Program))
  app.use('/api/payments', requireAuth, paymentsRouter)
  app.use('/api/staff', requireAuth, crudRouter(Staff))
  app.use('/api/attendance', requireAuth, attendanceRouter)
  app.use('/api/settings', requireAuth, settingsRouter)

  app.use((_req, res) => {
    res.status(404).json({ message: 'Route not found' })
  })

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    console.error('[error]', err.message)
    const status = err.name === 'ValidationError' ? 400 : 500
    res.status(status).json({ message: err.message || 'Server error' })
  })

  return app
}

export { env }
