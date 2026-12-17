const mongoose = require('mongoose');

const ChatSchema = new mongoose.Schema({
    participants: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }],
    type: {
        type: String,
        enum: ['DUO', 'TRIO', 'GROUP'],
        default: 'DUO'
    },
    status: {
        type: String,
        enum: ['ACTIVE', 'SAVED', 'DISCARDED', 'SKIPPED', 'ABANDONED'],
        default: 'ACTIVE'
    },
    endedAt: Date,
    expiresAt: Date,
    event: String,
    savedBy: { type: [mongoose.Schema.Types.ObjectId], default: undefined },
    messages: [{
        clientId: String,
        sender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        senderName: {
            type: String,
            required: true
        },
        text: {
            type: String,
            required: true
        },
        timestamp: {
            type: Date,
            default: Date.now
        }
    }],
    createdAt: {
        type: Date,
        default: Date.now
    }
});

ChatSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

ChatSchema.statics.savePreference = function (userId, save, expiresAt) {
    const identity = new mongoose.Types.ObjectId(userId);
    const previous = { $ifNull: ['$savedBy', { $cond: [{ $eq: ['$status', 'SAVED'] }, '$participants', []] }] };
    const hasSaves = { $gt: [{ $size: '$savedBy' }, 0] };
    return [
        { $set: { savedBy: { [save ? '$setUnion' : '$setDifference']: [previous, [identity]] } } },
        { $set: {
            status: { $cond: [hasSaves, 'SAVED', 'DISCARDED'] },
            expiresAt: { $cond: [hasSaves, '$$REMOVE', { $ifNull: ['$expiresAt', expiresAt] }] }
        } }
    ];
};

module.exports = mongoose.model('Chat', ChatSchema);
