const io = require('socket.io-client');
const request = require('supertest');

class TestClient {
    constructor(port) {
        this.port = port;
        this.socket = null;
        this.events = [];
    }

    async connect(token) {
        return new Promise((resolve, reject) => {
            this.socket = io(`http://localhost:${this.port}`, {
                auth: typeof token === 'string' ? { token } : token,
                transports: ['websocket'],
                forceNew: true,
                reconnection: false
            });

            this.socket.on('connect', () => {
                resolve();
            });

            this.socket.on('connect_error', (err) => {
                reject(err);
            });

            // Catch-all listener to debug
            this.socket.onAny((event, ...args) => {
                this.events.push({ event, args });
            });
        });
    }

    disconnect() {
        if (this.socket) {
            this.socket.disconnect();
        }
    }

    emit(event, data) {
        this.socket.emit(event, data);
    }

    // Wait for a specific event
    async waitFor(event, timeout = 2000) {
        const index = this.events.findIndex(item => item.event === event);
        if (index !== -1) return this.events.splice(index, 1)[0].args[0];
        return new Promise((resolve, reject) => {
            const receive = (data) => {
                clearTimeout(timer);
                const index = this.events.findIndex(item => item.event === event);
                if (index !== -1) this.events.splice(index, 1);
                resolve(data);
            };
            const timer = setTimeout(() => {
                this.socket.off(event, receive);
                reject(new Error(`Timeout waiting for event: ${event}`));
            }, timeout);
            this.socket.once(event, receive);
        });
    }

    static async signup(server, username) {
        const response = await request(server).post('/api/auth/signup').send({
            username, password: 'test-password', email: `${username.toLowerCase()}@example.com`
        }).expect(201);
        return response.body.data;
    }
}

module.exports = TestClient;
