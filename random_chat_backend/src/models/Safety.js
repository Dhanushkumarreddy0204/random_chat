const mongoose = require('mongoose');
const { Schema } = mongoose;
const account = { type: Schema.Types.ObjectId, ref: 'User', required: true };

const blockSchema = new Schema({ owner: account, target: account }, { timestamps: true });
blockSchema.index({ owner: 1, target: 1 }, { unique: true });
blockSchema.index({ target: 1 });

const reportSchema = new Schema({
    reporter: account,
    target: account,
    room: { type: Schema.Types.ObjectId, ref: 'Chat', required: true },
    event: String,
    reason: { type: String, enum: ['Harassment', 'Spam', 'Other'], required: true },
    resolvedAt: Date
}, { timestamps: true });
reportSchema.index({ reporter: 1, room: 1, target: 1 }, { unique: true });
reportSchema.index({ event: 1, resolvedAt: 1, createdAt: -1 });
reportSchema.index({ createdAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

module.exports = {
    Block: mongoose.model('Block', blockSchema),
    Report: mongoose.model('Report', reportSchema)
};
