const TestClient = require('./TestClient');
const server = require('../../src/server');

describe('Socket Reconnection', () => {
    const clients = [];
    beforeAll(done => { server.listen(0, done); });
    afterAll(done => { server.close(done); });
    afterEach(() => clients.splice(0).forEach(client => client.disconnect()));

    async function connect(token) {
        const client = new TestClient(server.address().port);
        clients.push(client);
        await client.connect(token);
        return client;
    }

    test('restores the same room and messages after a brief disconnect', async () => {
        const { token } = await TestClient.signup(server, 'ReconnectUser');
        const alice = await connect(token);
        const partner = await TestClient.signup(server, 'Partner');
        const bob = await connect(partner.token);

        await alice.socket.emitWithAck('join_queue', { type: 'DUO' });
        await bob.socket.emitWithAck('join_queue', { type: 'DUO' });
        const { roomId } = await alice.waitFor('match_found');
        await alice.socket.emitWithAck('send_message', { roomId, message: 'Before reconnect' });
        alice.disconnect();

        const restored = await connect(token);
        const state = await restored.socket.emitWithAck('request_sync');
        expect(state).toMatchObject({ state: 'MATCHED', roomId, restored: true });
        expect(state.messages).toHaveLength(1);
        expect(state.messages[0].text).toBe('Before reconnect');
    });
});
