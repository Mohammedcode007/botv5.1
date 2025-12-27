
// commands/masterMsgCommand.js
const { sendRoomMessage } = require('../utils/fileUtils');
const { getAllRoomSockets } = require('../bot/socketStore');
const fs = require('fs');
const path = require('path');

const adminsFilePath = path.join(__dirname, '../data/botAdmins.json');

/**
 * 🔹 Load master and admin data
 */
function loadBotAdmins() {
    if (!fs.existsSync(adminsFilePath)) {
        return [];
    }
    try {
        const data = JSON.parse(fs.readFileSync(adminsFilePath, 'utf8'));
        return data;
    } catch (err) {
        return [];
    }
}

/**
 * 🔹 Handle master command: msg#message
 */
function handleMasterMsg(ws, data) {
    if (!data || data.handler !== 'room_event') return;

    const body = (data.body || '').trim();
    const fromUser = data.from;

    // Ensure the command starts with msg#
    if (!body.startsWith('msg#')) return;

    // Load master data
    const admins = loadBotAdmins();
    const masterName = admins[0]?.master;

    // Verify sender authorization
    if (fromUser !== masterName) {
        sendRoomMessage(
            ws,
            `⚠️ Access Denied!\n\nOnly the Master **${masterName}** is authorized to use this command.`
        );
        return;
    }

    // Extract message text
    const message = body.split('#')[1]?.trim();
    if (!message) {
        sendRoomMessage(
            ws,
            `⚠️ Invalid format.\nPlease use the correct syntax:\n\n👉 **msg#Your message here**`
        );
        return;
    }

    // 🔍 Retrieve all connected room sockets
    const roomSockets = getAllRoomSockets();
    const roomNames = Object.keys(roomSockets || {});

    if (roomNames.length === 0) {
        sendRoomMessage(
            ws,
            `⚠️ No active rooms found.\nThere are currently no connected rooms to send your message.`
        );
        return;
    }

    // 🔁 Broadcast the message to all connected rooms
    let sentCount = 0;
    for (const [roomName, socket] of Object.entries(roomSockets)) {
        if (socket && socket.readyState === 1) { // WebSocket.OPEN
    const formattedMsg = 
`
📢 Admin Broadcast
${message}
⚙️ Automated Message
`;
            sendRoomMessage(socket, formattedMsg);
            sentCount++;
        }
    }

    // ✅ Confirmation in the current room
    if (sentCount > 0) {
        sendRoomMessage(
            ws,
            `✅ Successfully sent your broadcast to **${sentCount}** active room(s).`
        );
    } else {
        sendRoomMessage(
            ws,
            `⚠️ Message delivery failed.\nNo active rooms were found to receive the message.`
        );
    }
}

module.exports = { handleMasterMsg };
