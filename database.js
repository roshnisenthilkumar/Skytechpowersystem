'use strict';
const mongoose = require('mongoose');

const connectDB = async () => {
  const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/skytech';
  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000, // 10s timeout for Render cold starts
    });
    console.log(`✅ [MongoDB] Connected`);
  } catch (err) {
    console.error(`❌ [MongoDB] Connection failed: ${err.message}`);
    throw err; // let server.js decide what to do
  }
};

module.exports = connectDB;
