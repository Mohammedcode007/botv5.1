const fs = require('fs');
const path = require('path');
const { sendRoomMessage } = require('../utils/fileUtils');

const botsFile = path.join(__dirname, '../data/otherbots.json'); // ملف البوتات
const EMOJIS = ['🍎','🍌','🍓','🍒','🍉','🍇','🍍','🥭','🍑','🍋'];
const BASE_POINTS = 5000;

// ✅ جلب أسماء البوتات من مستوى الغرفة فقط
function loadBots() {
    if (!fs.existsSync(botsFile)) return [];
    try {
        const data = JSON.parse(fs.readFileSync(botsFile, 'utf8'));
        const botNames = [];

        data.forEach(room => {
            // اسم صاحب الغرفة
            if (room.username) botNames.push(room.username);
        });

        return botNames;
    } catch (e) {
        console.error('Error loading bots:', e);
        return [];
    }
}

// 🎮 اللعبة
function handleEmojiGame(ws, data) {
    if (!data || !data.body || !data.from) return;

    const msg = data.body.trim();
    const username = data.from;

    const bots = loadBots();
    if (bots.includes(username)) return; // الرسالة من بوت → تجاهل

    // الرسالة يجب أن تكون إيموجي واحد فقط من القائمة
    if (!EMOJIS.includes(msg)) return;

    // اختيار فاكهة عشوائية للبوت
    const botEmoji = EMOJIS[Math.floor(Math.random() * EMOJIS.length)];

    if (botEmoji === msg) {
        sendRoomMessage(ws, `🎉 ${username} تطابقت الفاكهة ${msg}! ربحت ${BASE_POINTS.toLocaleString()} نقطة! 💰`);
    } else {
        sendRoomMessage(ws, botEmoji);
    }
}

module.exports = { handleEmojiGame };
