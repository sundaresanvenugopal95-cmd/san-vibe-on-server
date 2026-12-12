import { Router } from 'express'

/**
 * Builds a standard REST router for a Mongoose model.
 * GET /        list (newest first)
 * GET /:id     single
 * POST /       create
 * PATCH /:id   partial update
 * DELETE /:id  delete
 */
export function crudRouter(Model) {
  const router = Router()

  router.get('/', async (_req, res, next) => {
    try {
      const items = await Model.find().sort({ createdAt: -1 })
      res.json(items)
    } catch (err) {
      next(err)
    }
  })

  router.get('/:id', async (req, res, next) => {
    try {
      const item = await Model.findById(req.params.id)
      if (!item) return res.status(404).json({ message: 'Not found' })
      res.json(item)
    } catch (err) {
      next(err)
    }
  })

  router.post('/', async (req, res, next) => {
    try {
      const created = await Model.create(req.body)
      res.status(201).json(created)
    } catch (err) {
      next(err)
    }
  })

  router.patch('/:id', async (req, res, next) => {
    try {
      const updated = await Model.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true,
      })
      if (!updated) return res.status(404).json({ message: 'Not found' })
      res.json(updated)
    } catch (err) {
      next(err)
    }
  })

  router.delete('/:id', async (req, res, next) => {
    try {
      const deleted = await Model.findByIdAndDelete(req.params.id)
      if (!deleted) return res.status(404).json({ message: 'Not found' })
      res.json({ success: true, id: req.params.id })
    } catch (err) {
      next(err)
    }
  })

  return router
}
