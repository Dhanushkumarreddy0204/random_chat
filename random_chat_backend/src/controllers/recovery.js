const { randomBytes, createHash } = require('node:crypto');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

const digest = code => createHash('sha256').update(code).digest('hex');

exports.issue = async (req, res, next) => {
    try {
        const user = await User.findById(req.user._id);
        const password = req.body?.password;
        if (!user || typeof password !== 'string' || !await user.comparePassword(password)) {
            return res.status(401).json({ message: 'Check your current password.' });
        }
        const code = randomBytes(20).toString('hex');
        const result = await User.updateOne(
            { _id: user._id, passwordHash: user.passwordHash },
            { $set: { recoveryHash: digest(code) } }
        );
        if (!result.matchedCount) return res.sendStatus(409);
        res.set('Cache-Control', 'no-store').json({ code });
    } catch (error) {
        next(error);
    }
};

exports.reset = async (req, res, next) => {
    try {
        const { email, code, password } = req.body || {};
        if (typeof email !== 'string' || typeof code !== 'string' || !/^[a-f0-9]{40}$/.test(code)
            || typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72) {
            return res.status(400).json({ message: 'Check your email, recovery code and new password (8 characters minimum, 72 bytes maximum).' });
        }
        // Consume the single-use secret and revoke existing tokens in one write.
        const account = await User.findOneAndUpdate(
            { email: email.trim().toLowerCase(), recoveryHash: digest(code) },
            { $set: { passwordHash: await bcrypt.hash(password, 10) },
                $unset: { recoveryHash: 1 }, $inc: { sessionVersion: 1 } }
        );
        if (!account) return res.status(400).json({ message: 'Invalid email or recovery code.' });
        for (const socket of req.app.get('io').sockets.sockets.values()) {
            if (socket.user.userId === account.id) socket.disconnect(true);
        }
        res.json({ success: true });
    } catch (error) {
        next(error);
    }
};
