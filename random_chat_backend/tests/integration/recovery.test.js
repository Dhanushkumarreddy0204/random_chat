const request = require('supertest');
const server = require('../../src/server');
const TestClient = require('../socket/TestClient');

test('recovery requires the password, consumes the code and revokes old sessions', async () => {
    const { token, user } = await TestClient.signup(server, 'Recover');
    const auth = 'Bearer ' + token;
    const issue = password => request(server).post('/api/auth/recovery-code')
        .set('Authorization', auth).send({ password });
    await issue('wrong').expect(401);
    const { body: { code } } = await issue('test-password').expect(200);
    const password = 'next-password';
    const reset = () => request(server).post('/api/auth/reset-password').send({ email: user.email, code, password });
    await reset().expect(200);
    await reset().expect(400);
    await request(server).get('/api/profile').set('Authorization', auth).expect(401);
    await request(server).post('/api/auth/login').send({ email: user.email, password }).expect(200);
});
