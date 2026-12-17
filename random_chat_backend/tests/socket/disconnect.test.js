const TestClient = require('./TestClient');
const server = require('../../src/server');

describe('Socket Disconnect', () => {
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

    test('notifies the partner after the reconnect grace period', async () => {
        const alice = await connect('Alice');
        const bob = await connect('Bob');
        await alice.socket.emitWithAck('join_queue', { type: 'DUO' });
        await bob.socket.emitWithAck('join_queue', { type: 'DUO' });
        const { roomId } = await alice.waitFor('match_found');

        alice.disconnect();
        const left = await bob.waitFor('user_left', 19_000);
        expect(left).toMatchObject({ roomId, username: 'Alice' });
    }, 25_000);
});
