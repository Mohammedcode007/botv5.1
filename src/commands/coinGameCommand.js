// // commands/coinGameCommand.js
// const fs = require('fs');
// const path = require('path');
// const { sendRoomMessage } = require('../utils/fileUtils');
// const { getAllRoomSockets } = require('../bot/socketStore');

// const coinStatsFile = path.join(__dirname, '../data/coinStats.json');
// const usersFile = path.join(__dirname, '../data/users.json');

// function loadStats() {
//     if (!fs.existsSync(coinStatsFile)) return {};
//     try { return JSON.parse(fs.readFileSync(coinStatsFile, 'utf8')); }
//     catch { return {}; }
// }
// function saveStats(stats) {
//     fs.writeFileSync(coinStatsFile, JSON.stringify(stats, null, 2));
// }

// function loadUsers() {
//     if (!fs.existsSync(usersFile)) return [];
//     try { return JSON.parse(fs.readFileSync(usersFile, 'utf8')); }
//     catch { return []; }
// }
// function saveUsers(users) {
//     fs.writeFileSync(usersFile, JSON.stringify(users, null, 2));
// }

// // ============================
// // ⚙️ متغيرات اللعبة
// // ============================
// let currentGame = null;
// let gameActive = false;

// // ============================
// // 🧩 بدء اللعبة في جميع الغرف
// // ============================
// function startCoinGame() {
//     if (gameActive) return; // لعبة جارية بالفعل

//     gameActive = true;
//     currentGame = { players: {}, startTime: Date.now() };

//     const msg = `🎮 بدأت لعبة ملك وكتابة!\nأول شخصين يكتبوا "ملك" أو "كتابة" يدخلوا.\nلازم واحد ملك والتاني كتابة.`;
//     const sockets = getAllRoomSockets();
//     for (const [roomName, socket] of Object.entries(sockets)) {
//         if (socket && socket.readyState === 1) {
//             sendRoomMessage(socket, msg);
//         }
//     }
//     console.log('[COIN GAME] بدأت اللعبة.');

//     // بعد دقيقتين تنتهي الجولة تلقائيًا لو لم يشارك أحد
//     setTimeout(() => {
//         if (gameActive) {
//             gameActive = false;
//             currentGame = null;
//             broadcastMessage('⌛ انتهت الجولة بدون فائز.');
//         }
//     }, 2 * 60 * 1000);
// }

// // ============================
// // 📤 إرسال رسالة إلى كل الغرف
// // ============================
// function broadcastMessage(message) {
//     const sockets = getAllRoomSockets();
//     for (const [roomName, socket] of Object.entries(sockets)) {
//         if (socket && socket.readyState === 1) {
//             sendRoomMessage(socket, message);
//         }
//     }
// }

// // ============================
// // 🎯 استقبال أوامر "ملك" و "كتابة"
// // ============================
// function handleCoinChoice(ws, data) {
//     if (!gameActive || !currentGame) return;
//     if (!data || !data.body || !data.from) return;

//     const username = data.from;
//     const choice = data.body.trim().toLowerCase();

//     if (choice !== 'ملك' && choice !== 'كتابة' && choice !== 'كتابه') return;

//     // إذا المستخدم دخل مسبقًا
//     if (currentGame.players[username]) return;

//     // تحقق من وجود نوع موجود مسبقًا
//     const hasKing = Object.values(currentGame.players).includes('ملك');
//     const hasTail = Object.values(currentGame.players).some(v => v === 'كتابة' || v === 'كتابه');

//     if ((choice === 'ملك' && hasKing) || ((choice === 'كتابة' || choice === 'كتابه') && hasTail)) {
//         sendRoomMessage(ws, `⚠️ ${username}، هذا الاختيار تم اختياره بالفعل.`);
//         return;
//     }

//     // أضف اللاعب
//     currentGame.players[username] = choice;
//     sendRoomMessage(ws, `✅ ${username} انضم بلقب "${choice}"`);

//     const playerNames = Object.keys(currentGame.players);
//     if (playerNames.length === 2) {
//         finishCoinGame(playerNames);
//     }
// }

// // ============================
// // 🏆 إنهاء اللعبة واختيار الفائز
// // ============================
// function finishCoinGame(playerNames) {
//     gameActive = false;

//     const [p1, p2] = playerNames;
//     const winner = Math.random() < 0.5 ? p1 : p2;
//     const loser = winner === p1 ? p2 : p1;

//     const stats = loadStats();
//     stats[winner] = (stats[winner] || 0) + 1;
//     saveStats(stats);

//     const users = loadUsers();
//     const winUser = users.find(u => u.username === winner);
//     if (winUser) {
//         winUser.points = (winUser.points || 0) + 10000;
//         saveUsers(users);
//     }

//     broadcastMessage(`👑 ${winner} فاز في لعبة ملك وكتابة ضد ${loser} 🎉 +10K نقاط!`);
//     console.log(`[COIN GAME] الفائز: ${winner}`);

//     currentGame = null;
// }

// // ============================
// // ⏱ تشغيل اللعبة تلقائيًا كل ربع ساعة
// // ============================
// let intervalStarted = false;
// function startAutoCoinGame() {
//     if (intervalStarted) return;
//     intervalStarted = true;

//     startCoinGame(); // أول مرة
//     setInterval(() => startCoinGame(), 15 * 60 * 1000); // كل ربع ساعة
// }

// module.exports = { handleCoinChoice, startAutoCoinGame };


const fs = require('fs');
const path = require('path');
const { sendRoomMessage } = require('../utils/fileUtils');
const { getAllRoomSockets } = require('../bot/socketStore');

const coinStatsFile = path.join(__dirname, '../data/coinStats.json');
const usersFile = path.join(__dirname, '../data/users.json');
const coinWinnersFile = path.join(__dirname, '../data/coinWinners.json');

// ============================
// 📦 تحميل / حفظ بيانات
// ============================
function loadJSON(file, fallback) {
    if (!fs.existsSync(file)) return fallback;
    try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
    catch { return fallback; }
}
function saveJSON(file, data) {
    fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

function loadStats() { return loadJSON(coinStatsFile, {}); }
function saveStats(stats) { saveJSON(coinStatsFile, stats); }

function loadUsers() { return loadJSON(usersFile, []); }
function saveUsers(users) { saveJSON(usersFile, users); }

function loadWinners() { return loadJSON(coinWinnersFile, []); }
function saveWinners(list) { saveJSON(coinWinnersFile, list); }

// ============================
// ⚙️ متغيرات اللعبة
// ============================
let currentGame = null;
let gameActive = false;

// ============================
// 🧩 بدء اللعبة في جميع الغرف
// ============================
function startCoinGame() {
    if (gameActive) return; // لعبة جارية بالفعل

    gameActive = true;
    currentGame = { players: {}, startTime: Date.now(), roomName: null };

    const msg = `🎮 بدأت لعبة ملك وكتابة!\nأول شخصين يكتبوا "ملك" أو "كتابة" يدخلوا.\nلازم واحد ملك والتاني كتابة.`;
    const sockets = getAllRoomSockets();
    for (const [roomName, socket] of Object.entries(sockets)) {
        if (socket && socket.readyState === 1) {
            sendRoomMessage(socket, msg);
        }
    }
    console.log('[COIN GAME] بدأت اللعبة.');

    // بعد دقيقتين تنتهي الجولة تلقائيًا لو لم يشارك أحد
    setTimeout(() => {
        if (gameActive) {
            gameActive = false;
            currentGame = null;
            broadcastMessage('⌛ انتهت الجولة بدون فائز.');
        }
    }, 2 * 60 * 1000);
}

// ============================
// 📤 إرسال رسالة إلى كل الغرف
// ============================
function broadcastMessage(message) {
    const sockets = getAllRoomSockets();
    for (const [roomName, socket] of Object.entries(sockets)) {
        if (socket && socket.readyState === 1) {
            sendRoomMessage(socket, message);
        }
    }
}

// ============================
// 🎯 استقبال أوامر "ملك" و "كتابة"
// ============================
function handleCoinChoice(ws, data) {
    if (!gameActive || !currentGame) return;
    if (!data || !data.body || !data.from || !data.room) return;

    const username = data.from;
    const roomName = data.room;
    const choice = data.body.trim().toLowerCase();

    if (choice !== 'ملك' && choice !== 'كتابة' && choice !== 'كتابه') return;

    // لو أول دخول يتم تحديد الغرفة الأساسية للجولة
    if (!currentGame.roomName) currentGame.roomName = roomName;

    // فقط الغرفة اللي بدأت فيها الجولة هي المسموح لها
    if (currentGame.roomName !== roomName) return;

    if (currentGame.players[username]) return; // دخل مسبقًا

    // تحقق من وجود نوع موجود مسبقًا
    const hasKing = Object.values(currentGame.players).includes('ملك');
    const hasTail = Object.values(currentGame.players).some(v => v === 'كتابة' || v === 'كتابه');

    if ((choice === 'ملك' && hasKing) || ((choice === 'كتابة' || choice === 'كتابه') && hasTail)) {
        sendRoomMessage(ws, `⚠️ ${username}، هذا الاختيار تم اختياره بالفعل.`);
        return;
    }

    currentGame.players[username] = choice;
    sendRoomMessage(ws, `✅ ${username} انضم بلقب "${choice}"`);

    const playerNames = Object.keys(currentGame.players);
    if (playerNames.length === 2) {
        finishCoinGame(playerNames, roomName);
    }
}

// ============================
// 🏆 إنهاء اللعبة واختيار الفائز
// ============================
function finishCoinGame(playerNames, roomName) {
    gameActive = false;

    const [p1, p2] = playerNames;
    const winner = Math.random() < 0.5 ? p1 : p2;
    const loser = winner === p1 ? p2 : p1;

    // ✅ تحديث الإحصائيات العامة
    const stats = loadStats();
    stats[winner] = (stats[winner] || 0) + 1;
    saveStats(stats);

    // ✅ تحديث نقاط المستخدم
    const users = loadUsers();
    const winUser = users.find(u => u.username === winner);
    if (winUser) {
        winUser.points = (winUser.points || 0) + 10000;
        saveUsers(users);
    }

    // ✅ حفظ الفائز في ملف خاص
    const winners = loadWinners();
    winners.push({
        username: winner,
        room: roomName,
        date: new Date().toISOString()
    });
    saveWinners(winners);

    // ✅ ترتيب أول 10 فائزين في نفس الغرفة
    const topWinners = winners
        .filter(w => w.room === roomName)
        .reduce((acc, w) => {
            acc[w.username] = (acc[w.username] || 0) + 1;
            return acc;
        }, {});
    const sorted = Object.entries(topWinners)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10);

    // ✅ بناء الرسالة
    let rankingMsg = `👑 ${winner} فاز في لعبة ملك وكتابة ضد ${loser} 🎉 +10K نقاط!\n\n🏅 ترتيب أفضل 10 فائزين في هذه الغرفة:\n`;
    sorted.forEach(([name, wins], i) => {
        rankingMsg += `${i + 1}. ${name} — ${wins} فوز\n`;
    });

    // ✅ إرسال الرسالة في الغرفة فقط
    const sockets = getAllRoomSockets();
    const socket = sockets[roomName];
    if (socket && socket.readyState === 1) {
        sendRoomMessage(socket, rankingMsg);
    }

    console.log(`[COIN GAME] الفائز: ${winner} في الغرفة: ${roomName}`);
    currentGame = null;
}

// ============================
// ⏱ تشغيل اللعبة تلقائيًا كل ربع ساعة
// ============================
let intervalStarted = false;
function startAutoCoinGame() {
    if (intervalStarted) return;
    intervalStarted = true;

    startCoinGame(); // أول مرة
    setInterval(() => startCoinGame(), 15 * 60 * 1000); // كل ربع ساعة
}

module.exports = { handleCoinChoice, startAutoCoinGame };
