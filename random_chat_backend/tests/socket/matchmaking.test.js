const TestClient = require('./TestClient');
const server = require('../../src/server');

describe('Socket Matchmaking', () => {
    let clients;
    beforeAll(done => { server.listen(0, done); });
    afterAll(done => { server.close(done); });
    beforeEach(() => { clients = []; });
    afterEach(() => {
        clients.forEach(client => client.disconnect());
        delete process.env.CHAT_EVENT_ID;
        delete process.env.CHAT_EVENT_NAME;
        delete process.env.CHAT_EVENT_CODE;
    });

    async function connect(username) {
        const { token, user } = await TestClient.signup(server, username);
        const client = new TestClient(server.address().port);
        clients.push(client);
        await client.connect(token);
        return { client, user };
    }

    test('skip returns to idle and excludes the previous partner on rejoin', async () => {
        const { client: a } = await connect('First');
        const { client: b } = await connect('Second');
        const { client: c } = await connect('Third');
        const join = client => client.socket.emitWithAck('join_queue', { type: 'DUO' });
        await join(a);
        await join(b);
        const { roomId } = await a.waitFor('match_found');
        expect(await a.socket.emitWithAck('skip_chat', { roomId })).toMatchObject({ success: true });
        await join(b);
        expect(await a.socket.emitWithAck('request_sync')).toMatchObject({ state: 'IDLE' });
        await join(a);
        expect(await a.socket.emitWithAck('request_sync')).toMatchObject({ state: 'QUEUED' });
        await join(c);
        expect((await c.waitFor('match_found')).participants.map(p => p.username)).toEqual(['Second', 'Third']);
    });

    test('matches event users separately and prevents rematches with a blocked person', async () => {
        process.env.CHAT_EVENT_ID = 'test-event';
        process.env.CHAT_EVENT_NAME = 'Test event';
        process.env.CHAT_EVENT_CODE = 'test-code';
        const { client: alice } = await connect('Alice');
        const { client: bob, user: bobUser } = await connect('Bob');
        const { client: publicUser } = await connect('Public');
        const eventQueue = { type: 'DUO', code: 'test-code' };

        await publicUser.socket.emitWithAck('join_queue', { type: 'DUO' });
        await alice.socket.emitWithAck('join_queue', eventQueue);
        const state = await alice.socket.emitWithAck('request_sync');
        expect(state).toMatchObject({ state: 'QUEUED', count: 1 });
        await bob.socket.emitWithAck('join_queue', eventQueue);
        const { roomId, participants, event } = await alice.waitFor('match_found');
        expect(event.id).toBe('test-event');
        expect(participants.map(member => member.username)).toEqual(['Alice', 'Bob']);
        expect(await alice.socket.emitWithAck('block_user', { roomId, target: bobUser.id })).toMatchObject({ success: true });

        await publicUser.socket.emitWithAck('leave_queue');
        await alice.socket.emitWithAck('join_queue', { type: 'DUO' });
        await bob.socket.emitWithAck('join_queue', { type: 'DUO' });
        expect(await alice.socket.emitWithAck('request_sync')).toMatchObject({ state: 'QUEUED' });
    });
});
