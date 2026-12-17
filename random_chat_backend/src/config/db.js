const mongoose = require('mongoose');
const { setTimeout: wait } = require('node:timers/promises');

function validateMongoUri(value, production = false) {
    const uri = typeof value === 'string' ? value.trim() : '';
    if (!uri) throw new Error('MONGODB_URI is missing. Set it to the MongoDB connection string in Render Environment.');
    if (!/^mongodb(?:\+srv)?:\/\//i.test(uri) || /<[^>]+>/.test(uri)) {
        throw new Error('MONGODB_URI is invalid. Copy the MongoDB Drivers URI, replace credential placeholders, and remove surrounding quotes.');
    }
    // Inspect hosts only, not credentials; never log the connection string.
    const authority = uri.split('://')[1].split(/[/?]/)[0];
    const hosts = authority.slice(authority.lastIndexOf('@') + 1).split(',');
    if (production && hosts.some(host => /^(?:localhost|127(?:\.\d{1,3}){3}|0\.0\.0\.0|\[::1\])(?::\d+)?$/i.test(host))) {
        throw new Error('MONGODB_URI points to a local database. Render requires a reachable remote MongoDB server such as Atlas.');
    }
    return uri;
}

// Walk the driver's nested topology errors without exposing hosts, credentials or raw error messages.
function describeMongoError(error) {
    const errors = [];
    const seen = new Set();
    function visit(current) {
        if (!current || typeof current !== 'object' || seen.has(current)) return;
        seen.add(current);
        errors.push(current);
        visit(current.cause);
        visit(current.reason);
        if (current.servers instanceof Map) {
            for (const server of current.servers.values()) visit(server.error);
        }
    }
    visit(error);
    const has = predicate => errors.some(predicate);
    if (has(err => err.code === 18 || err.code === 8000 && /auth/i.test(err.message || '') || /authentication failed|bad auth/i.test(err.message || ''))) {
        return { type: 'authentication', retryable: false, hint: 'Check the Atlas database username, password, and percent-encoding of reserved password characters.' };
    }
    if (has(err => err.name === 'MongoParseError' || err.name === 'MongoInvalidArgumentError')) {
        return { type: 'configuration', retryable: false, hint: 'Use the exact Atlas Drivers connection string and encode reserved characters in credentials.' };
    }
    if (has(err => /querySrv|queryTxt|getaddrinfo/i.test(err.syscall || '') || ['ENOTFOUND', 'EAI_AGAIN', 'ENODATA'].includes(err.code))) {
        return { type: 'DNS', retryable: true, hint: 'Check cluster availability and DNS resolution. If SRV/TXT lookup fails, use the Atlas-provided standard mongodb:// connection string (with its original TLS and replica set settings).' };
    }
    if (has(err => err.code === 13 || err.codeName === 'Unauthorized')) {
        return { type: 'authorization', retryable: false, hint: 'Check that the database user has the required permissions for the application database.' };
    }
    if (has(err => /CERT_|SELF_SIGNED_CERT|UNABLE_TO_VERIFY|ERR_TLS_CERT/i.test(String(err.code || '')))) {
        return { type: 'TLS certificate', retryable: false, hint: 'Check the trusted certificate configuration and use the Atlas-provided URI. Do not disable TLS verification.' };
    }
    if (has(err => /ServerSelection|MongoNetwork|MongoTimeout|MongoServerSelection/.test(err.name || '') || ['ECONNREFUSED', 'ETIMEDOUT', 'ECONNRESET', 'EHOSTUNREACH', 'ENETUNREACH'].includes(err.code))) {
        return { type: 'network/server selection', retryable: true, hint: 'Check that the Atlas cluster is running and every Render outbound IP range is in the Atlas project IP access list. Check the cluster host and outbound TCP connectivity.' };
    }
    return { type: 'database startup', retryable: false, hint: 'Check the MongoDB configuration, database-user permissions and cluster status.' };
}

async function connectDB({ env = process.env, delay = wait } = {}) {
    const production = env.NODE_ENV === 'production' || env.RENDER === 'true';
    const uri = validateMongoUri(env.MONGODB_URI, production);
    const attempts = production ? 3 : 1;
    const timeout = production ? 20000 : 10000;
    for (let attempt = 1; attempt <= attempts; attempt += 1) {
        try {
            const conn = await mongoose.connect(uri, { serverSelectionTimeoutMS: timeout, connectTimeoutMS: timeout });
            await conn.connection.db.command({ ping: 1 });
            console.log('MongoDB connected successfully (ping verified).');
            return conn;
        } catch (error) {
            const diagnostic = describeMongoError(error);
            console.error(`MongoDB connection failed (attempt ${attempt}/${attempts}, ${diagnostic.type}): ${diagnostic.hint}`);
            await mongoose.disconnect().catch(() => {});
            if (!diagnostic.retryable || attempt === attempts) {
                throw new Error(`MongoDB startup failed: ${diagnostic.type}. ${diagnostic.hint}`);
            }
            await delay(attempt * 2000);
        }
    }
}

// Register once so attempts do not accumulate listeners.
mongoose.connection.on('error', error => {
    const { type, hint } = describeMongoError(error);
    console.error(`MongoDB connection error (${type}): ${hint}`);
});
mongoose.connection.on('disconnected', () => console.warn('MongoDB disconnected.'));

module.exports = connectDB;
module.exports.validateMongoUri = validateMongoUri;
module.exports.describeMongoError = describeMongoError;
