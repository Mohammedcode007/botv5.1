

const fs = require('fs');
const path = require('path');
const WebSocket = require('ws');
const { sendRoomMessage } = require('../utils/fileUtils');
const { sendPrivate } = require('../utils/websocketUtils');
const { getAllRoomSockets } = require('../bot/socketStore');

const usersFile = path.join(__dirname, '../data/users.json');
const othersBotsPath = path.join(__dirname, '../data/otherBots.json');
const bannedFilePath = path.join(__dirname, '../data/banned.json');

// --------------------------
// تحميل البيانات
// --------------------------
function loadUsers() {
    if (!fs.existsSync(usersFile)) return [];
    try { return JSON.parse(fs.readFileSync(usersFile, 'utf8')); } 
    catch { return []; }
}

function saveUsers(users) {
    fs.writeFileSync(usersFile, JSON.stringify(users, null, 2));
}

function loadRooms() {
    if (!fs.existsSync(othersBotsPath)) return [];
    try { return JSON.parse(fs.readFileSync(othersBotsPath, 'utf8')); } 
    catch { return []; }
}

function loadBanned() {
    if (!fs.existsSync(bannedFilePath)) return [];
    try { return JSON.parse(fs.readFileSync(bannedFilePath, 'utf8')); } 
    catch { return []; }
}

// --------------------------
// بيانات مؤقتة
// --------------------------
const pendingSvipGifts = {}; // { senderName: { recipient, createdAt, socket, timeout } }
const userGiftStats = {};     // { username: { sent: 0, received: 0 } }
const lastGiftTime = {};      // { username: timestamp }

// --------------------------
// رسالة صورة هدية
// --------------------------
const createGiftImageMessage = (roomName, imageURL) => ({
    handler: 'room_message',
    id: 'TclBVHgBzPGTMRTNpgWV',
    type: 'image',
    room: roomName,
    url: imageURL,
    length: '',
    body: ''
});

// --------------------------
// التحقق من الحظر وVIP
// --------------------------
// --------------------------
// التحقق من الحظر وVIP والتحقق من التوثيق
// --------------------------
function canSendGift(username) {
    const specialUser = "ا◙☬ځُــۥـ☼ـڈ◄أڵـــســمـــٱ۽►ـۉد☼ــۥــۓ☬◙ا";
    let extraMsg = ` You can contact "${specialUser}" for assistance.`;

    const banned = loadBanned();
    if (banned.includes(username)) 
        return { allowed: false, reason: `❌ ${username}, you cannot send gifts because you are banned.${extraMsg}` };

    const users = loadUsers();
    const user = users.find(u => u.username === username);
    if (!user) 
        return { allowed: false, reason: `❌ User not found.${extraMsg}` };

    // if (!user.vip) 
    //     return { allowed: false, reason: `⚠️ You must be a VIP to send gifts.${extraMsg}` };

    if (!user.verified) 
        return { allowed: false, reason: `⚠️ You must be verified to send gifts.${extraMsg}` };

    return { allowed: true };
}



// --------------------------
// تحديث عدادات الهدايا
// --------------------------
function incrementUserGiftCount(username, type) {
    const users = loadUsers();
    const user = users.find(u => u.username === username);
    if (!user) return;

    if (type === 'sentGifts') {
        user.sentGifts = (user.sentGifts || 0) + 1;
    } else if (type === 'receivedGifts') {
        user.receivedGifts = (user.receivedGifts || 0) + 1;
    }

    saveUsers(users);
}

// --------------------------
// أمر SVIP gift
// --------------------------
function handleSvipGiftCommand(data, socket, senderName) {
    const body = data.body.trim();
    if (!body.startsWith('svip@')) return;

    const permission = canSendGift(senderName);
    if (!permission.allowed) return sendRoomMessage(socket, permission.reason);

    const parts = body.split('@');
    const recipient = parts[1]?.trim();
    if (!recipient) return sendRoomMessage(socket, `❌ يجب كتابة اسم المستلم بعد svip@`);

    const users = loadUsers();
    const recipientUser = users.find(u => u.username === recipient);
    if (!recipientUser) return sendRoomMessage(socket, `❌ المستخدم ${recipient} غير موجود.`);

    if (pendingSvipGifts[senderName]) {
        return sendRoomMessage(socket, `⚠️ لديك هدية معلقة، يرجى إرسال الصورة قبل بدء هدية جديدة.`);
    }

    if (!userGiftStats[senderName]) userGiftStats[senderName] = { sent: 0, received: 0 };
    userGiftStats[senderName].sent++;

    // مؤقت 2 دقيقة
    const timeout = setTimeout(() => {
        if (pendingSvipGifts[senderName]) {
            sendRoomMessage(socket, `⏰ انتهت المهلة! لم يتم إرسال صورة الهدية إلى ${recipient}.`);
            delete pendingSvipGifts[senderName];
        }
    }, 120000);

    pendingSvipGifts[senderName] = { recipient, createdAt: Date.now(), socket, timeout };
    sendRoomMessage(socket, `🎁 ${senderName}، أرسل صورة الهدية إلى ${recipient} خلال دقيقتين.`);
}

// --------------------------
// إرسال صورة SVIP gift مع تقييد كل 5 دقائق
// --------------------------
function handleSvipImage(data, senderName) {
    if (!pendingSvipGifts[senderName]) return;
    if (!data.url) return;

    const now = Date.now();
    if (lastGiftTime[senderName] && now - lastGiftTime[senderName] < 5 * 60 * 1000) {
        const remaining = Math.ceil((5 * 60 * 1000 - (now - lastGiftTime[senderName])) / 1000);
        return sendRoomMessage(pendingSvipGifts[senderName].socket,
            `⏳ ${senderName}, يمكنك إرسال هدية جديدة بعد ${remaining} ثانية.`
        );
    }

    const { recipient, socket, timeout } = pendingSvipGifts[senderName];
    clearTimeout(timeout);

    const permission = canSendGift(senderName);
    if (!permission.allowed) return sendRoomMessage(socket, permission.reason);

    incrementUserGiftCount(senderName, 'sentGifts');
    incrementUserGiftCount(recipient, 'receivedGifts');
    lastGiftTime[senderName] = now;

    const sentCount = userGiftStats[senderName]?.sent || 0;
    const receivedCount = userGiftStats[recipient]?.received || 0;

    const allSockets = getAllRoomSockets();
    const rooms = loadRooms();

    rooms.forEach(room => {
        const roomName = room.roomName || room;
        const roomSocket = allSockets[roomName];
        if (!roomSocket || roomSocket.readyState !== WebSocket.OPEN) return;

        roomSocket.send(JSON.stringify(createGiftImageMessage(roomName, data.url)));

        // رسالة مختصرة وشيك مع اسم الغرفة
const giftMsg = `
🎀✨ 𝑺𝑼𝑷𝑬𝑹 𝑮𝑰𝑭𝑻 ✨🎀

🎁 𝐅𝐫𝐨𝐦: ${senderName}
💌 𝐓𝐨: ${recipient}
🏷 𝐑𝐨𝐨𝐦: ${data.room}

💡 𝐓𝐫𝐲: svip@USERNAME
`;



        sendRoomMessage(roomSocket, giftMsg);
    });
      const recipientSocket = allSockets[recipient];
    if (recipientSocket && recipientSocket.readyState === WebSocket.OPEN) {
sendPrivate(recipientSocket, recipient, `🎁 You have received a gift from ${senderName}!`);
    }

    delete pendingSvipGifts[senderName];
}

module.exports = {
    handleSvipGiftCommand,
    handleSvipImage,
    incrementUserGiftCount
};
