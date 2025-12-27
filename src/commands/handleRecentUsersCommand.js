// // handleRecentUsersCommand.js

// const fs = require('fs');
// const path = require('path');

// // مجلد تخزين ملفات آخر 100 مستخدم لكل غرفة
// const recentUsersDir = path.join(__dirname, '../data/recentUsers');
// if (!fs.existsSync(recentUsersDir)) fs.mkdirSync(recentUsersDir, { recursive: true });

// // لتخزين الصفحة الحالية لكل غرفة مؤقتًا
// const userPages = {};

// /**
//  * تحديث قائمة آخر 100 مستخدم لكل غرفة
//  * @param {string} roomName - اسم الغرفة
//  * @param {string} username - اسم المستخدم
//  */
// function updateRecentUsers(roomName, username) {
//     const filePath = path.join(recentUsersDir, `${roomName}.json`);
//     let users = [];

//     if (fs.existsSync(filePath)) {
//         users = JSON.parse(fs.readFileSync(filePath, 'utf8'));
//     }

//     // إزالة المستخدم إذا موجود مسبقًا
//     users = users.filter(u => u !== username);

//     // إضافة المستخدم الجديد في البداية
//     users.unshift(username);

//     // الاحتفاظ فقط بآخر 100 مستخدم
//     if (users.length > 100) users = users.slice(0, 100);

//     fs.writeFileSync(filePath, JSON.stringify(users, null, 2), 'utf8');
// }

// /**
//  * جلب آخر 100 مستخدم لكل غرفة
//  * @param {string} roomName
//  * @returns {Array<string>}
//  */
// function getRecentUsers(roomName) {
//     const filePath = path.join(recentUsersDir, `${roomName}.json`);
//     if (!fs.existsSync(filePath)) return [];
//     return JSON.parse(fs.readFileSync(filePath, 'utf8'));
// }

// /**
//  * التعامل مع أمر عرض آخر المستخدمين
//  * @param {WebSocket} ws
//  * @param {string} roomName
//  * @param {string} command - '.r' أو '.nx'
//  * @param {string} from - اسم المستخدم الذي أرسل الأمر
//  * @param {function} sendRoomMessage - دالة لإرسال رسالة للغرفة
//  */
// function handleRecentUsersCommand(ws, roomName, command, from, sendRoomMessage) {
//     const users = getRecentUsers(roomName);

//     if (!users.length) {
//         sendRoomMessage(ws, `⚠️ لا يوجد مستخدمين مسجلين لهذه الغرفة.`);
//         return;
//     }

//     // تحديد الصفحة الحالية
//     if (command === '.r') {
//         userPages[roomName] = 0; // إعادة تعيين للصفحة الأولى
//     } else if (command === '.nx') {
//         if (userPages[roomName] == null) userPages[roomName] = 0;
//         userPages[roomName] += 1;
//     }

//     const page = userPages[roomName];
//     const perPage = 10;
//     const start = page * perPage;
//     const end = start + perPage;
//     const pageUsers = users.slice(start, end);

//     if (!pageUsers.length) {
//         sendRoomMessage(ws, `⚠️ لا توجد بيانات في هذه الصفحة.`);
//         return;
//     }

//     const message = pageUsers.map((u, i) => `${start + i + 1}. ${u}`).join('\n');
//     sendRoomMessage(ws, `📄 آخر المستخدمين في ${roomName} (صفحة ${page + 1}):\n${message}`);
// }

// module.exports = {
//     updateRecentUsers,
//     getRecentUsers,
//     handleRecentUsersCommand
// };


const fs = require('fs');
const path = require('path');
const { sendPrivate } = require('../utils/websocketUtils'); // دالة إرسال رسالة خاصة

const recentUsersDir = path.join(__dirname, '../data/recentUsers');
if (!fs.existsSync(recentUsersDir)) fs.mkdirSync(recentUsersDir, { recursive: true });

const userPages = {}; // لتخزين الصفحة الحالية لكل غرفة

function updateRecentUsers(roomName, username) {
    const filePath = path.join(recentUsersDir, `${roomName}.json`);
    let users = [];
    if (fs.existsSync(filePath)) {
        users = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    }

    users = users.filter(u => u !== username); // إزالة إذا موجود مسبقًا
    users.unshift(username); // إضافة في البداية

    if (users.length > 100) users = users.slice(0, 100);
    fs.writeFileSync(filePath, JSON.stringify(users, null, 2), 'utf8');
}

function getRecentUsers(roomName) {
    const filePath = path.join(recentUsersDir, `${roomName}.json`);
    if (!fs.existsSync(filePath)) return [];
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function handleRecentUsersCommand(ws, roomName, command, from, sendRoomMessage) {
    const users = getRecentUsers(roomName);
    if (!users.length) {
        sendRoomMessage(ws, `⚠️ لا يوجد مستخدمين مسجلين لهذه الغرفة.`);
        return;
    }

    // ✅ التحقق إذا الأمر لإرسال دعوة خاصة لمستخدم واحد: i@number أو i number
    const matchInvite = command.match(/^i[@ ](\d+)$/i);
    if (matchInvite) {
        const number = parseInt(matchInvite[1], 10);
        const page = userPages[roomName] || 0;
        const perPage = 10;
        const idx = page * perPage + (number - 1);

        if (idx >= 0 && idx < users.length) {
            const targetUser = users[idx];
            sendPrivate(ws, targetUser, `📩 ${from} يدعوك للغرفة ${roomName}`);
            sendRoomMessage(ws, `✅ تم إرسال الدعوة الخاصة لـ ${targetUser}`);
        } else {
            sendRoomMessage(ws, `⚠️ الرقم غير صحيح، اختر رقمًا بين 1 و ${Math.min(10, users.length - page * 10)}`);
        }
        return;
    }

    // عرض الصفحة
    if (command === '.r') userPages[roomName] = 0;
    else if (command === '.nx') {
        if (userPages[roomName] == null) userPages[roomName] = 0;
        userPages[roomName] += 1;
    }

    const page = userPages[roomName];
    const perPage = 10;
    const start = page * perPage;
    const end = start + perPage;
    const pageUsers = users.slice(start, end);

    if (!pageUsers.length) {
        sendRoomMessage(ws, `⚠️ لا توجد بيانات في هذه الصفحة.`);
        return;
    }

    const message = pageUsers.map((u, i) => `${i + 1}. ${u}`).join('\n');
sendRoomMessage(
    ws, 
    `📄 آخر المستخدمين في ${roomName} (صفحة ${page + 1}):\n${message}\n\n💡 لدعوة مستخدم: i@رقم أو i رقم (مثال: i@1 أو i 1)`
);

}

module.exports = {
    updateRecentUsers,
    getRecentUsers,
    handleRecentUsersCommand
};
