'use strict';
const express = require('express');
const { Enquiry, Review, User, Product } = require('../models');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

// All routes here already pass through authenticateToken (mounted in server.js)
router.use(requireAdmin);

// GET /api/v1/admin/dashboard
router.get('/dashboard', async (req, res, next) => {
  try {
    const [enqCount, revCount, userCount, prodCount, newEnqs, recentRevs] = await Promise.all([
      Enquiry.countDocuments(),
      Review.countDocuments(),
      User.countDocuments(),
      Product.countDocuments(),
      Enquiry.find({ status: 'new' }).sort({ createdAt: -1 }).limit(10),
      Review.find({ approved: true }).sort({ createdAt: -1 }).limit(5),
    ]);
    res.json({ stats: { enqCount, revCount, userCount, prodCount }, newEnqs, recentRevs });
  } catch (err) { next(err); }
});

// GET /api/v1/admin/users
router.get('/users', async (req, res, next) => {
  try {
    const data = await User.find({}).select('-password').sort({ createdAt: -1 });
    res.json({ data });
  } catch (err) { next(err); }
});

module.exports = router;
