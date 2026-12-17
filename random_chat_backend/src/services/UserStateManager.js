const UserState = {
    IDLE: 'IDLE',
    QUEUED: 'QUEUED', // Equivalent to 'WAITING' in user request
    MATCHING: 'MATCHING', // Transient state during match extraction
    MATCHED: 'MATCHED'    // Equivalent to 'CHATTING'
};

class UserStateManager {
    constructor() {
        this.users = new Map(); // userId -> { state, roomId, socketId }
    }

    // Initialize or Update User
    setUser(userId, data) {
        const current = this.users.get(userId) || {};
        this.users.set(userId, { ...current, ...data });
        console.log(`[UserStateManager] User ${userId} updated:`, this.users.get(userId));
    }

    getState(userId) {
        const user = this.users.get(userId);
        return user ? user.state : UserState.IDLE;
    }

    getUser(userId) {
        return this.users.get(userId);
    }

    // Strict Transition Enforcer
    transition(userId, newState) {
        const user = this.users.get(userId);
        const currentState = user ? user.state : UserState.IDLE;

        // Define Legal Transitions
        const allowed = {
            [UserState.IDLE]: [UserState.QUEUED],
            [UserState.QUEUED]: [UserState.MATCHING, UserState.IDLE], // IDLE if leaving queue
            [UserState.MATCHING]: [UserState.MATCHED, UserState.QUEUED], // QUEUED if match failed
            [UserState.MATCHED]: [UserState.QUEUED, UserState.IDLE] // QUEUED if skip, IDLE if exit
        };

        if (!allowed[currentState] || !allowed[currentState].includes(newState)) {
            console.warn(`[UserStateManager] Illegal transition for ${userId}: ${currentState} -> ${newState}`);
            return false;
        }

        this.users.set(userId, { ...user, state: newState });
        console.log(`[UserStateManager] Transition success: ${userId} (${currentState} -> ${newState})`);
        return true;
    }

    reset(userId) {
        // Reset to IDLE, keep socket info if needed, or fully remove?
        // Request implies "User must never exist in two states". 
        // If we remove, they are potentially "Offline" or effectively IDLE.
        // Let's keep the entry but set to IDLE if they are still connected.
        // A full delete is better for "Disconnect".
        // For "Exit Chat", we just set to IDLE.
        this.users.delete(userId);
        console.log(`[UserStateManager] User ${userId} removed/reset`);
    }

    setToIdle(userId) {
        const user = this.users.get(userId);
        if (user) {
            this.users.set(userId, { ...user, state: UserState.IDLE, roomId: null });
        }
    }

    canJoinQueue(userId) {
        const state = this.getState(userId);
        return state === UserState.IDLE;
    }
}

// Singleton instance
module.exports = {
    manager: new UserStateManager(),
    UserState
};
