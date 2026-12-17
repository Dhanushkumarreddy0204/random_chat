require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');
const hpp = require('hpp');
const connectDB = require('./config/db');
const { helmetConfig, corsConfig } = require('./config/security');
const { globalLimiter } = require('./middleware/rateLimiter');
const requireAccount = require('./middleware/authMiddleware');

// Import routes
const authRoutes = require('./routes/auth');
const profileRoutes = require('./routes/profile');
const chatRoutes = require('./routes/chat');

const app = express();
const PORT = process.env.PORT || 5000;

// Create HTTP server
const http = require('http');
const server = http.createServer(app);
const { Server } = require("socket.io");
const SocketManager = require('./services/socketManager');

// Socket.IO Setup
const io = new Server(server, {
    cors: corsConfig,
    allowRequest: (req, callback) => callback(null, !req.headers.origin || corsConfig.origin.includes(req.headers.origin))
});

// Initialize Socket Manager
const socketAuth = require('./middleware/socketAuth');
io.use(socketAuth);
const manager = new SocketManager(io);
server.shutdownChats = () => manager.shutdown();
app.set('io', io);

// Middleware
app.use(helmet(helmetConfig)); // [NEW] Security Headers
app.use(cors(corsConfig));     // [UPDATE] Centralized CORS
app.use(express.json({ limit: '10kb' })); // [NEW] Body limit
app.use(express.urlencoded({ extended: true }));

// [NEW] Security Middleware
app.use(mongoSanitize()); // Prevent NoSQL Injection
app.use(xss());           // Clean XSS from body
app.use(hpp());           // Prevent Parameter Pollution
app.use('/api', globalLimiter); // Rate Limit API routes

// [NEW] Telemetry
const { correlationIdMiddleware, morganMiddleware, metricsMiddleware } = require('./config/express-telemetry');
const metricsService = require('./services/MetricsService');

app.use(correlationIdMiddleware);
app.use(morganMiddleware);
app.use(metricsMiddleware);

function authorizeMetrics(req, res, next) {
    if (process.env.NODE_ENV !== 'production') return next();
    return requireAccount(req, res, () => {
        if (String(req.user._id) !== process.env.CHAT_MODERATOR_ID) return res.sendStatus(403);
        next();
    });
}

app.get('/metrics', authorizeMetrics, async (req, res) => {
    try {
        res.set('Content-Type', await metricsService.getMetricsContentType());
        res.end(await metricsService.getMetrics());
    } catch (err) {
        res.status(500).end(err);
    }
});
if (process.env.NODE_ENV === 'development') {
    app.use((req, res, next) => {
        console.log(`${req.method} ${req.path}`);
        next();
    });
}

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/chats', chatRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Server is running',
        eventsEnabled: Boolean(process.env.CHAT_EVENT_ID && process.env.CHAT_EVENT_NAME && process.env.CHAT_EVENT_CODE),
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});

app.get('/ready', (req, res) => {
    const mongoState = require('mongoose').connection.readyState;
    if (mongoState === 1) {
        res.status(200).send('OK');
    } else {
        res.status(503).send('Not Ready');
    }
});

// Root endpoint
app.get('/', (req, res) => {
    res.json({
        message: 'Random Chat API',
        version: '1.0.0',
        endpoints: {
            auth: '/api/auth (POST /signup, POST /login)',
            profile: '/api/profile (GET /)',
            health: '/api/health'
        }
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Route not found'
    });
});

// Global error handler
app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(err.status || 500).json({
        success: false,
        message: err.message || 'Internal server error',
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
});

server.start = async ({ host, flushDatabase, stopDatabase } = {}) => {
    await connectDB();
    const shutdown = async () => {
        server.close();
        await server.shutdownChats();
        io.close();
        await flushDatabase?.();
        await require('mongoose').disconnect();
        await stopDatabase?.();
    };
    process.once('SIGINT', shutdown);
    process.once('SIGTERM', shutdown);
    server.listen(PORT, host, () => console.log(`Chat API listening on port ${PORT}`));
};

if (require.main === module) server.start();

module.exports = server;
