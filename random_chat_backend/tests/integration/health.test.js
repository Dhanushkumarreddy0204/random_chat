const mongoose = require('mongoose');
const request = require('supertest');
const server = require('../../src/server');

describe('Database health checks', () => {
    afterEach(() => jest.restoreAllMocks());

    test('reports a connected database without rate limit headers', async () => {
        const health = await request(server).get('/api/health');
        expect(health.status).toBe(200);
        expect(health.body).toMatchObject({ success: true, database: 'connected' });
        expect(health.headers['ratelimit-limit']).toBeUndefined();
        expect((await request(server).get('/ready')).status).toBe(200);
    });

    test('returns 503 while database is disconnected', async () => {
        // The global Jest fixture is a temporary local MongoDB instance.
        const { host, port, name } = mongoose.connection;
        await mongoose.disconnect();
        try {
            const health = await request(server).get('/api/health');
            expect(health.status).toBe(503);
            expect(health.body).toMatchObject({ success: false, database: 'unavailable' });
            expect((await request(server).get('/ready')).status).toBe(503);
            expect((await request(server).get('/api/profile')).status).toBe(503);
        } finally {
            // Reconnect so the shared test cleanup can run normally.
            await mongoose.connect(`mongodb://${host}:${port}/${name}`);
        }
    });
});
