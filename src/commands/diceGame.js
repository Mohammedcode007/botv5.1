// diceGame.js
const fs = require('fs');
const path = require('path');
const { sendRoomMessage } = require('../utils/fileUtils');
const { getAllRoomSockets } = require('../bot/socketStore');

const diceStatsFile = path.join(__dirname, '../data/diceStats.json');
const diceCooldownFile = path.join(__dirname, '../data/diceCooldown.json');
const bannedFilePath = path.join(__dirname, '../data/banned.json');

function loadBanned() {
    if (!fs.existsSync(bannedFilePath)) return [];
    try { return JSON.parse(fs.readFileSync(bannedFilePath, 'utf8')); }
    catch { return []; }
}

// =======================
// 📂 Data Management
// =======================
function loadStats() {
    if (!fs.existsSync(diceStatsFile)) return {};
    try { return JSON.parse(fs.readFileSync(diceStatsFile, 'utf8')); } 
    catch { return {}; }
}
function saveStats(stats) {
    fs.writeFileSync(diceStatsFile, JSON.stringify(stats, null, 2));
}

function loadCooldowns() {
    if (!fs.existsSync(diceCooldownFile)) return {};
    try { return JSON.parse(fs.readFileSync(diceCooldownFile, 'utf8')); } 
    catch { return {}; }
}
function saveCooldowns(cooldowns) {
    fs.writeFileSync(diceCooldownFile, JSON.stringify(cooldowns, null, 2));
}

// =======================
// 🎲 Waiting Players
// =======================
let waitingPlayersGlobal = []; // { username, room }

// =======================
// 🎯 Handle Dice Game
// =======================
function handleDice(ws, data) {
    if (!data || !data.from || !data.room) return;

    const username = data.from;
    const room = data.room;
    // 🚫 منع المحظورين من لعب النرد
const banned = loadBanned();
if (banned.includes(username)) {
    sendRoomMessage(ws, `❌ ${username}, لا يمكنك لعب النرد لأنك محظور.`);
    return;
}

    const cooldowns = loadCooldowns();
    const stats = loadStats();

    const now = Date.now();
    const lastPlayed = cooldowns[username] || 0;
    const cooldown = 15 * 60 * 1000; // ربع ساعة

    if (now - lastPlayed < cooldown) {
        const remaining = Math.ceil((cooldown - (now - lastPlayed)) / 1000);
        sendRoomMessage(ws, `⏱ ${username}, انتظر ${remaining}s قبل لعب النرد مرة أخرى.`);
        return;
    }

    // إرسال رسالة لجميع الغرف لتشجيع الانضمام
    const roomSockets = getAllRoomSockets();
    for (const [rName, socket] of Object.entries(roomSockets)) {
        if (socket && socket.readyState === 1) {
            sendRoomMessage(socket, `🎲 ${username} بدأ لعبة النرد! أرسل 'نرد' للانضمام!`);
        }
    }

    // إضافة اللاعب لقائمة الانتظار
    waitingPlayersGlobal.push({ username, room });

    // إذا يوجد لاعب آخر في الانتظار
    if (waitingPlayersGlobal.length >= 2) {
        const player1 = waitingPlayersGlobal.shift();
        const player2 = waitingPlayersGlobal.shift();

        // رمي النرد
        const roll1 = Math.floor(Math.random() * 6) + 1;
        const roll2 = Math.floor(Math.random() * 6) + 1;

        let winner = null;
        if (roll1 > roll2) winner = player1.username;
        else if (roll2 > roll1) winner = player2.username;

        // تحديث كولداون اللاعبين
        cooldowns[player1.username] = now;
        cooldowns[player2.username] = now;
        saveCooldowns(cooldowns);

        // إرسال رسالة مختصرة بالفائز في الغرفتين فقط
        [player1.room, player2.room].forEach(r => {
            const socket = roomSockets[r];
            if (socket && socket.readyState === 1) {
                if (!winner) sendRoomMessage(socket, `🎲 ${player1.username}(${roll1}) vs ${player2.username}(${roll2}) — تعادل!`);
                else sendRoomMessage(socket, `🎉 ${winner} فاز بالنرد!`);
            }
        });

        // تحديث إحصائيات الفائز
        if (winner) {
            stats[winner] = (stats[winner] || 0) + 1;
            saveStats(stats);

            // ترتيب أول 10 فقط في غرفة الفائز
            const sorted = Object.entries(stats)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 10);

            const winnerRoom = winner === player1.username ? player1.room : player2.room;
            const winnerSocket = roomSockets[winnerRoom];
            if (winnerSocket && winnerSocket.readyState === 1) {
                let msg = '🏆 ترتيب أول 10 فائزين بالنرد:\n';
                sorted.forEach(([name, count], i) => {
                    msg += `${i+1}. ${name} — ${count}\n`;
                });
                sendRoomMessage(winnerSocket, msg);
            }
        }
    }
}

module.exports = { handleDice };
