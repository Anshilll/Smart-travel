const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const cookieParser = require('cookie-parser');
const jwt = require('jsonwebtoken');
require('dotenv').config();

// Import routes
const { router: authRoutes } = require('./routes/auth');
const userRoutes = require('./routes/user');
const emergencyRoutes = require('./routes/emergency');
const guideRoutes = require('./routes/guide');
const adminRoutes = require('./routes/admin');
const session = require('express-session');
const MongoStore = require('connect-mongo');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(cookieParser());

// Set EJS as template engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

const dbUrl = process.env.MONGODB_URI;

main()
  .then(() => {
    console.log('Connected to DB');
  })
  .catch((err) => {
    console.error(err);
  });

async function main() {
  try {
    await mongoose.connect(dbUrl, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      ssl: true,
      tlsAllowInvalidCertificates: false,
      serverSelectionTimeoutMS: 10000,
    });
    console.log("✅ MongoDB connected");
  } catch (err) {
    console.error("❌ MongoDB connection error:", err.message);
    process.exit(1); // stop server if DB fails
  }
}

const store = MongoStore.create({
  mongoUrl: dbUrl,
  crypto: {
    secret: process.env.SECRET,
  },
  touchAfter: 24 * 3600,
});

store.on("error", () => {
  console.log("Session store error");
});

const sessionOptions = {
  store,
  secret: process.env.SECRET,
  resave: false,
  saveUninitialized: true,
  cookie: {
    expires: Date.now() + 1000 * 60 * 60 * 24 * 7, // 1 week
    maxAge: 1000 * 60 * 60 * 24 * 7,
    httpOnly: true,
  },
};

// Socket.IO Connection
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join-user', (userId) => {
    socket.join(`user-${userId}`);
  });

  socket.on('location-update', (data) => {
    socket.broadcast.to('admin-room').emit('user-location', data);
    checkGeofencing(data, io);
  });

  socket.on('sos-alert', (data) => {
    console.log('SOS Alert received:', data);
    io.to('admin-room').emit('emergency-alert', {
      ...data,
      timestamp: new Date(),
      type: 'SOS'
    });
    saveEmergencyAlert(data);
  });

  socket.on('join-admin', () => {
    socket.join('admin-room');
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// Geofencing check function
function checkGeofencing(locationData, io) {
  const unsafeZones = [
    { lat: 28.6129, lng: 77.2295, radius: 500, name: "Construction Zone" },
    { lat: 28.6139, lng: 77.2090, radius: 300, name: "High Crime Area" }
  ];

  unsafeZones.forEach(zone => {
    const distance = calculateDistance(
      locationData.latitude,
      locationData.longitude,
      zone.lat,
      zone.lng
    );

    if (distance <= zone.radius) {
      io.to(`user-${locationData.userId}`).emit('geofence-alert', {
        message: `Warning: You are entering ${zone.name}`,
        zone: zone.name,
        distance: Math.round(distance)
      });
    }
  });
}

// Distance calculation function
function calculateDistance(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;

  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Save emergency alert to database
async function saveEmergencyAlert(alertData) {
  try {
    const Emergency = require('./models/Emergency');
    const emergency = new Emergency({
      userId: alertData.userId,
      location: {
        type: 'Point',
        coordinates: [alertData.longitude, alertData.latitude]
      },
      message: alertData.message || 'SOS Alert',
      status: 'active',
      timestamp: new Date()
    });
    await emergency.save();
  } catch (error) {
    console.error('Error saving emergency alert:', error);
  }
}

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/emergency', emergencyRoutes);
app.use('/api/guide', guideRoutes);
app.use('/api/admin', adminRoutes);

// Main routes
app.get('/', (req, res) => {
  res.render('index', {
    title: 'STTSE - Smart Travel & Tourist Safety Ecosystem',
    page: 'home'
  });
});

app.get('/tourist', (req, res) => {
  res.render('tourist/dashboard', {
    title: 'Tourist Dashboard - STTSE',
    page: 'tourist'
  });
});

app.get('/guide', (req, res) => {
  res.render('guide/dashboard', {
    title: 'Guide Dashboard - STTSE',
    page: 'guide'
  });
});

// Admin auth helpers
function getTokenFromCookies(req) {
  return req.cookies && req.cookies.token ? req.cookies.token : null;
}

function verifyAdmin(req, res, next) {
  const token = getTokenFromCookies(req);
  if (!token) {
    return res.redirect('/admin/login');
  }
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret');
    if (payload.role !== 'admin') {
      return res.redirect('/admin/login');
    }
    req.user = payload;
    next();
  } catch (e) {
    return res.redirect('/admin/login');
  }
}

// Admin login routes
app.get('/admin/login', (req, res) => {
  res.render('admin/login', {
    title: 'Admin Login - STTSE',
    page: 'admin'
  });
});

app.post('/admin/login', (req, res) => {
  const { email, password } = req.body;
  const ADMIN_EMAIL = 'admin@gmail.com';
  const ADMIN_PASSWORD = 'admin';

  if (email === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
    const token = jwt.sign(
      { userId: 'static-admin', role: 'admin', email: ADMIN_EMAIL },
      process.env.JWT_SECRET || 'fallback-secret',
      { expiresIn: '2h' }
    );
    res.cookie('token', token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: false
    });
    return res.redirect('/admin');
  }
  return res.status(401).render('admin/login', {
    title: 'Admin Login - STTSE',
    page: 'admin',
    error: 'Invalid email or password'
  });
});

app.post('/admin/logout', (req, res) => {
  res.clearCookie('token');
  res.redirect('/admin/login');
});

app.get('/admin', verifyAdmin, (req, res) => {
  res.render('admin/dashboard', {
    title: 'Admin Dashboard - STTSE',
    page: 'admin'
  });
});

app.get('/register', (req, res) => {
  res.render('auth/register', {
    title: 'Register - STTSE',
    page: 'register'
  });
});

app.get('/login', (req, res) => {
  res.render('auth/login', {
    title: 'Login - STTSE',
    page: 'login'
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`STTSE Server running on port ${PORT}`);
  console.log(`Visit: http://localhost:${PORT}`);
});

module.exports = { app, io };
