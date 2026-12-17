const winston = require('winston');

const logger = winston.createLogger({
    level: process.env.LOG_LEVEL || 'info', // Default to info, can be 'debug' via env
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json()
    ),
    defaultMeta: { service: 'random-chat-backend' },
    transports: [
        new winston.transports.Console({
            format: winston.format.combine(
                winston.format.timestamp(),
                // In dev, usage simple format? Or stick to JSON for consistency?
                // Let's stick to JSON for "Enterprise Grade" objective, but maybe colorize in dev if needed.
                // For now, simple JSON is safest.
                winston.format.json()
            )
        })
    ],
});

module.exports = logger;
