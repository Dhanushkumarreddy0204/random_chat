const rateLimit = require('express-rate-limit');
const { globalLimiterConfig, authLimiterConfig } = require('../config/security');

const globalLimiter = rateLimit(globalLimiterConfig);
const authLimiter = rateLimit(authLimiterConfig);

module.exports = {
    globalLimiter,
    authLimiter
};
