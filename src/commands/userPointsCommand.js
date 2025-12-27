const fs = require('fs');
const path = require('path');
const { sendRoomMessage } = require('../utils/fileUtils');

const usersFilePath = path.join(__dirname, '../data/users.json');

// 🔹 Load users
function loadUsers() {
    if (!fs.existsSync(usersFilePath)) return [];
    try {
        return JSON.parse(fs.readFileSync(usersFilePath, 'utf8'));
    } catch {
        return [];
    }
}

// 🔹 Handle .cc command
function handlePointsCommand(ws, data) {
    if (!data || data.handler !== 'room_event') return;

    const body = (data.body || '').trim();
    const fromUser = data.from;

    if (body !== '.cc') return; // Only trigger on .cc

    const users = loadUsers();
    const user = users.find(u => u.username === fromUser);

    if (!user) {
        sendRoomMessage(ws, `⚠️ Your information was not found in the system.`);
        return;
    }

    const points = user.points || 0;
    sendRoomMessage(ws, `💰 Your current points: ${points} pts.`);
}

module.exports = { handlePointsCommand };
