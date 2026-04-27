'use strict';
const express = require('express');
const { Review } = require('../models');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// POST /api/v1/reviews
router.post('/', async (req, res, next) => {
  try {
    const { name, role, stars, text } = req.body;
    if (!name || !stars || !text) return res.status(400).json({ error: 'Name, stars and text required.' });
    if (text.length < 10) return res.status(400).json({ error: 'Review must be at least 10 characters.' });

    const review = await Review.create({ name, role: role || 'Customer', stars: Number(stars), text });

    const io = req.app.get('io');
    if (io) io.emit('rating:updated', { name, stars });

    const appEvents = req.app.get('appEvents');
    if (appEvents) appEvents.emit('review:new', { name, stars });

    res.status(201).json(review);
  } catch (err) { next(err); }
});

// GET /api/v1/reviews
router.get('/', async (req, res, next) => {
  try {
    const limit = Math.min(100, parseInt(req.query.limit) || 50);
    const data  = await Review.find({ approved: true }).sort({ createdAt: -1 }).limit(limit);
    const total = await Review.countDocuments({ approved: true });
    const avg   = total ? data.reduce((s, r) => s + r.stars, 0) / total : 0;
    res.json({ data, stats: { total, avgRating: avg.toFixed(1) } });
  } catch (err) { next(err); }
});

// DELETE /api/v1/reviews/:id  — admin only
router.delete('/:id', authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    await Review.findByIdAndDelete(req.params.id);
    res.json({ message: 'Review deleted.' });
  } catch (err) { next(err); }
});

module.exports = router;
