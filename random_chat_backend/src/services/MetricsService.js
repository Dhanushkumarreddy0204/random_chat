const client = require('prom-client');

// Create a Registry
const register = new client.Registry();

// Add default metrics (CPU, Memory, Event Loop, GC)
client.collectDefaultMetrics({ register });

class MetricsService {
    constructor() {
        this.register = register;

        // --- Metric Definitions ---

        this.activeUsers = new client.Gauge({
            name: 'chat_active_users',
            help: 'Number of currently connected socket clients'
        });
        register.registerMetric(this.activeUsers);

        this.queueDepth = new client.Gauge({
            name: 'chat_queue_depth',
            help: 'Number of users waiting in matchmaking queue',
            labelNames: ['type'] // DUO, TRIO, etc.
        });
        register.registerMetric(this.queueDepth);

        this.activeRooms = new client.Gauge({
            name: 'chat_active_rooms',
            help: 'Number of currently active chat rooms'
        });
        register.registerMetric(this.activeRooms);

        this.matchesTotal = new client.Counter({
            name: 'chat_matches_total',
            help: 'Total number of successful matches created'
        });
        register.registerMetric(this.matchesTotal);

        this.failedMatchesTotal = new client.Counter({
            name: 'chat_matches_failed_total',
            help: 'Total number of failed match attempts'
        });
        register.registerMetric(this.failedMatchesTotal);

        this.messagesTotal = new client.Counter({
            name: 'chat_messages_total',
            help: 'Total number of chat messages exchanged'
        });
        register.registerMetric(this.messagesTotal);

        this.queueOutcomes = new client.Counter({
            name: 'chat_queue_outcomes_total',
            help: 'Terminal queue outcomes by room type and result',
            labelNames: ['type', 'scope', 'result'],
            registers: [register]
        });

        this.queueWait = new client.Histogram({
            name: 'chat_queue_wait_seconds',
            help: 'Time spent waiting for a match',
            labelNames: ['type', 'scope'],
            buckets: [1, 5, 10, 20, 30, 45, 60],
            registers: [register]
        });

        this.twoWayRooms = new client.Counter({
            name: 'chat_two_way_rooms_total',
            help: 'Rooms where at least two participants sent a message',
            labelNames: ['type', 'scope'],
            registers: [register]
        });

        this.httpRequestDuration = new client.Histogram({
            name: 'http_request_duration_seconds',
            help: 'Duration of HTTP requests in seconds',
            labelNames: ['method', 'route', 'status_code'],
            buckets: [0.1, 0.5, 1, 2, 5] // Buckets for p95, p99 calculation
        });
        register.registerMetric(this.httpRequestDuration);
    }

    // --- Update Methods ---

    updateActiveUsers(count) {
        this.activeUsers.set(count);
    }

    updateQueueLength(type, count) {
        this.queueDepth.set({ type }, count);
    }

    incrementMatch() {
        this.matchesTotal.inc();
        this.activeRooms.inc();
    }

    incrementFailedMatch() {
        this.failedMatchesTotal.inc();
    }

    decrementActiveChat() {
        this.activeRooms.dec();
    }

    incrementMessages() {
        this.messagesTotal.inc();
    }

    recordQueueOutcome(entry, result) {
        const labels = { type: entry.type, scope: entry.event ? 'event' : 'public' };
        this.queueOutcomes.inc({ ...labels, result });
        if (result === 'matched') this.queueWait.observe(labels, (Date.now() - entry.timestamp) / 1000);
    }

    recordTwoWayRoom(room) {
        this.twoWayRooms.inc({ type: room.mode, scope: room.event ? 'event' : 'public' });
    }

    // Helper for Middleware
    observeRequestDuration(method, route, statusCode, durationInSeconds) {
        this.httpRequestDuration.observe({ method, route, status_code: statusCode }, durationInSeconds);
    }

    // --- Export Methods ---

    async getMetricsContentType() {
        return this.register.contentType;
    }

    async getMetrics() {
        return await this.register.metrics();
    }
}

const metricsService = new MetricsService();
module.exports = metricsService;
