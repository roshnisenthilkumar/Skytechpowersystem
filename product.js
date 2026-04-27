'use strict';
const express = require('express');
const { Product } = require('../models');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// GET /api/v1/products
router.get('/', async (req, res, next) => {
  try {
    const limit    = Math.min(100, parseInt(req.query.limit) || 50);
    const filter   = {};
    if (req.query.category) filter.category = req.query.category;
    const data  = await Product.find(filter).sort({ createdAt: -1 }).limit(limit);
    const total = await Product.countDocuments(filter);
    res.json({ data, total });
  } catch (err) { next(err); }
});

// DELETE /api/v1/products/:id — admin
router.delete('/:id', authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    await Product.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted.' });
  } catch (err) { next(err); }
});

// POST /api/v1/products/seed/all — admin: seed demo products
router.post('/seed/all', authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    await Product.deleteMany({});
    const seeds = [
      { title: 'Eaton Online UPS', category: 'online-ups', price: 'Price on Request', brand: 'Eaton', badge: 'Top Brand', icon: '⚡', img: 'images/Eaton_online_ups.png', specs: ['1 kVA – 200 kVA', 'True Online Double Conversion', 'Input: 160–280V', 'Efficiency: 96%'] },
      { title: 'APC Online UPS', category: 'online-ups', price: 'Price on Request', brand: 'APC', icon: '⚡', img: 'images/APC_online_ups.png', specs: ['1 kVA – 120 kVA', 'Smart-UPS Series', 'LCD Panel', 'SNMP Ready'] },
      { title: 'BPE Online UPS', category: 'online-ups', price: 'Price on Request', brand: 'BPE', badge: 'Popular', icon: '⚡', img: 'images/bpe_ups.png', specs: ['1 kVA – 60 kVA', 'IGBT Based', 'Double Conversion', 'BIS Certified'] },
      { title: 'Exide Tubular Battery 150 AH', category: 'battery', price: '₹14,500', unit: '/Piece', brand: 'Exide', icon: '🔋', img: 'images/exide_battery.png', specs: ['Type: Tall Tubular', 'Capacity: 150 AH', 'Warranty: 5 Years', 'Suitable For: Home Inverter'] },
      { title: 'Amaron Tubular Battery 165 AH', category: 'battery', price: 'Price on Request', brand: 'Amaron', icon: '🔋', img: 'images/Amaron_battery.png', specs: ['Capacity: 165 AH', 'Hi-Life Tubular', 'Warranty: 5 Years', 'Fast Charging'] },
      { title: 'SF Sonic SMF Battery', category: 'battery', price: 'Price on Request', brand: 'SF Sonic', icon: '🔋', img: 'images/SF_Sonic_battery.png', specs: ['Type: SMF Sealed', 'Maintenance Free', 'Application: UPS & Inverter', 'Spill-Proof Design'] },
      { title: 'Standard Servo Stabilizer', category: 'stabilizer', price: 'Price on Request', unit: '/Unit', icon: '📊', img: 'images/standard_servo_stabilizer.png', specs: ['1 KVA – 500 KVA', 'Servo Controlled', 'Response Time: <20 ms', 'Single & Three Phase'] },
      { title: 'Krykard Digital Stabilizer', category: 'stabilizer', price: 'Price on Request', brand: 'Krykard', icon: '📊', img: 'images/Krykard_stabilizer.png', specs: ['3 KVA – 10 KVA', 'Static/Digital', 'Digital LCD Display', 'Zero Moving Parts'] },
      { title: 'Microtek Offline UPS', category: 'offline-ups', price: 'Price on Request', brand: 'Microtek', icon: '🔌', img: 'images/Microtek_ups.png', specs: ['600VA – 2 kVA', 'Home & Office Use', 'Transfer Time: <10 ms', 'Internal Battery'] },
      { title: 'Lift Inverter 10 KVA', category: 'inverter', price: 'Price on Request', unit: '/Unit', icon: '🔼', img: 'images/lift_inverter_1.png', specs: ['Capacity: 10 kVA', '3 Phase Output', 'External Battery', 'Overload Protection'] },
      { title: 'Ongrid Solar System 3 KW', category: 'solar', price: 'Price on Request', unit: '/Unit', icon: '☀️', img: 'images/ongrid_solar_1.jfif', specs: ['Grid-Tied', 'Net Metering Eligible', 'Subsidy: PM Surya Ghar', 'Panel Warranty: 25 Years'] },
      { title: 'Solar Water Pump 5 HP', category: 'solar', price: 'Price on Request', unit: '/Unit', icon: '☀️', img: 'images/solar_pump_1.jfif', specs: ['5 HP Capacity', 'PM-KUSUM Eligible', 'Agriculture & Borewell', 'Zero Running Cost'] },
    ];
    await Product.insertMany(seeds);
    res.json({ message: `${seeds.length} products seeded successfully.` });
  } catch (err) { next(err); }
});

module.exports = router;
