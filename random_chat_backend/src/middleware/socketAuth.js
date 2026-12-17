const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

module.exports = (socket, next) => {
    try {
        const token = socket.handshake.auth?.token;
        const { userId, username, exp } = jwt.verify(token, process.env.JWT_SECRET, {
            algorithms: ['HS256']
        });
        if (!mongoose.isValidObjectId(userId) || typeof username !== 'string' || !exp) {
            throw new Error('Invalid identity');
        }
        socket.user = { userId, username, expiresAt: exp * 1000 };
        next();
    } catch {
        next(new Error('Sign in again to connect to chat.'));
    }
};
