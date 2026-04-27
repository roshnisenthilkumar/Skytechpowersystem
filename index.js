'use strict';
const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');

// ── User ──────────────────────────────────────────────────────
const userSchema = new mongoose.Schema({
  name:      { type: String, required: true, trim: true },
  email:     { type: String, required: true, unique: true, lowercase: true, trim: true },
  password:  { type: String, required: true, minlength: 6 },
  phone:     { type: String, trim: true },
  role:      { type: String, enum: ['user', 'admin'], default: 'user' },
}, { timestamps: true });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

// ── Enquiry ───────────────────────────────────────────────────
const enquirySchema = new mongoose.Schema({
  name:    { type: String, required: true, trim: true },
  email:   { type: String, trim: true },
  phone:   { type: String, required: true, trim: true },
  service: { type: String, required: true },
  message: { type: String },
  status:  { type: String, enum: ['new', 'contacted', 'closed'], default: 'new' },
}, { timestamps: true });

// ── Review ────────────────────────────────────────────────────
const reviewSchema = new mongoose.Schema({
  name:  { type: String, required: true, trim: true },
  role:  { type: String, default: 'Customer' },
  stars: { type: Number, required: true, min: 1, max: 5 },
  text:  { type: String, required: true, minlength: 10 },
  approved: { type: Boolean, default: true },
}, { timestamps: true });

// ── Product ───────────────────────────────────────────────────
const productSchema = new mongoose.Schema({
  title:    { type: String, required: true, trim: true },
  category: { type: String, required: true },
  price:    { type: String, default: 'Price on Request' },
  unit:     { type: String, default: '/Piece' },
  brand:    { type: String },
  badge:    { type: String },
  icon:     { type: String, default: '⚡' },
  img:      { type: String },
  specs:    [String],
}, { timestamps: true });

// ── Chat Message ──────────────────────────────────────────────
const chatMsgSchema = new mongoose.Schema({
  name:    String,
  message: String,
  room:    { type: String, default: 'general' },
}, { timestamps: true });

module.exports = {
  User:    mongoose.model('User',    userSchema),
  Enquiry: mongoose.model('Enquiry', enquirySchema),
  Review:  mongoose.model('Review',  reviewSchema),
  Product: mongoose.model('Product', productSchema),
  ChatMsg: mongoose.model('ChatMsg', chatMsgSchema),
};
