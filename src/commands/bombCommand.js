
// commands/bombCommand.js
const { sendRoomMessage } = require('../utils/fileUtils');
const { getAllRoomSockets } = require('../bot/socketStore');
const fs = require('fs');
const path = require('path');

const usersFile = path.join(__dirname, '../data/users.json');
const othersBotsPath = path.join(__dirname, '../data/otherBots.json');

const activeBombs = new Map();

function loadRooms() {
    if (!fs.existsSync(othersBotsPath)) return [];
    try {
        return JSON.parse(fs.readFileSync(othersBotsPath, 'utf8'));
    } catch {
        return [];
    }
}

function loadUsers() {
    if (!fs.existsSync(usersFile)) return [];
    try {
        return JSON.parse(fs.readFileSync(usersFile, 'utf8'));
    } catch {
        return [];
    }
}

function saveUsers(users) {
    fs.writeFileSync(usersFile, JSON.stringify(users, null, 2));
}

function normalizeName(name) {
    if (!name) return '';
    return name.normalize('NFC').trim().replace(/\s+/g, '').toLowerCase();
}

function getRoomSocketByName(roomName) {
    const sockets = getAllRoomSockets();
    if (!sockets) return null;
    return sockets[roomName] || null;
}

/* Kick User */
function kickUser(room, targetUser, socket) {
    const msg = {
        handler: 'room_admin',
        id: 'crom',
        type: 'kick',
        room,
        t_username: targetUser,
        t_role: 'none'
    };
    socket.send(JSON.stringify(msg));
}

const fixedColors = [
    { num: 1, text: '🔵 Blue' },
    { num: 2, text: '🟢 Green' },
    { num: 3, text: '🔴 Red' }
];

/* Handle Bomb Command */


function handleBombCommand(ws, data) {
    try {
        const { body, from, room } = data;
        if (!body.startsWith('bomb@')) return;

        const parts = body.split('@');
        const targetUser = parts[1]?.trim();
        const targetRoom = parts[2]?.trim() || room;

        if (!targetUser) {
            sendRoomMessage(ws, `❌ Usage: bomb@username[@room]`);
            return;
        }

        const users = loadUsers();
        const rooms = loadRooms();

        const sender = users.find(u => normalizeName(u.username) === normalizeName(from));
        const target = users.find(u => normalizeName(u.username) === normalizeName(targetUser));
        const roomData = rooms.find(r => normalizeName(r.roomName) === normalizeName(targetRoom));

        if (!roomData ||
            !roomData.users.some(u => normalizeName(u.username) === normalizeName(targetUser))
        ) {
            sendRoomMessage(ws, `🚫 ${targetUser} is not in room ${targetRoom}.`);
            return;
        }

        // تحديد نقاط الخصم
        const cost = parts.length === 3 ? 50000 : 10000;

        if ((sender.points || 0) < cost) {
            sendRoomMessage(ws, `⚠️ You don't have enough points to plant the bomb. Play .s to earn points.`);
            return;
        }

        // خصم النقاط
        sender.points -= cost;
        saveUsers(users);

        const targetSocket = getRoomSocketByName(targetRoom);
        if (!targetSocket) {
            sendRoomMessage(ws, `⚠️ Cannot find socket for room ${targetRoom}`);
            return;
        }

        // إعلام المرسل بأنه تم وضع القنبلة
        sendRoomMessage(ws, `💣 Bomb has been planted on ${targetUser} in room ${targetRoom}! (-${cost} points)`);

        // إطلاق القنبلة
        triggerBomb(targetSocket, targetUser, targetRoom, from, room); // الغرفة الأصلية
    } catch (err) {
        console.error('[BOMB] ❌ Error:', err.message);
    }
}

/* Trigger Bomb */
function triggerBomb(socket, targetUser, roomName, senderName = 'Unknown', originalRoom = null) {
    const correctIndex = Math.floor(Math.random() * 3);
    const correctColor = fixedColors[correctIndex];
    let countdown = 30; // 30 ثانية

    sendBombMessage(socket, targetUser, roomName, countdown);

    const reminderInterval = setInterval(() => {
        countdown -= 10;
        if (countdown <= 0) return;
        sendBombMessage(socket, targetUser, roomName, countdown, true);
    }, 10000);

    const bombTimer = setTimeout(() => {
        const active = activeBombs.get(targetUser);
        if (active && !active.defused) {
            sendRoomMessage(socket, `💥 ${targetUser} failed to defuse the bomb!`);
            kickUser(roomName, targetUser, socket);
            activeBombs.delete(targetUser);

            // رسالة مختصرة لكل الغرف
            const allSockets = getAllRoomSockets();
            for (const [rName, wsRoom] of Object.entries(allSockets)) {
                sendRoomMessage(wsRoom, `💥 ${targetUser} was blown up by ${senderName}!`);
            }
        }
        clearInterval(reminderInterval);
    }, 30000);

    activeBombs.set(targetUser, {
        correctColor,
        timer: bombTimer,
        defused: false,
        room: roomName,
        originalSender: senderName,
        originalRoom: originalRoom || roomName, // تخزين الغرفة الأصلية
        interval: reminderInterval,
        socket
    });
}

function sendBombMessage(socket, targetUser, roomName, timeLeft, isReminder = false) {
    const title = isReminder ? `⏰ Reminder for ${targetUser}:` : `💣 A bomb has been planted for ${targetUser}!`;
const colorList = fixedColors
  .map(c => `${c.num}.`.padEnd(4) + `  ${c.text}`)
  .join('\n');

sendRoomMessage(
    socket,
    `${title}\n\n${colorList}\n\n⏳ Choose a color by sending 1, 2, or 3 within ${timeLeft} seconds!`
);



}

/* Handle Color Response */
function handleColorResponse(ws, data) {
    const { from, body } = data;
    const userBomb = activeBombs.get(from);
    if (!userBomb) return;

    const choice = parseInt(body.trim(), 10);
    if (![1, 2, 3].includes(choice)) return;

    clearTimeout(userBomb.timer);
    clearInterval(userBomb.interval);

    const socket = userBomb.socket;

    if (userBomb.correctColor.num === choice) {
        userBomb.defused = true;
        activeBombs.delete(from);
        sendRoomMessage(socket, `✅ ${from} chose the correct color and defused the bomb!`);
    } else {
        sendRoomMessage(socket, `💥 Wrong color! ${from} was blown up!`);
        kickUser(userBomb.room, from, socket);

        // رسالة مختصرة لكل الغرف
        const allSockets = getAllRoomSockets();
        for (const [rName, wsRoom] of Object.entries(allSockets)) {
            sendRoomMessage(wsRoom, `💥 ${from} was blown up by ${userBomb.originalSender}!`);
        }

        activeBombs.delete(from);
    }
}

/* Manual Defuse (.d) */
function handleManualDefuse(ws, data) {
    const { from, body } = data;
    if (body.trim() !== '.d') return;

    const users = loadUsers();
    const user = users.find(u => u.username === from);
    if (!user) return;

    const active = activeBombs.get(from);
    if (!active) {
        sendRoomMessage(ws, `❌ No active bomb to defuse.`);
        return;
    }

    if ((user.bombShieldCount || 0) <= 0) {
        sendRoomMessage(ws, `🚫 You don’t have any defuse kits left.`);
        return;
    }

    clearTimeout(active.timer);
    clearInterval(active.interval);
    activeBombs.delete(from);
    user.bombShieldCount -= 1;
    saveUsers(users);
    sendRoomMessage(active.socket, `✅ ${from} manually defused the bomb! (-1 defuse kit)`);
}

/* Reflect Bomb (.r) */
function handleReflectBomb(ws, data) {
    const { from, body } = data;
    if (body.trim() !== '.r') return;

    const users = loadUsers();
    const user = users.find(u => u.username === from);
    if (!user) return;

    const active = activeBombs.get(from);
    if (!active) {
        // sendRoomMessage(ws, `❌ No active bomb to reflect.`);
        return;
    }

    if ((user.bombReflectCount || 0) <= 0) {
        sendRoomMessage(ws, `🚫 You don’t have any reflect shields.`);
        return;
    }

    clearTimeout(active.timer);
    clearInterval(active.interval);
    user.bombReflectCount -= 1;
    saveUsers(users);
    activeBombs.delete(from);

    sendRoomMessage(active.socket, `🔄 ${from} reflected the bomb back to its sender!`);

    // 🔹 تعكس القنبلة في الغرفة الأصلية للمرسل
    const senderSocket = getRoomSocketByName(active.originalRoom);
    if (senderSocket) {
        triggerBomb(senderSocket, active.originalSender || 'Unknown', active.originalRoom, from);
    }
}

module.exports = {
    handleBombCommand,
    handleColorResponse,
    handleManualDefuse,
    handleReflectBomb
};
