const helmet = require('helmet');

const isProduction = process.env.NODE_ENV === 'production';
const localOrigins = ['localhost', '127.0.0.1'].flatMap(host =>
    [4173, 5173, 5174, 5175].map(port => `http://${host}:${port}`)
);

// 1. Helmet Configuration (HTTP Headers)
const helmetConfig = {
    contentSecurityPolicy: isProduction ? {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", "'unsafe-inline'"], // unsafe-inline often needed for some React setups or inline scripts, tighten if possible
            styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
            fontSrc: ["'self'", "https://fonts.gstatic.com"],
            imgSrc: ["'self'", "data:", "https:"],
            connectSrc: ["'self'", "wss:", "https:"] // Allow websocket connections
        }
    } : false, // Disable CSP in dev for easier debugging usually, or relax it
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" }
};

// 2. Rate Limiting Configuration
// Note: We will use these config objects to instantiate limiters in middleware/rateLimiter.js

const globalLimiterConfig = {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per windowMs
    standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers
    message: { success: false, message: 'Too many requests from this IP, please try again after 15 minutes' }
};

const authLimiterConfig = {
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 10,
    skipSuccessfulRequests: true, // Count failed authentication attempts only.
    message: { success: false, message: 'Too many login attempts, please try again after an hour' }
};

const clientOrigin = process.env.CLIENT_URL?.trim();
const corsConfig = {
    origin: isProduction
        ? (clientOrigin ? [clientOrigin] : [])
        : localOrigins,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true
};

module.exports = {
    helmetConfig,
    globalLimiterConfig,
    authLimiterConfig,
    corsConfig
};
