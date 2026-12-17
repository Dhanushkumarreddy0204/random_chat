const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

const User = require('../models/User');

module.exports = async (socket, next) => {
    try {
        const token = socket.handshake.auth?.token;
        const { userId, username, exp, version = 0 } = jwt.verify(token, process.env.JWT_SECRET, {
            algorithms: ['HS256']
        });
        if (!mongoose.isValidObjectId(userId) || typeof username !== 'string' || !exp) {
            throw new Error('Invalid identity');
        }
        const account = await User.findById(userId).select('sessionVersion');
        if (!account || account.sessionVersion !== version) throw new Error('Session revoked');
        socket.user = { userId, username, expiresAt: exp * 1000 };
        next();
    } catch {
        next(new Error('Sign in again to connect to chat.'));
    }
};
