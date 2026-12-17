const safetyQueue = require('../../src/services/SafetyQueue');

describe('SafetyQueue', () => {
    const user1 = { userId: 'u1', username: 'User1' };
    const user2 = { userId: 'u2', username: 'User2' };

    beforeEach(async () => {
        // Clear queues manually or use a reset method if available
        // SafetyQueue doesn't have a clearAll, so we remove known users
        await safetyQueue.remove(user1.userId);
        await safetyQueue.remove(user2.userId);
    });

    test('should enqueue users correctly', async () => {
        const success = await safetyQueue.enqueue('DUO', user1);
        expect(success).toBe(true);
        const len = await safetyQueue.getQueueLength('DUO');
        expect(len).toBe(1);
    });

    test('should prevent duplicate enqueue', async () => {
        await safetyQueue.enqueue('DUO', user1);
        const success = await safetyQueue.enqueue('DUO', user1);
        expect(success).toBe(false);
        const len = await safetyQueue.getQueueLength('DUO');
        expect(len).toBe(1);
    });

    test('should remove user from queue', async () => {
        await safetyQueue.enqueue('DUO', user1);
        const type = await safetyQueue.remove(user1.userId);
        expect(type).toBe('DUO');
        const len = await safetyQueue.getQueueLength('DUO');
        expect(len).toBe(0);
    });

    test('should extract match when enough users', async () => {
        await safetyQueue.enqueue('DUO', user1);
        await safetyQueue.enqueue('DUO', user2);

        const descriptors = await safetyQueue.tryExtractMatch('DUO', 2);
        expect(descriptors).toHaveLength(2);
        expect(descriptors[0].userId).toBe('u1');
        expect(descriptors[1].userId).toBe('u2');

        const len = await safetyQueue.getQueueLength('DUO');
        expect(len).toBe(0);
    });

    test('should return null if not enough users', async () => {
        await safetyQueue.enqueue('DUO', user1);
        const descriptors = await safetyQueue.tryExtractMatch('DUO', 2);
        expect(descriptors).toBeNull();
    });
});
