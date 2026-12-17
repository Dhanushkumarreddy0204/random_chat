const request = require('supertest');
const server = require('../../src/server');
const Chat = require('../../src/models/Chat');
const TestClient = require('../socket/TestClient');

test('each participant can remove their saved copy without exposing email addresses', async () => {
    const alice = await TestClient.signup(server, 'Alice');
    const bob = await TestClient.signup(server, 'Bob');
    const room = await Chat.create({
        participants: [alice.user.id, bob.user.id],
        status: 'SAVED',
        messages: [{ sender: bob.user.id, senderName: 'Bob', text: 'Hello' }]
    });
    const history = user => request(server).get('/api/chats').auth(user.token, { type: 'bearer' }).expect(200);

    const saved = await history(alice);
    expect(saved.body.chats[0].messages[0].text).toBe('Hello');
    expect(saved.body.chats[0].participants[0]).not.toHaveProperty('email');

    await request(server).post('/api/chats/delete').auth(alice.token, { type: 'bearer' })
        .send({ chatIds: [room.id] }).expect(200);
    expect((await history(alice)).body.chats).toHaveLength(0);
    expect((await history(bob)).body.chats).toHaveLength(1);
});
