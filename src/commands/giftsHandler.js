
const fs = require('fs');
const path = require('path');
const { getAllRoomSockets } = require('../bot/socketStore');
const { sendRoomMessage } = require('../utils/fileUtils');
const { sendPrivate } = require('../utils/websocketUtils');

// =========================
// Gifts & points data
// =========================
const giftsFilePath = path.join(__dirname, '../data/gifts.json');
const usersFilePath = path.join(__dirname, '../data/users.json');

// Load gifts
function loadGifts() {
    if (!fs.existsSync(giftsFilePath)) return [];
    try {
        return JSON.parse(fs.readFileSync(giftsFilePath, 'utf8'));
    } catch {
        return [];
    }
}

// Load users
function loadUsers() {
    if (!fs.existsSync(usersFilePath)) return [];
    try {
        return JSON.parse(fs.readFileSync(usersFilePath, 'utf8'));
    } catch {
        return [];
    }
}

// Save users (to update points)
function saveUsers(users) {
    fs.writeFileSync(usersFilePath, JSON.stringify(users, null, 2));
}

// =========================
// Create image gift message
// =========================
const createGiftImageMessage = (roomName, imageURL) => {
    return {
        handler: 'room_message',
        id: 'TclBVHgBzPGTMRTNpgWV',
        type: 'image',
        room: roomName,
        url: imageURL,
        length: '',
        body: ''
    };
};

// =========================
// Handle showing gifts list (split into multiple messages)
// =========================
function handleShowGifts(ws, roomName) {
    const gifts = loadGifts();
    if (!gifts.length) {
        sendRoomMessage(ws, '🎁 No gifts available.');
        return;
    }

    const chunkSize = 15;
    for (let i = 0; i < gifts.length; i += chunkSize) {
        const chunk = gifts.slice(i, i + chunkSize);
        const list = chunk
            .map((g, idx) => `${i + idx + 1}. ${g.name} - Cost: ${g.cost} points`)
            .join('\n');

        sendRoomMessage(
            ws,
            `🎁 **Available Gifts (${i + 1}-${i + chunk.length})**\n${list}\n──────────────────────\nSend gift: gf@number@username`
        );
    }
}

// =========================
// Handle sending gift
// =========================
function handleSendGift(ws, data) {
    const body = data.body.trim();
    if (!body.startsWith('gf@')) return;

    const parts = body.split('@');
    if (parts.length < 3) {
        sendRoomMessage(ws, '❌ Invalid gift command format. Use: gf@number@username');
        return;
    }

    const giftIndex = parseInt(parts[1], 10) - 1;
    const targetUsername = parts[2];
    const senderUsername = data.from || 'Unknown';

    const gifts = loadGifts();
    if (!gifts[giftIndex]) {
        sendRoomMessage(ws, '❌ Invalid gift number.');
        return;
    }

    const gift = gifts[giftIndex];
    const users = loadUsers();

    const sender = users.find(u => u.username === senderUsername);
    if (!sender) {
        sendRoomMessage(ws, '❌ Sender not found.');
        return;
    }

    if (!sender.verified) {
        sendRoomMessage(ws, '❌ Only verified users can send gifts.');
        return;
    }

    if (!sender.points || sender.points < gift.cost) {
        sendRoomMessage(ws, `❌ You don't have enough points to send "${gift.name}".`);
        return;
    }

    sender.points -= gift.cost;
    saveUsers(users);

    // إرسال الهديه في كل الغرف
    const allSockets = getAllRoomSockets();
    for (const [roomName, socket] of Object.entries(allSockets)) {
        try {
            socket.send(JSON.stringify(createGiftImageMessage(roomName, gift.imageURL)));
        } catch (err) {
            console.error(`Failed to send gift to room ${roomName}:`, err);
        }

        sendRoomMessage(socket, `[${senderUsername}] sent a gift to [${targetUsername}] in ${data.room}!`);
    }

    // إشعار خاص للمستلم
    sendPrivate(ws, targetUsername, `🎁 You received a gift "${gift.name}" from [${senderUsername}]! Enjoy!`);
}

// =========================
// Main command handler
// =========================
function handleGiftCommands(ws, data) {
    const body = data.body.trim();
    const roomName = data.room;

    if (body === '.gfg') {
        handleShowGifts(ws, roomName);
    } else if (body.startsWith('gf@')) {
        handleSendGift(ws, data);
    }
}

module.exports = {
    handleGiftCommands
};
