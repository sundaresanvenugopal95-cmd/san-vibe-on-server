import jwt from 'jsonwebtoken'
import { env } from './env.js'
import { User } from './models.js'

export function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, env.jwtSecret, {
    expiresIn: '30d',
  })
}

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!token) {
    return res.status(401).json({ message: 'Authentication required' })
  }
  try {
    const payload = jwt.verify(token, env.jwtSecret)
    const user = await User.findById(payload.sub)
    if (!user || user.status === 'inactive') {
      return res.status(401).json({ message: 'Account not found or inactive' })
    }
    // Normalise legacy accounts created before roles were introduced.
    if (!['admin', 'staff'].includes(user.role)) {
      user.role = 'admin'
      await user.save()
    }
    req.userId = user._id.toString()
    req.user = user
    next()
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' })
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ message: 'Authentication required' })
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'You do not have permission to do this' })
    }
    next()
  }
}
