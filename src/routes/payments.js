import { Router } from 'express'
import mongoose from 'mongoose'
import { Payment } from '../models.js'

const router = Router()

const isAdmin = (user) => user?.role === 'admin'

/** Admins see every payment; staff only see the ones they recorded. */
function scopeFor(user) {
  return isAdmin(user) ? {} : { createdBy: user._id.toString() }
}

const sanitize = (body = {}) => {
  const {
    studentId,
    studentName,
    amount,
    method,
    date,
    status,
    transactionId,
    notes,
  } = body
  const out = {}
  if (studentId !== undefined) out.studentId = String(studentId)
  if (studentName !== undefined) out.studentName = String(studentName)
  if (amount !== undefined) out.amount = Number(amount) || 0
  if (method !== undefined) out.method = method
  if (date !== undefined) out.date = String(date)
  if (status !== undefined) out.status = status
  if (transactionId !== undefined) out.transactionId = String(transactionId)
  if (notes !== undefined) out.notes = String(notes)
  return out
}

router.get('/', async (req, res, next) => {
  try {
    const items = await Payment.find(scopeFor(req.user)).sort({ createdAt: -1 })
    res.json(items)
  } catch (err) {
    next(err)
  }
})

router.get('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Payment not found' })
    }
    const item = await Payment.findOne({
      _id: req.params.id,
      ...scopeFor(req.user),
    })
    if (!item) return res.status(404).json({ message: 'Payment not found' })
    res.json(item)
  } catch (err) {
    next(err)
  }
})

router.post('/', async (req, res, next) => {
  try {
    const created = await Payment.create({
      ...sanitize(req.body),
      createdBy: req.user._id.toString(),
      createdByName: req.user.name,
    })
    res.status(201).json(created)
  } catch (err) {
    next(err)
  }
})

router.patch('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Payment not found' })
    }
    const updated = await Payment.findOneAndUpdate(
      { _id: req.params.id, ...scopeFor(req.user) },
      sanitize(req.body),
      { new: true, runValidators: true },
    )
    if (!updated) return res.status(404).json({ message: 'Payment not found' })
    res.json(updated)
  } catch (err) {
    next(err)
  }
})

router.delete('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Payment not found' })
    }
    const deleted = await Payment.findOneAndDelete({
      _id: req.params.id,
      ...scopeFor(req.user),
    })
    if (!deleted) return res.status(404).json({ message: 'Payment not found' })
    res.json({ success: true, id: req.params.id })
  } catch (err) {
    next(err)
  }
})

export default router
