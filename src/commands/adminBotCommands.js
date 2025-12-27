// commands/adminBotCommands.js
const fs = require('fs');
const path = require('path');
const { sendRoomMessage } = require('../utils/fileUtils');

const adminsFilePath = path.join(__dirname, '../data/botAdmins.json');

/** 🔹 تحميل قائمة الأدمنز للبوت */
function loadBotAdmins() {
    if (!fs.existsSync(adminsFilePath)) return [];
    try {
        return JSON.parse(fs.readFileSync(adminsFilePath, 'utf8'));
    } catch {
        return [];
    }
}

/** 🔹 حفظ قائمة الأدمنز للبوت */
function saveBotAdmins(admins) {
    fs.writeFileSync(adminsFilePath, JSON.stringify(admins, null, 2));
}

/**
 * 🔹 إدارة أوامر الأدمن للبوت (إضافة / حذف)
 * @param {WebSocket} ws
 * @param {object} data
 */
function handleBotAdmins(ws, data) {
    if (!data || data.handler !== 'room_event') return;

    const fromUser = data.from;
    const bodyOriginal = (data.body || '').trim();
    const body = bodyOriginal.toLowerCase();

    // 🔹 تحميل قائمة الأدمنز
    const admins = loadBotAdmins();

    // 🔹 إذا الملف فاضي، خلي أول شخص يرسل أمر أول ماستر
    if (admins.length === 0) {
        admins.push({
            master: fromUser, // الماستر الرئيسي للبوت
            admins: []
        });
        saveBotAdmins(admins);
    }

    const botData = admins[0]; // كل البوت يستخدم نفس الكائن

    // فقط الماستر يقدر يعدّل الأدمنز
    if (fromUser !== botData.master) {
        sendRoomMessage(ws, `⚠️ بس الماستر يقدر يعدّل الأدمنز.`);
        return;
    }

    // 🔹 إضافة أدمن
    if (body.startsWith('addadmin@')) {
        const newAdmin = bodyOriginal.split('@')[1]?.trim();
        if (!newAdmin) {
            sendRoomMessage(ws, `⚠️ Usage: addadmin@username`);
            return;
        }

        if (!botData.admins.includes(newAdmin)) {
            botData.admins.push(newAdmin);
            saveBotAdmins(admins);
            sendRoomMessage(ws, `✅ ${newAdmin} أصبح أدمن للبوت.`);
        } else {
            sendRoomMessage(ws, `⚠️ ${newAdmin} موجود بالفعل كأدمن.`);
        }
        return;
    }

    // 🔹 حذف أدمن
    if (body.startsWith('deladmin@')) {
        const delAdmin = bodyOriginal.split('@')[1]?.trim();
        if (!delAdmin) {
            sendRoomMessage(ws, `⚠️ Usage: deladmin@username`);
            return;
        }

        const index = botData.admins.indexOf(delAdmin);
        if (index !== -1) {
            botData.admins.splice(index, 1);
            saveBotAdmins(admins);
            sendRoomMessage(ws, `✅ ${delAdmin} تم حذفه من قائمة الأدمنز.`);
        } else {
            sendRoomMessage(ws, `⚠️ ${delAdmin} مش موجود في قائمة الأدمنز.`);
        }
        return;
    }
}

module.exports = { handleBotAdmins };
