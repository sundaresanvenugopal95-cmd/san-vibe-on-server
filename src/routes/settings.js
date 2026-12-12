import { Router } from 'express'
import { Settings } from '../models.js'

const router = Router()

// Studio settings is a singleton document
router.get('/', async (_req, res, next) => {
  try {
    let settings = await Settings.findOne()
    if (!settings) settings = await Settings.create({})
    res.json(settings)
  } catch (err) {
    next(err)
  }
})

router.put('/', async (req, res, next) => {
  try {
    const { id: _ignored, ...payload } = req.body || {}
    const settings = await Settings.findOneAndUpdate({}, payload, {
      new: true,
      upsert: true,
      setDefaultsOnInsert: true,
      runValidators: true,
    })
    res.json(settings)
  } catch (err) {
    next(err)
  }
})

export default router
