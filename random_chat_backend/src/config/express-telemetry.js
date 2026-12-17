const morgan = require('morgan');
const { randomUUID } = require('node:crypto');
const logger = require('../utils/logger');
const metricsService = require('../services/MetricsService');

// 1. Correlation ID Middleware
const correlationIdMiddleware = (req, res, next) => {
    req.id = req.headers['x-request-id'] || randomUUID();
    res.setHeader('X-Request-Id', req.id);
    next();
};

// 2. Morgan Logger (Stream to Winston)
const morganMiddleware = morgan(
    // JSON format for Morgan logic? Or standard combined?
    // Let's use a custom token format that we can parse or just pass message to Winston
    // ':method :url :status :res[content-length] - :response-time ms',
    (tokens, req, res) => {
        return JSON.stringify({
            method: tokens.method(req, res),
            url: tokens.url(req, res),
            status: Number.parseFloat(tokens.status(req, res)),
            content_length: tokens.res(req, res, 'content-length'),
            response_time: Number.parseFloat(tokens['response-time'](req, res)),
            correlation_id: req.id
        });
    },
    {
        stream: {
            write: (message) => {
                // Morgan adds a newline, trim it
                const date = JSON.parse(message);
                logger.info('HTTP Request', date);
            }
        }
    }
);

// 3. Prometheus Metrics Middleware
const metricsMiddleware = (req, res, next) => {
    const start = process.hrtime();

    res.on('finish', () => {
        const diff = process.hrtime(start);
        const timeInSeconds = (diff[0] * 1e9 + diff[1]) / 1e9;

        // Exclude /metrics from metrics to avoid noise
        if (req.originalUrl !== '/metrics') {
            metricsService.observeRequestDuration(
                req.method,
                req.route ? req.route.path : req.originalUrl,
                res.statusCode,
                timeInSeconds
            );
        }
    });

    next();
};

module.exports = {
    correlationIdMiddleware,
    morganMiddleware,
    metricsMiddleware
};
