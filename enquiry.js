'use strict';
const express = require('express');
const { Enquiry } = require('../models');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// POST /api/v1/enquiry  — submit from website
router.post('/', async (req, res, next) => {
  try {
    const { name, email, phone, service, message } = req.body;
    if (!name || !phone || !service) {
      return res.status(400).json({ error: 'Name, phone and service are required.' });
    }
    const enq = await Enquiry.create({ name, email, phone, service, message });

    const appEvents = req.app.get('appEvents');
    if (appEvents) appEvents.emit('enquiry:new', { name, service });

    const io = req.app.get('io');
    if (io) io.emit('admin:enquiry', { name, service, timestamp: new Date() });

    res.status(201).json({ message: 'Enquiry received!', id: enq._id });
  } catch (err) { next(err); }
});

// GET /api/v1/enquiry  — admin: list all (paginated)
router.get('/', authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const page   = Math.max(1, parseInt(req.query.page) || 1);
    const limit  = Math.min(50, parseInt(req.query.limit) || 15);
    const filter = {};
    if (req.query.status) filter.status = req.query.status;

    const [data, total] = await Promise.all([
      Enquiry.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      Enquiry.countDocuments(filter),
    ]);
    res.json({ data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (err) { next(err); }
});

// PATCH /api/v1/enquiry/:id  — update status
router.patch('/:id', authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const enq = await Enquiry.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
    if (!enq) return res.status(404).json({ error: 'Enquiry not found.' });
    res.json(enq);
  } catch (err) { next(err); }
});

// DELETE /api/v1/enquiry/:id
router.delete('/:id', authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    await Enquiry.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted.' });
  } catch (err) { next(err); }
});

module.exports = router;
