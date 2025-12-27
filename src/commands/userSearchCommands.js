// commands/userSearchCommands.js
const { sendRoomMessage } = require('../utils/fileUtils');
const fs = require('fs');
const path = require('path');
const WebSocket = require('ws');

const usersFilePath = path.join(__dirname, '../data/users.json');
const roomsFilePath = path.join(__dirname, '../data/otherBots.json');
const adminsFilePath = path.join(__dirname, '../data/botAdmins.json');

// 🔹 Load users
function loadUsers() {
    if (!fs.existsSync(usersFilePath)) return [];
    try {
        return JSON.parse(fs.readFileSync(usersFilePath, 'utf8'));
    } catch {
        return [];
    }
}

// 🔹 Load rooms
function loadRooms() {
    if (!fs.existsSync(roomsFilePath)) return [];
    try {
        return JSON.parse(fs.readFileSync(roomsFilePath, 'utf8'));
    } catch {
        return [];
    }
}

// 🔹 Load bot master
function loadBotMaster() {
    if (!fs.existsSync(adminsFilePath)) return null;
    try {
        const admins = JSON.parse(fs.readFileSync(adminsFilePath, 'utf8'));
        return admins[0]?.master || null;
    } catch {
        return null;
    }
}

// 🔹 Send private message
function sendPrivate(socket, to, text) {
    if (socket.readyState === WebSocket.OPEN) {
        const msg = {
            handler: 'chat_message',
            id: 'e4e72b1f-46f5-4156-b04e-ebdb84a2c1c2',
            to,
            body: text,
            type: 'text',
        };
        socket.send(JSON.stringify(msg));
    }
}

// 🔹 Handle is@username command
function handleUserSearchCommand(ws, data) {
    if (!data || data.handler !== 'room_event') return;

    const bodyOriginal = (data.body || '').trim();
    const fromUser = data.from;

    if (!bodyOriginal.toLowerCase().startsWith('is@')) return;

    const username = bodyOriginal.split('@')[1]?.trim();
    if (!username) {
        sendRoomMessage(ws, `⚠️ Usage: is@username`);
        return;
    }

    const searchName = username.toLowerCase();
    const users = loadUsers();
    const rooms = loadRooms();
    const master = loadBotMaster();

    const targetUser = users.find(u => u.username.toLowerCase() === searchName);

    // البحث عن الغرف التي تحتوي على هذا المستخدم مع رتبة كل مستخدم
  const roomsWithUser = rooms
    .filter(room => Array.isArray(room.users) && room.users.some(u => u.username?.trim() === username.trim()))
    .map(room => {
        const userData = room.users.find(u => u.username?.trim() === username.trim());
        return `- ${room.roomName} (Role: ${userData?.role || 'none'})`;
    });


    if (roomsWithUser.length === 0) {
        sendRoomMessage(ws, `⚠️ User ${username} is not found in any room.`);
        return;
    }

    // عرض الغرف للباحث
    sendRoomMessage(
        ws,
        `🔍 User ${username} found in the following room(s):\n${roomsWithUser.join('\n')}`
    );

    if (targetUser) {
        if (targetUser.vip) {
            // VIP → إرسال رسالة خاصة بالغرف والرتبة
        sendPrivate(
    ws,
    username,
    `ℹ️ إشعار: تم إجراء بحث عنك من قِبل المستخدم "${fromUser}" داخل الغرفة "${data.room}".`
);

        } else {
            // غير VIP → تنبيه بالتواصل مع Master
const masterMsg = master 
    ? `⚠️ تم البحث عنك بواسطة شخص ما. يرجى التواصل مع المشرف: ${master} للحصول على المزيد من التفاصيل.`
    : `⚠️ تم البحث عنك بواسطة شخص ما. المشرف غير متاح حالياً.`;
sendPrivate(ws, username, masterMsg);

        }
    }
}

module.exports = { handleUserSearchCommand };
