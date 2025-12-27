const fs = require('fs');
const path = require('path');
const { sendRoomMessage } = require('../utils/fileUtils');
const { getAllRoomSockets } = require('../bot/socketStore');

const statsFile = path.join(__dirname, '../data/swordShieldStats.json');
const cooldownFile = path.join(__dirname, '../data/swordShieldCooldown.json');
const bannedFilePath = path.join(__dirname, '../data/banned.json');

function loadBanned() {
    if (!fs.existsSync(bannedFilePath)) return [];
    try { return JSON.parse(fs.readFileSync(bannedFilePath, 'utf8')); }
    catch { return []; }
}

// ===============
// 📂 Data
// ===============
function loadStats() {
    if (!fs.existsSync(statsFile)) return {};
    try { return JSON.parse(fs.readFileSync(statsFile, 'utf8')); }
    catch { return {}; }
}
function saveStats(stats) {
    fs.writeFileSync(statsFile, JSON.stringify(stats, null, 2));
}

function loadCooldowns() {
    if (!fs.existsSync(cooldownFile)) return {};
    try { return JSON.parse(fs.readFileSync(cooldownFile, 'utf8')); }
    catch { return {}; }
}
function saveCooldowns(cooldowns) {
    fs.writeFileSync(cooldownFile, JSON.stringify(cooldowns, null, 2));
}

// ===============
// 🧑‍🤝‍🧑 Waiting players
// ===============
let waitingPlayers = []; // { username, room, choice }

// ===============
// ⚔️ Handle Sword & Shield Game
// ===============
// ===============================
// ⚔️ Handle Sword & Shield Game
// ===============================
function handleSwordShield(ws, data) {
    if (!data || !data.from || !data.room) return;

    const username = data.from;
    const room = data.room;
    const msg = data.body?.trim();

    const banned = loadBanned();
    if (banned.includes(username)) {
        sendRoomMessage(ws, `❌ ${username}, لا يمكنك لعب السيف والدرع لأنك محظور.`);
        return;
    }

    if (!["سيف", "درع"].includes(msg)) return;

    // ===============================
    // ✅ منع اللاعب من الانضمام مرتين
    // ===============================
    const alreadyJoined = waitingPlayers.some(p => p.username === username);
    if (alreadyJoined) {
        sendRoomMessage(ws, `⚠️ ${username}, أنت بالفعل في الجولة الحالية! لا يمكنك الانضمام مرة أخرى.`);
        return;
    }

    const cooldowns = loadCooldowns();
    const stats = loadStats();

    const now = Date.now();
    const lastPlayed = cooldowns[username] || 0;
    const cooldown = 30 * 60 * 1000; // نصف ساعة

    if (now - lastPlayed < cooldown) {
        const remaining = Math.ceil((cooldown - (now - lastPlayed)) / 1000);
        sendRoomMessage(ws, `⏱ ${username}, انتظر ${remaining}s قبل اللعب مرة أخرى.`);
        return;
    }

    // إشعار جميع الغرف
    const roomSockets = getAllRoomSockets();
    for (const [rName, socket] of Object.entries(roomSockets)) {
        if (socket && socket.readyState === 1) {
            sendRoomMessage(socket, `⚔️ ${username} بدأ لعبة السيف والدرع! أرسل "سيف" أو "درع" للانضمام!`);
        }
    }

    // إضافة اللاعب للقائمة
    waitingPlayers.push({ username, room, choice: msg });

    if (waitingPlayers.length >= 2) {
        const p1 = waitingPlayers.shift();
        const p2 = waitingPlayers.shift();

        let winner = null;

        if (p1.choice !== p2.choice) {
            if (p1.choice === "سيف" && p2.choice === "درع") winner = p2.username;
            else if (p1.choice === "درع" && p2.choice === "سيف") winner = p1.username;
        }

        // تحديث الكولداون
        cooldowns[p1.username] = now;
        cooldowns[p2.username] = now;
        saveCooldowns(cooldowns);

        // إرسال النتيجة لكل غرفة
        [p1.room, p2.room].forEach(r => {
            const socket = roomSockets[r];
            if (!socket || socket.readyState !== 1) return;

            if (!winner) {
                sendRoomMessage(socket, `⚔️ ${p1.username}(${p1.choice}) vs ${p2.username}(${p2.choice}) — تعادل!`);
            } else {
                sendRoomMessage(socket, `🎉 ${winner} فاز في لعبة السيف والدرع!`);
            }
        });

        // تحديث الإحصائيات
        if (winner) {
            stats[winner] = (stats[winner] || 0) + 1;
            saveStats(stats);

            const sorted = Object.entries(stats)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 10);

            const winnerRoom = winner === p1.username ? p1.room : p2.room;
            const winnerSocket = roomSockets[winnerRoom];

            if (winnerSocket && winnerSocket.readyState === 1) {
                let msg = '🏆 ترتيب أول 10 فائزين في السيف والدرع:\n';
                sorted.forEach(([name, count], i) => {
                    msg += `${i + 1}. ${name} — ${count}\n`;
                });
                sendRoomMessage(winnerSocket, msg);
            }
        }
    }
}


module.exports = { handleSwordShield };
