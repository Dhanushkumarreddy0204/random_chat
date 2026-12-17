const { io } = require("socket.io-client");

const SOCKET_URL = "http://localhost:5000";

const createClient = (username) => {
    return new Promise((resolve) => {
        const socket = io(SOCKET_URL, {
            reconnection: false,
        });

        socket.on("connect", () => {
            console.log(`[${username}] Connected with ID: ${socket.id}`);
            resolve(socket);
        });

        socket.on("match_found", (data) => {
            console.log(`[${username}] Match found! Room ID: ${data.roomId}`);
            console.log(`[${username}] Participants:`, data.participants);
            socket.disconnect();
        });
    });
};

(async () => {
    console.log("Starting matching test...");

    const client1 = await createClient("User1");
    const client2 = await createClient("User2");

    console.log("joining queue...");

    // Simulate joining queue
    client1.emit("join_queue", { userId: "u1", username: "User1", type: "DUO" });
    client2.emit("join_queue", { userId: "u2", username: "User2", type: "DUO" });

    // Wait for match
    setTimeout(() => {
        console.log("Test finished (timeout 5s). Check logs above for 'Match found'.");
        if (client1.connected) client1.disconnect();
        if (client2.connected) client2.disconnect();
        process.exit(0);
    }, 5000);
})();
