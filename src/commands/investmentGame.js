// games/investmentGame.js
const fs = require('fs');
const path = require('path');
const { sendRoomMessage } = require('../utils/fileUtils');

const usersFile = path.join(__dirname, '../data/users.json');
const cooldownFile = path.join(__dirname, '../data/investmentCooldown.json');

// ✅ تحميل المستخدمين
function loadUsers() {
    if (!fs.existsSync(usersFile)) return [];
    try { return JSON.parse(fs.readFileSync(usersFile, 'utf8')); } 
    catch { return []; }
}
function saveUsers(users) {
    fs.writeFileSync(usersFile, JSON.stringify(users, null, 2));
}

// ✅ تحميل وحفظ الكولداون
function loadCooldowns() {
    if (!fs.existsSync(cooldownFile)) return {};
    try { return JSON.parse(fs.readFileSync(cooldownFile, 'utf8')); } 
    catch { return {}; }
}
function saveCooldowns(cooldowns) {
    fs.writeFileSync(cooldownFile, JSON.stringify(cooldowns, null, 2));
}

// 🎮 لعبة الاستثمار والمضاربة والحظ مع كولداون
function handleInvestmentGame(ws, data) {
    if (!data || !data.body || !data.from) return;

    const username = data.from;
    const msg = data.body.trim().toLowerCase();

    const users = loadUsers();
    const cooldowns = loadCooldowns();

    let user = users.find(u => u.username === username);
    if (!user) {
        user = { username, points: 0, verified: true };
        users.push(user);
    }

    if (!user.verified) {
        sendRoomMessage(ws, `⚠️ ${username}, هذه اللعبة للمستخدمين الموثقين فقط.`);
        return;
    }

    // ✅ التحقق من الكولداون
    const now = Date.now();
    const userCooldown = cooldowns[username] || {};
    const COOLDOWN = 15 * 60 * 1000; // 15 دقيقة

    if (userCooldown[msg] && now - userCooldown[msg] < COOLDOWN) {
        const remaining = Math.ceil((COOLDOWN - (now - userCooldown[msg])) / 1000);
        sendRoomMessage(ws, `⏱ ${username}, انتظر ${remaining}s قبل لعب ${msg} مرة أخرى.`);
        return;
    }

    let resultMessage = '';
    const currentPoints = user.points || 0;

    if (msg === 'استثمار') {
        const gain = Math.floor(currentPoints * 0.1);
        user.points += gain;
        resultMessage = `💰 ${username} استثمر بنجاح وربح ${gain.toLocaleString()} نقطة!`;
    } else if (msg === 'مضاربة') {
        const percent = Math.floor(Math.random() * 16) + 5;
        const isGain = Math.random() < 0.5;
        const change = Math.floor(currentPoints * (percent / 100));
        if (isGain) {
            user.points += change;
            resultMessage = `🎲 ${username} قام بالمضاربة وربح ${change.toLocaleString()} نقطة!`;
        } else {
            user.points -= change;
            if (user.points < 0) user.points = 0;
            resultMessage = `⚠️ ${username} قام بالمضاربة وخسر ${change.toLocaleString()} نقطة!`;
        }
    } else if (msg === 'حظ') {
        const percent = Math.floor(Math.random() * 41) + 10;
        const isGain = Math.random() < 0.5;
        const change = Math.floor(currentPoints * (percent / 100));
        if (isGain) {
            user.points += change;
            resultMessage = `🍀 ${username} اعتمد على الحظ وربح ${change.toLocaleString()} نقطة!`;
        } else {
            user.points -= change;
            if (user.points < 0) user.points = 0;
            resultMessage = `💀 ${username} اعتمد على الحظ وخسر ${change.toLocaleString()} نقطة!`;
        }
    } else {
        return;
    }

    // ✅ تحديث الكولداون
    cooldowns[username] = cooldowns[username] || {};
    cooldowns[username][msg] = now;

    saveUsers(users);
    saveCooldowns(cooldowns);
    sendRoomMessage(ws, resultMessage);
}

module.exports = { handleInvestmentGame };
