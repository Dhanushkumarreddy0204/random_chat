const roomRegistry = require('../../src/services/RoomRegistry');

describe('RoomRegistry', () => {
    const roomId = 'room-123';
    const participants = [
        { userId: 'u1', socketId: 's1' },
        { userId: 'u2', socketId: 's2' }
    ];

    beforeEach(() => {
        // Clear registry logic if needed, or rely on deleteRoom
        roomRegistry.deleteRoom(roomId);
    });

    test('should create room correctly', () => {
        roomRegistry.createRoom(roomId, participants, 'DUO');
        const room = roomRegistry.getRoom(roomId);
        expect(room).toBeDefined();
        expect(room.sockets).toHaveLength(2);
        expect(room.users).toContain('u1');
    });

    test('should add socket to room', () => {
        roomRegistry.createRoom(roomId, participants, 'DUO');
        roomRegistry.addSocket(roomId, 's3');
        const room = roomRegistry.getRoom(roomId);
        expect(room.sockets).toContain('s3');
        expect(room.sockets).toHaveLength(3);
    });

    test('should remove socket and return affected rooms', () => {
        roomRegistry.createRoom(roomId, participants, 'DUO');
        const affected = roomRegistry.removeSocket('s1');
        expect(affected).toContain(roomId);

        const room = roomRegistry.getRoom(roomId);
        expect(room.sockets).not.toContain('s1');
        expect(room.sockets).toHaveLength(1);
    });

    test('should delete room when empty', () => {
        roomRegistry.createRoom(roomId, participants, 'DUO');
        roomRegistry.removeSocket('s1');
        roomRegistry.removeSocket('s2');

        const room = roomRegistry.getRoom(roomId);
        expect(room).toBeUndefined();
    });
});
