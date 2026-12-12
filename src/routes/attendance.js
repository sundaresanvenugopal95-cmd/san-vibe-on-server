import { Router } from 'express'
import { Attendance } from '../models.js'

const router = Router()

// List all attendance records (newest first)
router.get('/', async (_req, res, next) => {
  try {
    const items = await Attendance.find().sort({ date: -1, createdAt: -1 })
    res.json(items)
  } catch (err) {
    next(err)
  }
})

// Upsert a student's status for a given date
router.post('/mark', async (req, res, next) => {
  try {
    const { studentId, studentName, program, date, status } = req.body || {}
    if (!date || !studentId) {
      return res
        .status(400)
        .json({ message: 'studentId and date are required' })
    }
    const record = await Attendance.findOneAndUpdate(
      { studentId, date },
      { studentId, studentName, program, date, status },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    )
    res.json(record)
  } catch (err) {
    next(err)
  }
})

router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await Attendance.findByIdAndDelete(req.params.id)
    if (!deleted) return res.status(404).json({ message: 'Not found' })
    res.json({ success: true, id: req.params.id })
  } catch (err) {
    next(err)
  }
})

export default router
