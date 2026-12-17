class RoomRegistry {
    constructor() {
        this.rooms = {}; // roomId -> { users: [], sockets: [], mode: '' }
    }

    createRoom(roomId, participants, mode) {
        this.rooms[roomId] = {
            users: participants.map(p => p.userId),
            sockets: participants.map(p => p.socketId), // Assuming we have socketIds
            mode: mode,
            createdAt: Date.now()
        };
        console.log(`[RoomRegistry] Created room ${roomId} (${mode})`);
    }

    getRoom(roomId) {
        return this.rooms[roomId];
    }

    // Add a socket to a room (if re-joining or late join)
    addSocket(roomId, socketId) {
        if (this.rooms[roomId] && !this.rooms[roomId].sockets.includes(socketId)) {
            this.rooms[roomId].sockets.push(socketId);
        }
    }

    removeSocket(socketId) {
        let removedFrom = [];
        for (const roomId in this.rooms) {
            const room = this.rooms[roomId];
            const idx = room.sockets.indexOf(socketId);
            if (idx !== -1) {
                room.sockets.splice(idx, 1);
                removedFrom.push(roomId);

                // If room empty? Depends on logic. usually we keep it for reconnect? 
                // Requirement: "Rooms are destroyed cleanly... if ... sockets.length === 0"
                if (room.sockets.length === 0) {
                    delete this.rooms[roomId];
                    console.log(`[RoomRegistry] Deleted empty room ${roomId}`);
                }
            }
        }
        return removedFrom;
    }

    deleteRoom(roomId) {
        if (this.rooms[roomId]) {
            delete this.rooms[roomId];
            console.log(`[RoomRegistry] Deleted room ${roomId}`);
        }
    }
}

module.exports = new RoomRegistry();
