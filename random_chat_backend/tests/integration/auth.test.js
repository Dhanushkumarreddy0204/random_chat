const request = require('supertest');
const server = require('../../src/server'); // Imports the exported server
const User = require('../../src/models/User');

describe('Auth API', () => {
    beforeEach(async () => {
        await User.deleteMany({});
    });

    // Note: server setup/teardown is handled by supertest usually, 
    // but our global setup.js connects mongoose. 
    // We just need to make sure we don't double connect or leave handles open.

    const testUser = {
        username: 'testuser',
        email: 'testuser@example.com',
        password: 'password123'
    };

    test('POST /api/auth/signup - should register new user', async () => {
        const res = await request(server)
            .post('/api/auth/signup')
            .send(testUser);

        expect(res.statusCode).toBe(201);
        expect(res.body.data).toHaveProperty('token');
        expect(res.body.data.user).toHaveProperty('username', testUser.username);
    });

    test('POST /api/auth/login - should login existing user', async () => {
        // Create user first
        await request(server).post('/api/auth/signup').send(testUser);

        const res = await request(server)
            .post('/api/auth/login')
            .send({ email: testUser.email, password: testUser.password });

        expect(res.statusCode).toBe(200);
        expect(res.body.data).toHaveProperty('token');
    });

    test('POST /api/auth/login - should fail with wrong password', async () => {
        await request(server).post('/api/auth/signup').send(testUser);

        const res = await request(server)
            .post('/api/auth/login')
            .send({ email: testUser.email, password: 'wrongpassword' });

        expect(res.statusCode).toBe(401);
    });
});
