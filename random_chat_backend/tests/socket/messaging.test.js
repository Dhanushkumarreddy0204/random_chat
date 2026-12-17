const TestClient = require('./TestClient');
const server = require('../../src/server');
const Chat = require('../../src/models/Chat');

describe('Socket Messaging', () => {
    const clients = [];
    beforeAll(done => { server.listen(0, done); });
    afterAll(done => { server.close(done); });
    afterEach(() => clients.splice(0).forEach(client => client.disconnect()));

    async function connect(username) {
        const { token } = await TestClient.signup(server, username);
        const client = new TestClient(server.address().port);
        clients.push(client);
        await client.connect(token);
        return client;
    }

    test('requires verified identity and checks membership before persisting messages', async () => {
        const alice = await connect('Alice');
        const bob = await connect('Bob');
        const outsider = await connect('Visitor');
        const unauthorized = new TestClient(server.address().port);
        clients.push(unauthorized);
        await expect(unauthorized.connect({ userId: '123', username: 'Impostor' })).rejects.toThrow();

        await alice.socket.emitWithAck('join_queue', { type: 'DUO' });
        await bob.socket.emitWithAck('join_queue', { type: 'DUO' });
        const { roomId } = await alice.waitFor('match_found');

        const message = { roomId, message: 'Hello!', clientId: 'same-message', senderName: 'Impostor' };
        expect(await outsider.socket.emitWithAck('send_message', message)).toMatchObject({ success: false });
        expect(await outsider.socket.emitWithAck('save_chat', { roomId })).toMatchObject({ success: false });
        const first = await alice.socket.emitWithAck('send_message', message);
        const retry = await alice.socket.emitWithAck('send_message', message);
        expect(first.message.senderName).toBe('Alice');
        expect(retry.message.id).toBe(first.message.id);
        expect(await bob.waitFor('receive-message')).toMatchObject({ senderName: 'Alice', text: 'Hello!' });
        expect((await Chat.findById(roomId)).messages).toHaveLength(1);
    });
});
