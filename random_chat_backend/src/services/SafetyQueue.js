const { Mutex } = require('async-mutex');

class SafetyQueue {
    constructor() {
        this.queues = {
            DUO: [],
            TRIO: [],
            GROUP: []
        };
        // Individual locks for each queue type to allow parallel matching for different types
        this.locks = {
            DUO: new Mutex(),
            TRIO: new Mutex(),
            GROUP: new Mutex()
        };
    }

    async enqueue(type, user) {
        if (!this.queues[type]) throw new Error(`Invalid queue type: ${type}`);

        const release = await this.locks[type].acquire();
        try {
            // Double check duplicate inside lock
            const exists = this.queues[type].find(u => u.userId === user.userId);
            if (exists) {
                console.warn(`[SafetyQueue] User ${user.userId} already in ${type} queue (caught in lock).`);
                return false;
            }

            this.queues[type].push(user);
            console.log(`[SafetyQueue] Enqueued ${user.userId} to ${type}. Size: ${this.queues[type].length}`);
            return true;
        } finally {
            release();
        }
    }

    async getQueueLength(type, accepts = () => true) {
        if (!this.queues[type]) return 0;
        // Read could be locked or atomic enough in JS event loop, but for safety with multiple async ops:
        const release = await this.locks[type].acquire();
        try {
            return this.queues[type].filter(accepts).length;
        } finally {
            release();
        }
    }

    // This method is critical: It must lock, check size, extract users, and return them.
    // It does NOT run the match logic (DB calls), just extracts the candidates safely.
    async tryExtractMatch(type, requiredCount, choose = candidates => candidates.slice(0, requiredCount)) {
        if (!this.queues[type]) return null;

        const release = await this.locks[type].acquire();
        try {
            if (this.queues[type].length >= requiredCount) {
                const participants = await choose(this.queues[type]);
                if (participants.length !== requiredCount) return null;
                const selected = new Set(participants);
                this.queues[type] = this.queues[type].filter(user => !selected.has(user));
                console.log(`[SafetyQueue] Extracted ${participants.length} users for match in ${type}`);
                return participants;
            }
            return null;
        } finally {
            release();
        }
    }

    // Rollback if DB creation fails
    async returnToFront(type, participants) {
        if (!this.queues[type]) return;

        const release = await this.locks[type].acquire();
        try {
            // Unshift to put them back at the front (priority)
            // Reverse to maintain order: [A, B] -> unshift B -> [B, ...], unshift A -> [A, B, ...]
            for (let i = participants.length - 1; i >= 0; i--) {
                this.queues[type].unshift(participants[i]);
            }
            console.log(`[SafetyQueue] Returned ${participants.length} users to front of ${type} queue.`);
        } finally {
            release();
        }
    }

    async remove(userId) {
        // Brute force remove from all queues
        for (const type of Object.keys(this.queues)) {
            const release = await this.locks[type].acquire();
            try {
                const index = this.queues[type].findIndex(u => u.userId === userId);
                if (index !== -1) {
                    this.queues[type].splice(index, 1);
                    console.log(`[SafetyQueue] Removed ${userId} from ${type} queue.`);
                    return type; // Return which queue they were in
                }
            } finally {
                release();
            }
        }
        return null;
    }
}

module.exports = new SafetyQueue();
