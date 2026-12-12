import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { OAuth2Client } from 'google-auth-library'
import { env } from '../env.js'
import { User } from '../models.js'
import { requireAuth, requireRole, signToken } from '../auth.js'

const router = Router()

function safeUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email || '',
    picture: user.picture || '',
    role: user.role,
    username: user.username || '',
  }
}

/** Tells the frontend which login methods are available. */
router.get('/config', (_req, res) => {
  res.json({
    googleEnabled: Boolean(env.googleClientId),
    devLoginEnabled: env.allowDevLogin,
    passwordLoginEnabled: true,
  })
})

/** Username + password login. */
router.post('/login', async (req, res, next) => {
  try {
    const { username, password } = req.body || {}
    if (!username || !password) {
      return res.status(400).json({ message: 'Username and password are required' })
    }
    const user = await User.findOne({ username: String(username).toLowerCase().trim() })
    if (!user || !user.passwordHash) {
      return res.status(401).json({ message: 'Invalid username or password' })
    }
    if (user.status === 'inactive') {
      return res.status(403).json({ message: 'This account is inactive' })
    }
    const ok = await bcrypt.compare(String(password), user.passwordHash)
    if (!ok) {
      return res.status(401).json({ message: 'Invalid username or password' })
    }
    res.json({ token: signToken(user), user: safeUser(user) })
  } catch (err) {
    next(err)
  }
})

/** Admin: create a user (admin or staff) with username/password. */
router.post('/users', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const { name, username, password, role = 'staff', email = '' } = req.body || {}
    if (!name || !username || !password) {
      return res.status(400).json({ message: 'Name, username and password are required' })
    }
    if (!['admin', 'staff'].includes(role)) {
      return res.status(400).json({ message: 'Role must be admin or staff' })
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' })
    }
    const existing = await User.findOne({ username: String(username).toLowerCase().trim() })
    if (existing) {
      return res.status(409).json({ message: 'Username already exists' })
    }
    const passwordHash = await bcrypt.hash(String(password), 10)
    const user = await User.create({
      name: String(name).trim(),
      username: String(username).toLowerCase().trim(),
      email: String(email).trim().toLowerCase(),
      passwordHash,
      role,
      status: 'active',
    })
    res.status(201).json(safeUser(user))
  } catch (err) {
    next(err)
  }
})

/** Admin: list users. */
router.get('/users', requireAuth, requireRole('admin'), async (_req, res, next) => {
  try {
    const users = await User.find().sort({ createdAt: -1 })
    res.json(users.map(safeUser))
  } catch (err) {
    next(err)
  }
})

/** Admin: update a user (name/role/status/password). */
router.patch('/users/:id', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const { name, role, status, password, email } = req.body || {}
    const user = await User.findById(req.params.id)
    if (!user) return res.status(404).json({ message: 'User not found' })
    if (name !== undefined) user.name = String(name).trim()
    if (email !== undefined) user.email = String(email).trim().toLowerCase()
    if (role !== undefined) {
      if (!['admin', 'staff'].includes(role)) return res.status(400).json({ message: 'Invalid role' })
      user.role = role
    }
    if (status !== undefined) {
      if (!['active', 'inactive'].includes(status)) return res.status(400).json({ message: 'Invalid status' })
      // prevent admin from locking themselves out
      if (user._id.toString() === req.userId && status === 'inactive') {
        return res.status(400).json({ message: 'You cannot deactivate your own account' })
      }
      user.status = status
    }
    if (password) {
      if (String(password).length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' })
      user.passwordHash = await bcrypt.hash(String(password), 10)
    }
    await user.save()
    res.json(safeUser(user))
  } catch (err) {
    next(err)
  }
})

/** Admin: delete a user. */
router.delete('/users/:id', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    if (req.params.id === req.userId) {
      return res.status(400).json({ message: 'You cannot delete your own account' })
    }
    const deleted = await User.findByIdAndDelete(req.params.id)
    if (!deleted) return res.status(404).json({ message: 'User not found' })
    res.json({ success: true, id: req.params.id })
  } catch (err) {
    next(err)
  }
})

/** Exchange a Google ID token (credential) for an app JWT. */
router.post('/google', async (req, res, next) => {
  try {
    if (!env.googleClientId) {
      return res.status(400).json({
        message:
          'Google login is not configured. Set GOOGLE_CLIENT_ID on the server.',
      })
    }
    const { credential } = req.body || {}
    if (!credential) {
      return res.status(400).json({ message: 'Missing Google credential' })
    }

    const client = new OAuth2Client(env.googleClientId)
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: env.googleClientId,
    })
    const payload = ticket.getPayload()
    if (!payload?.sub || !payload.email) {
      return res.status(401).json({ message: 'Invalid Google token' })
    }

    const user = await User.findOneAndUpdate(
      { googleId: payload.sub },
      {
        googleId: payload.sub,
        email: payload.email,
        name: payload.name || payload.email,
        picture: payload.picture || '',
        // preserve existing role; default admin for first Google user
      },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    )
    // If it's a brand new google user with no explicit role set in a meaningful way, keep default 'admin'.
    res.json({ token: signToken(user), user: safeUser(user) })
  } catch (err) {
    next(err)
  }
})

/** Passwordless demo login for local development when Google isn't set up. */
router.post('/dev', async (req, res, next) => {
  try {
    if (!env.allowDevLogin) {
      return res.status(403).json({ message: 'Dev login is disabled' })
    }
    const user = await User.findOneAndUpdate(
      { googleId: 'dev-user' },
      {
        googleId: 'dev-user',
        email: 'demo@sanvibeon.com',
        name: 'Demo Owner',
        picture: '',
        role: 'admin',
      },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    )
    res.json({ token: signToken(user), user: safeUser(user) })
  } catch (err) {
    next(err)
  }
})

/** Returns the current user for a valid token. */
router.get('/me', requireAuth, async (req, res) => {
  res.json(safeUser(req.user))
})

export default router
