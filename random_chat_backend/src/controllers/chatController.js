const { isValidObjectId } = require('mongoose');
const Chat = require('../models/Chat');
const { Report } = require('../models/Safety');

const savedFilter = user => ({
    participants: user,
    status: 'SAVED',
    $or: [{ savedBy: user }, { savedBy: { $exists: false } }]
});

exports.getSavedChats = async (req, res, next) => {
    try {
        const chats = await Chat.find(savedFilter(req.user._id))
            .populate('participants', '_id username')
            .sort({ createdAt: -1 })
            .select('participants type createdAt endedAt messages.sender messages.senderName messages.text messages.timestamp');
        res.json({ success: true, chats });
    } catch (error) {
        next(error);
    }
};

exports.deleteChats = async (req, res, next) => {
    const { chatIds } = req.body;
    if (!Array.isArray(chatIds) || !chatIds.length || chatIds.length > 100 || !chatIds.every(isValidObjectId)) {
        return res.status(400).json({ success: false, message: 'Select up to 100 saved chats.' });
    }
    try {
        const result = await Chat.updateMany(
            { _id: { $in: chatIds }, ...savedFilter(req.user._id) },
            Chat.savePreference(req.user._id, false, new Date())
        );
        res.json({ success: true, deletedCount: result.modifiedCount });
    } catch (error) {
        next(error);
    }
};

function canReview(req) {
    return String(req.user._id) === process.env.CHAT_MODERATOR_ID;
}

const moderationScope = { $or: [{ event: null }, { event: process.env.CHAT_EVENT_ID || null }] };

exports.getReports = async (req, res, next) => {
    if (!canReview(req)) return res.sendStatus(403);
    try {
        const reports = await Report.find({ ...moderationScope, resolvedAt: null })
            .select('target reason event createdAt').populate('target', 'username')
            .sort({ createdAt: -1 }).limit(100);
        res.json({ success: true, reports });
    } catch (error) {
        next(error);
    }
};

exports.resolveReport = async (req, res, next) => {
    if (!canReview(req)) return res.sendStatus(403);
    if (!isValidObjectId(req.params.id)) return res.sendStatus(404);
    try {
        const result = await Report.updateOne(
            { _id: req.params.id, ...moderationScope },
            { $set: { resolvedAt: new Date() } }
        );
        return result.matchedCount ? res.json({ success: true }) : res.sendStatus(404);
    } catch (error) {
        next(error);
    }
};
