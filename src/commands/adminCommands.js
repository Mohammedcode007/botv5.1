// commands/adminCommands.js
const { loadOtherBots, saveOtherBots, sendRoomMessage } = require('../utils/fileUtils');

/**
 * Handles admin commands (add/remove admin)
 * @param {WebSocket} ws - The current bot’s WebSocket connection to the room
 * @param {object} data - The incoming message from the server
 */
function handleAdminCommands(ws, data) {
    if (!data || data.handler !== 'room_event') return;

    const roomName = data.room || data.name;
    const fromUser = data.from;
    const bodyOriginal = (data.body || '').trim();
    const body = bodyOriginal.toLowerCase(); // Convert to lowercase for command checking only

    // Load bot data
    const otherBots = loadOtherBots() || [];

    // Verify that the connected bot actually exists and is registered
    const matchedBot = otherBots.find(
        b => b.username === ws.roomInfo?.username && b.roomName === roomName
    );
    if (!matchedBot) return;

    // Master-only commands
    const isMaster = fromUser === matchedBot.master;
    if (!isMaster) return;

    // Admin management commands
    if (body.startsWith('mas@')) {
        const target = body.split('@')[1]?.trim();
        if (!target) return sendRoomMessage(ws, `⚠️ Usage: mas@username`);

        if (!matchedBot.admins) matchedBot.admins = [];
        if (matchedBot.admins.includes(target)) {
            sendRoomMessage(ws, `⚠️ ${target} is already in the admin list.`);
            return;
        }

        matchedBot.admins.push(target);
        saveOtherBots(otherBots);
        sendRoomMessage(ws, `✅ ${target} has been added to the admin list in ${roomName}.`);
    }

    else if (body.startsWith('delmass@') || body.startsWith('remass@')) {
        const target = body.split('@')[1]?.trim();
        if (!target) return sendRoomMessage(ws, `⚠️ Usage: delmass@username`);

        if (!matchedBot.admins || !matchedBot.admins.includes(target)) {
            sendRoomMessage(ws, `⚠️ ${target} is not in the admin list.`);
            return;
        }

        matchedBot.admins = matchedBot.admins.filter(a => a !== target);
        saveOtherBots(otherBots);
        sendRoomMessage(ws, `🗑️ ${target} has been removed from the admin list in ${roomName}.`);
    }
}

module.exports = { handleAdminCommands };
