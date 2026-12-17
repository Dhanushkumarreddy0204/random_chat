// Explicit development mode only. Never switch an Atlas deployment to a local database on failure.
require('dotenv').config();
const { mkdirSync } = require('node:fs');
const path = require('node:path');
const { MongoMemoryServer } = require('mongodb-memory-server');

async function startLocal() {
    if (process.env.NODE_ENV === 'production') throw new Error('Local database mode is for development only.');
    const dbPath = path.resolve(__dirname, '../.local-mongo');
    mkdirSync(dbPath, { recursive: true });
    const mongo = await MongoMemoryServer.create({
        instance: { ip: '127.0.0.1', dbPath, storageEngine: 'wiredTiger' }
    });
    process.env.MONGODB_URI = mongo.getUri('random_chat_local') + '?journal=true';
    console.log('Using local development data in', dbPath);
    await require('./server').start({
        host: 'localhost',
        flushDatabase: () => require('mongoose').connection.db.admin().command({ fsync: 1 }),
        stopDatabase: () => mongo.stop({ doCleanup: false })
    });
}

startLocal().catch(error => {
    console.error('Local MongoDB startup failed:', error.message);
    process.exit(1);
});
