const { manager, UserState } = require('../../src/services/UserStateManager');

describe('UserStateManager', () => {
    const userId = 'user-123';
    const socketId = 'socket-abc';

    beforeEach(() => {
        manager.reset(userId);
    });

    test('should initialize user state correctly', () => {
        manager.setUser(userId, { state: UserState.IDLE, socketId });
        expect(manager.getState(userId)).toBe(UserState.IDLE);

        const user = manager.getUser(userId);
        expect(user).toEqual({ state: UserState.IDLE, socketId });
    });

    test('should transition states correctly', () => {
        manager.setUser(userId, { state: UserState.IDLE });

        // IDLE -> QUEUED
        const success1 = manager.transition(userId, UserState.QUEUED);
        expect(success1).toBe(true);
        expect(manager.getState(userId)).toBe(UserState.QUEUED);

        // QUEUED -> MATCHING
        const success2 = manager.transition(userId, UserState.MATCHING);
        expect(success2).toBe(true);
        expect(manager.getState(userId)).toBe(UserState.MATCHING);

        // MATCHING -> MATCHED
        const success3 = manager.transition(userId, UserState.MATCHED);
        expect(success3).toBe(true);
        expect(manager.getState(userId)).toBe(UserState.MATCHED);
    });

    test('should block illegal transitions', () => {
        manager.setUser(userId, { state: UserState.IDLE });

        // IDLE -> MATCHED (Illegal)
        const success = manager.transition(userId, UserState.MATCHED);
        expect(success).toBe(false);
        expect(manager.getState(userId)).toBe(UserState.IDLE);
    });

    test('should reset user state', () => {
        manager.setUser(userId, { state: UserState.MATCHED, roomId: 'room-1' });
        manager.reset(userId);

        // After reset, checking state (implementation details dependent: delete vs reset)
        // Based on my implementation, it deletes the entry.
        // getState returns IDLE if not found.
        expect(manager.getState(userId)).toBe(UserState.IDLE);
        expect(manager.getUser(userId)).toBeUndefined();
    });
});
