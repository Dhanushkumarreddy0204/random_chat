const { createHash, timingSafeEqual } = require('crypto');

const digest = (value) => createHash('sha256').update(value).digest();

function getEvent(code) {
    const { CHAT_EVENT_CODE, CHAT_EVENT_NAME, CHAT_EVENT_PROMPT, CHAT_EVENT_ID } = process.env;
    if (typeof code !== 'string' || code.length > 128 || !CHAT_EVENT_CODE || !CHAT_EVENT_ID || !CHAT_EVENT_NAME) {
        return null;
    }
    if (!timingSafeEqual(digest(code.trim()), digest(CHAT_EVENT_CODE))) return null;
    return {
        id: CHAT_EVENT_ID,
        name: CHAT_EVENT_NAME,
        prompt: CHAT_EVENT_PROMPT || 'What brought you here, and what would you like to build or learn?'
    };
}

module.exports = { getEvent };
