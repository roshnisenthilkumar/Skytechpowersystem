/**
 * ============================================================
 * SKYTECH POWER SYSTEMS — server.js
 * Render-ready: handles PORT, CORS, trust proxy, sessions
 * ============================================================
 */

'use strict';
require('dotenv').config();

// ── Core Node.js modules ──────────────────────────────────────
const http             = require('http');
const path             = require('path');
const fs               = require('fs');
const zlib             = require('zlib');
const { EventEmitter } = require('events');

// ── Express + third-party ─────────────────────────────────────
const express      = require('express');
const mongoose     = require('mongoose');
const cookieParser = require('cookie-parser');
const session      = require('express-session');
const cors         = require('cors');
const morgan       = require('morgan');
const helmet       = require('helmet');
const rateLimit    = require('express-rate-limit');
const { Server }   = require('socket.io');

// ── Internal modules ──────────────────────────────────────────
const connectDB             = require('./config/database');
const { authenticateToken } = require('./middleware/auth');
const errorHandler          = require('./middleware/errorHandler');
const requestLogger         = require('./middleware/requestLogger');
const { ChatMsg }           = require('./models');

// ── Routes ────────────────────────────────────────────────────
const authRoutes    = require('./routes/auth');
const enquiryRoutes = require('./routes/enquiry');
const reviewRoutes  = require('./routes/review');
const productRoutes = require('./routes/product');
const adminRoutes   = require('./routes/admin');

// ══════════════════════════════════════════════════════════════
//  EventEmitter — custom app event bus
// ══════════════════════════════════════════════════════════════
class AppEvents extends EventEmitter {}
const appEvents = new AppEvents();

appEvents.on('enquiry:new',  d => console.log(`📩 [EVENT] Enquiry: ${d.name} → ${d.service}`));
appEvents.on('review:new',   d => console.log(`⭐ [EVENT] Review: ${d.name} — ${d.stars} stars`));
appEvents.on('user:login',   d => console.log(`🔐 [EVENT] Login: ${d.email}`));
appEvents.on('chat:message', d => console.log(`💬 [EVENT] Chat: ${d.name}: ${d.message}`));
appEvents.on('server:start', d => console.log(`🚀 [EVENT] Server up on port ${d.port}`));

// ══════════════════════════════════════════════════════════════
//  fs — ensure logs directory exists (writable on Render too)
// ══════════════════════════════════════════════════════════════
const logsDir = path.join(__dirname, 'logs');
if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir, { recursive: true });

const writeLog = (file, msg, cb) => {
  fs.appendFile(
    path.join(logsDir, file),
    `[${new Date().toISOString()}] ${msg}\n`,
    cb || (() => {})
  );
};
writeLog('startup.log', 'Server process started...');

// ══════════════════════════════════════════════════════════════
//  Zlib demo
// ══════════════════════════════════════════════════════════════
const appInfo = JSON.stringify({ app: 'Skytech', version: '1.0.0', started: new Date() });
zlib.gzip(Buffer.from(appInfo), (err, buf) => {
  if (!err) {
    fs.writeFile(path.join(logsDir, 'app_info.gz'), buf, () => {
      console.log(`📦 [Zlib] Compressed app info → ${buf.length} bytes`);
    });
  }
});

// ══════════════════════════════════════════════════════════════
//  EXPRESS APP + HTTP SERVER
// ══════════════════════════════════════════════════════════════
const app    = express();
const server = http.createServer(app);

const isProduction = process.env.NODE_ENV === 'production';

// ── Socket.IO — allow all origins (Render serves same domain) ─
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
  transports: ['websocket', 'polling'],
});

app.set('io', io);
app.set('appEvents', appEvents);

// ══════════════════════════════════════════════════════════════
//  MIDDLEWARE STACK
// ══════════════════════════════════════════════════════════════

// IMPORTANT for Render: it sits behind a proxy
app.set('trust proxy', 1);

// Security headers
app.use(helmet({
  contentSecurityPolicy: false, // keep disabled so frontend scripts work
  crossOriginEmbedderPolicy: false,
}));

// Rate limiting
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 200 });
app.use('/api/', limiter);

// CORS — open for same-domain deploy on Render; lock down if you add a separate frontend
app.use(cors({ origin: true, credentials: true }));

// Logging — use 'combined' in production for proper log format
app.use(morgan(isProduction ? 'combined' : 'dev'));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser(process.env.SESSION_SECRET || 'skytech_session_secret'));

app.use(session({
  secret: process.env.SESSION_SECRET || 'skytech_session_secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: isProduction,   // true on Render (HTTPS), false locally
    httpOnly: true,
    sameSite: isProduction ? 'none' : 'lax', // needed for cross-site cookies on Render
    maxAge: 24 * 60 * 60 * 1000,
  },
}));

app.use(requestLogger);

// ── Serve static files ────────────────────────────────────────
app.use(express.static(path.join(__dirname, 'public')));

// ══════════════════════════════════════════════════════════════
//  API ROUTES
// ══════════════════════════════════════════════════════════════
app.use('/api/v1/auth',     authRoutes);
app.use('/api/v1/enquiry',  enquiryRoutes);
app.use('/api/v1/reviews',  reviewRoutes);
app.use('/api/v1/products', productRoutes);
app.use('/api/v1/admin',    authenticateToken, adminRoutes);

// ── Health check (Render uses this to check service is alive) ─
app.get('/api/v1/health', (req, res) => {
  res.setHeader('X-App', 'Skytech Power Systems');
  res.status(200).json({
    status:    'OK',
    message:   'Server is running',
    env:       process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
    uptime:    `${Math.floor(process.uptime())}s`,
    mongodb:   mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  });
});

// ── Stream demo ───────────────────────────────────────────────
app.get('/api/v1/stream', (req, res) => {
  const { Readable } = require('stream');
  const readable = new Readable({ read() {} });
  readable.push(JSON.stringify({ message: 'Streaming from Sky Tech API', time: new Date() }));
  readable.push(null);
  res.setHeader('Content-Type', 'application/json');
  readable.pipe(res);
});

// ── Serve HTML pages ──────────────────────────────────────────
app.get('/admin', (req, res) =>
  res.sendFile(path.join(__dirname, 'public', 'admin.html'))
);

// Catch-all: serve index.html for any unknown route (SPA support)
app.get('*', (req, res) => {
  // Don't redirect API routes
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'Route not found', path: req.path });
  }
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ── Global error handler ──────────────────────────────────────
app.use(errorHandler);

// ══════════════════════════════════════════════════════════════
//  SOCKET.IO — Real-time Chat + AI
// ══════════════════════════════════════════════════════════════
const onlineUsers = new Map();

const AI_KB = {
  ups: {
    keywords: ['ups', 'uninterruptible', 'online ups', 'offline ups', 'inverter ups'],
    products: [
      { name: 'Online UPS 6 KVA',        price: '₹78,000',    brand: 'Numeric', specs: 'Single Phase, 6 KVA' },
      { name: 'APC 60 KVA Online UPS',   price: '₹19,90,000', brand: 'APC',     specs: '3 Phase IN/OUT' },
      { name: 'IGBT Online UPS 5 KVA',   price: '₹24,500',    brand: 'Hitachi', specs: '1 Phase IN/OUT' },
    ],
    info: 'Authorized dealers for Numeric, APC, Hitachi, HYKON UPS systems. All come with warranty and AMC support.',
  },
  solar: {
    keywords: ['solar', 'ongrid', 'offgrid', 'off-grid', 'on-grid', 'solar pump', 'water pump', 'panel'],
    products: [
      { name: 'Ongrid Solar System 3 KW', price: 'Price on Request', brand: 'Multiple', specs: 'Grid-tied, Net metering' },
      { name: 'Offline Solar UPS 2 KVA',  price: 'Price on Request', brand: 'Multiple', specs: 'Battery backup 6-12 hrs' },
      { name: 'Solar Water Pump 5 HP',    price: 'Price on Request', brand: 'Multiple', specs: 'Borewell, drip irrigation' },
    ],
    info: 'Complete solar solutions — supply, installation, AMC. Eligible for PM Surya Ghar & PM-KUSUM subsidies. Free site survey!',
  },
  battery: {
    keywords: ['battery', 'tubular', 'smf', 'vrla', 'inverter battery', 'backup', 'ah', 'ampere'],
    products: [
      { name: 'Exide Tubular Battery 150 AH',   price: '₹14,500', brand: 'Exide',    specs: '5 Year warranty' },
      { name: 'Luminous Tubular Battery 150 AH', price: '₹13,800', brand: 'Luminous', specs: '4 Year warranty' },
      { name: 'Okaya SMF Battery 150 AH',        price: '₹12,800', brand: 'Okaya',    specs: 'VRLA, Maintenance free' },
    ],
    info: 'All major brands — Exide, Luminous, Okaya, Microtek, SF Sonic. Genuine products with full warranty.',
  },
  stabilizer: {
    keywords: ['stabilizer', 'voltage', 'servo', 'avr', 'cvt', 'regulator'],
    products: [
      { name: 'Single Phase Stabilizer 5 KVA',   price: '₹8,500',   brand: 'Multiple', specs: 'Servo controlled' },
      { name: 'Three Phase Stabilizer 10 KVA',   price: '₹45,000',  brand: 'Multiple', specs: 'Industrial use' },
    ],
    info: 'Servo voltage stabilizers for homes, offices, and industrial use. Single and three phase available.',
  },
  inverter: {
    keywords: ['home inverter', 'lift inverter', 'inverter', 'power backup'],
    products: [
      { name: 'Home Inverter 700 VA',  price: '₹4,500',           brand: 'Luminous', specs: 'Pure sine wave' },
      { name: 'Lift Inverter 10 KVA', price: 'Price on Request',  brand: 'Multiple', specs: 'Dedicated lift, 3 phase' },
    ],
    info: 'Home inverters and dedicated lift inverter systems for residential and commercial buildings.',
  },
  amc: {
    keywords: ['amc', 'maintenance', 'service', 'repair', 'annual', 'contract'],
    products: [],
    info: 'Annual Maintenance Contracts (AMC) for all brands. 24/7 emergency support. Call +91-99945 06370.',
  },
  contact: {
    keywords: ['address', 'location', 'phone', 'call', 'email', 'contact', 'where', 'hours', 'timing'],
    products: [],
    info: '📍 5/270, Balaji Complex, 7th Street Ext, Gandhipuram, Coimbatore – 641012\n📞 +91-99945 06370\n✉ skytechpowersystems@gmail.com\n🕐 Monday – Saturday: 9:00 AM – 9:00 PM',
  },
};

const generateAIResponse = (message) => {
  const msg = message.toLowerCase().trim();
  if (/^(hi|hello|hey|hlo|hii|good|namaste|vanakkam)/.test(msg)) {
    return `Hello! 👋 Welcome to **Sky Tech Power Systems** support chat.\n\nI can help you with:\n⚡ UPS Systems\n☀️ Solar Solutions\n🔋 Batteries\n📊 Stabilizers\n🔌 Lift Inverters\n🛠️ AMC & Service\n\nWhat do you need help with today?`;
  }
  if (/(thank|thanks|bye|goodbye|ok thanks|got it)/.test(msg)) {
    return `You're welcome! 😊\n\n📞 **+91-99945 06370**\n🕐 Monday – Saturday: 9 AM – 9 PM`;
  }
  for (const [category, data] of Object.entries(AI_KB)) {
    if (data.keywords.some(kw => msg.includes(kw))) {
      let response = `**${category.toUpperCase()} — Sky Tech Power Systems**\n\n${data.info}`;
      if (data.products.length) {
        response += `\n\n📦 **Our Products:**`;
        data.products.forEach(p => {
          response += `\n\n• **${p.name}**\n  Brand: ${p.brand} | Price: ${p.price}\n  ${p.specs}`;
        });
        response += `\n\n📞 Call: **+91-99945 06370**`;
      }
      return response;
    }
  }
  if (/(price|cost|rate|how much|pricing|charges)/.test(msg)) {
    return `💡 **Quick Prices:**\n• Home Inverter: from ₹4,500\n• UPS Systems: from ₹18,500\n• Batteries: from ₹9,500\n• Solar: Free site survey\n\n📞 **+91-99945 06370** for exact pricing.`;
  }
  if (/(warranty|guarantee|support after)/.test(msg)) {
    return `**Warranty Info:**\n🔋 Batteries: 3–5 years\n⚡ UPS Systems: 1–2 years + AMC\n☀️ Solar Panels: 25 years performance\n\nAMC with 24/7 support available. 📞 +91-99945 06370`;
  }
  return `I can help with:\n• "What UPS systems do you have?"\n• "Tell me about solar solutions"\n• "What batteries are available?"\n• "What is your address?"\n• "Do you offer free site survey?"\n\n📞 **+91-99945 06370**`;
};

io.on('connection', (socket) => {
  console.log(`🔌 [Socket.IO] Connected: ${socket.id}`);

  socket.on('user:join', (data) => {
    const room = data.room || 'general';
    onlineUsers.set(socket.id, { name: data.name, room });
    socket.join(room);
    io.to(room).emit('user:joined', {
      name: data.name, message: `${data.name} joined the chat`,
      timestamp: new Date().toISOString(), onlineCount: onlineUsers.size,
    });
    setTimeout(() => {
      socket.emit('message:receive', {
        id: Date.now(), name: '🤖 Sky Tech AI',
        message: `Hello ${data.name}! 👋 Welcome to Sky Tech Power Systems support.\n\nAsk me about UPS, Solar, Batteries, Stabilizers, and more.`,
        timestamp: new Date().toISOString(), isAI: true,
      });
    }, 600);
  });

  socket.on('message:send', (data) => {
    const user  = onlineUsers.get(socket.id);
    const room  = data.room || 'general';
    const msgData = {
      id: Date.now(), name: user ? user.name : 'User',
      message: data.message, timestamp: new Date().toISOString(), isAI: false,
    };
    io.to(room).emit('message:receive', msgData);
    appEvents.emit('chat:message', msgData);
    ChatMsg.create({ name: msgData.name, message: msgData.message, room }).catch(() => {});
    setTimeout(() => {
      socket.emit('message:receive', {
        id: Date.now() + 1, name: '🤖 Sky Tech AI',
        message: generateAIResponse(data.message),
        timestamp: new Date().toISOString(), isAI: true,
      });
    }, 800 + Math.random() * 600);
  });

  socket.on('user:typing',    (data) => {
    const user = onlineUsers.get(socket.id);
    socket.to(data.room || 'general').emit('user:typing', { name: user ? user.name : 'Someone' });
  });
  socket.on('rating:new',     (data) => io.emit('rating:updated', data));
  socket.on('enquiry:submit', (data) => io.emit('admin:enquiry', { ...data, timestamp: new Date().toISOString() }));

  socket.on('disconnect', () => {
    const user = onlineUsers.get(socket.id);
    if (user) {
      io.to(user.room).emit('user:left', {
        name: user.name, message: `${user.name} left the chat`,
        onlineCount: onlineUsers.size - 1,
      });
      onlineUsers.delete(socket.id);
    }
    console.log(`❌ [Socket.IO] Disconnected: ${socket.id}`);
  });
});

// ══════════════════════════════════════════════════════════════
//  START SERVER
// ══════════════════════════════════════════════════════════════
const startServer = async () => {
  try {
    await connectDB();
  } catch (err) {
    writeLog('errors.log', `DB ERROR: ${err.message}`);
    console.warn('⚠️  MongoDB not connected — running in demo mode (no data persistence).');
  }

  // Render assigns PORT via environment variable — always use process.env.PORT
  const PORT = process.env.PORT || 5000;

  server.listen(PORT, '0.0.0.0', () => {
    writeLog('startup.log', `Server started on port ${PORT}`);
    appEvents.emit('server:start', { port: PORT });
    console.log(`
╔══════════════════════════════════════════════════════╗
║        SKYTECH POWER SYSTEMS — SERVER STARTED        ║
╠══════════════════════════════════════════════════════╣
║  ENV         : ${(process.env.NODE_ENV || 'development').padEnd(36)}║
║  PORT        : ${String(PORT).padEnd(36)}║
║  Health      : /api/v1/health                        ║
║  Socket.IO   : Active                                ║
╚══════════════════════════════════════════════════════╝`);
  });
};

startServer();
module.exports = { app, server, io, appEvents };
