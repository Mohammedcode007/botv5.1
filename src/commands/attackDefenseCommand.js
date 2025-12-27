// commands/attackDefenseCommand.js
const fs = require('fs');
const path = require('path');
const { sendRoomMessage } = require('../utils/fileUtils');
const { getAllRoomSockets } = require('../bot/socketStore');

const usersFile = path.join(__dirname, '../data/users.json');
const teamStatsFile = path.join(__dirname, '../data/teamStats.json');
const userRoomsFile = path.join(__dirname, '../data/userRooms.json');

function loadUsers() {
    if (!fs.existsSync(usersFile)) return [];
    try { return JSON.parse(fs.readFileSync(usersFile, 'utf8')); }
    catch { return []; }
}
function saveUsers(users) {
    fs.writeFileSync(usersFile, JSON.stringify(users, null, 2));
}

function loadStats() {
    if (!fs.existsSync(teamStatsFile)) return {};
    try { return JSON.parse(fs.readFileSync(teamStatsFile, 'utf8')); }
    catch { return {}; }
}
function saveStats(stats) {
    fs.writeFileSync(teamStatsFile, JSON.stringify(stats, null, 2));
}

function loadUserRooms() {
    if (!fs.existsSync(userRoomsFile)) return {};
    try { return JSON.parse(fs.readFileSync(userRoomsFile, 'utf8')); }
    catch { return {}; }
}
function saveUserRooms(data) {
    fs.writeFileSync(userRoomsFile, JSON.stringify(data, null, 2));
}

let currentGame = null;
let gameActive = false;
let reminderTimeout = null;
let gameTimeout = null;

function startAttackDefenseGame() {
    if (gameActive) return;
    gameActive = true;

    currentGame = {
        attack: {},
        defense: {},
        startTime: Date.now()
    };

    broadcastMessage(`⚔️ بدأت لعبة الهجوم والدفاع!\nاكتب "هجوم" أو "دفاع" للانضمام.\nالحد الأقصى لكل فريق 2 لاعبين.`);

    reminderTimeout = setTimeout(() => {
        if (gameActive) {
            const attackRemaining = 2 - Object.keys(currentGame.attack).length;
            const defenseRemaining = 2 - Object.keys(currentGame.defense).length;
            if (attackRemaining > 0 || defenseRemaining > 0) {
                broadcastMessage(`⌛ لا زال هناك لاعبين ناقصين! فريق الهجوم يحتاج ${attackRemaining}، وفريق الدفاع يحتاج ${defenseRemaining}. أسرعوا للانضمام خلال الدقائق القادمة!`);
            }
        }
    }, 10 * 60 * 1000);

    gameTimeout = setTimeout(() => {
        if (gameActive) {
            gameActive = false;
            broadcastMessage('⏱ انتهت الجولة بعد 20 دقيقة، لم يكتمل الفريقان أو انتهت اللعبة.');
            currentGame = null;
        }
    }, 20 * 60 * 1000);
}

function broadcastMessage(message) {
    const sockets = getAllRoomSockets();
    for (const [roomName, socket] of Object.entries(sockets)) {
        if (socket && socket.readyState === 1) {
            sendRoomMessage(socket, message);
        }
    }
}

function handlePlayerChoice(ws, data) {
    if (!gameActive || !currentGame) return;
    if (!data || !data.body || !data.from || !data.room) return;

    const username = data.from;
    const choice = data.body.trim().toLowerCase();
    const room = data.room;

    if (choice !== 'هجوم' && choice !== 'دفاع') return;

    const users = loadUsers();
    const user = users.find(u => u.username === username);

    if (!user || !user.verified) {
        sendRoomMessage(ws, `⚠️ ${username} غير موثق، تواصل مع الإدارة.`);
        return;
    }

    // تسجيل الغرفة التي انضم إليها المستخدم
    const userRooms = loadUserRooms();
    if (!userRooms[username]) userRooms[username] = [];
    if (!userRooms[username].includes(room)) {
        userRooms[username].push(room);
        saveUserRooms(userRooms);

        // إعلام الغرف الأخرى التي بها مستخدمون سابقون بوجود عضو جديد
    // إعلام الغرف الأخرى التي بها مستخدمون سابقون بوجود عضو جديد
const sockets = getAllRoomSockets();
const notifiedRooms = new Set(); // لتجنب تكرار الإرسال في نفس الغرفة

Object.keys(userRooms).forEach(u => {
    if (u === username) return;
    userRooms[u].forEach(r => {
        if (notifiedRooms.has(r)) return; // لو الغرفة تم إعلامها بالفعل نتخطاها
        notifiedRooms.add(r);

        const socket = sockets[r];
        if (socket && socket.readyState === 1) {
            sendRoomMessage(socket, `📢 ${username} انضم للعبة!`);
        }
    });
});

    }

    // التحقق من الفريقين
    if (currentGame.attack[username] || currentGame.defense[username]) {
        sendRoomMessage(ws, `⚠️ ${username}، أنت بالفعل في فريق ${currentGame.attack[username] ? 'الهجوم' : 'الدفاع'}`);
        return;
    }

    // إضافة اللاعب للفريق المناسب أو إعلامه إذا الفريق مكتمل
    if (choice === 'هجوم') {
        if (Object.keys(currentGame.attack).length >= 2) {
            const availableDefense = 2 - Object.keys(currentGame.defense).length;
            const defenseMembers = Object.keys(currentGame.defense).join(', ') || 'فارغ';
            sendRoomMessage(ws, `⚠️ فريق الهجوم مكتمل. يمكنك الانضمام لفريق الدفاع (${availableDefense} مقاعد متاحة) الأعضاء: ${defenseMembers}`);
            return;
        }
        currentGame.attack[username] = true;
    } else {
        if (Object.keys(currentGame.defense).length >= 2) {
            const availableAttack = 2 - Object.keys(currentGame.attack).length;
            const attackMembers = Object.keys(currentGame.attack).join(', ') || 'فارغ';
            sendRoomMessage(ws, `⚠️ فريق الدفاع مكتمل. يمكنك الانضمام لفريق الهجوم (${availableAttack} مقاعد متاحة) الأعضاء: ${attackMembers}`);
            return;
        }
        currentGame.defense[username] = true;
    }

    const teamMembers = choice === 'هجوم' ? Object.keys(currentGame.attack) : Object.keys(currentGame.defense);
    sendRoomMessage(ws, `✅ ${username} انضم لفريق "${choice}"\nالأعضاء الحاليون: ${teamMembers.join(', ')}`);

    // تحقق إذا اكتمل الفريقان
    if (Object.keys(currentGame.attack).length === 2 && Object.keys(currentGame.defense).length === 2) {
        finishGame();
    }
}

function finishGame() {
    gameActive = false;

    if (reminderTimeout) clearTimeout(reminderTimeout);
    if (gameTimeout) clearTimeout(gameTimeout);

    const attackTeam = Object.keys(currentGame.attack);
    const defenseTeam = Object.keys(currentGame.defense);

    const teamNames = ['النسور', 'الذئاب', 'الأسود', 'الصقور', 'الصقور الحمراء'];
    const attackName = teamNames[Math.floor(Math.random() * teamNames.length)];
    let defenseName = teamNames[Math.floor(Math.random() * teamNames.length)];
    while (defenseName === attackName) {
        defenseName = teamNames[Math.floor(Math.random() * teamNames.length)];
    }

    const winnerTeam = Math.random() < 0.5 ? attackTeam : defenseTeam;
    const winnerName = winnerTeam === attackTeam ? attackName : defenseName;

    const stats = loadStats();
    winnerTeam.forEach(user => {
        stats[user] = (stats[user] || 0) + 1;
    });
    saveStats(stats);

    const users = loadUsers();
    winnerTeam.forEach(user => {
        const u = users.find(x => x.username === user);
        if (u) u.points = (u.points || 0) + 10000;
    });
    saveUsers(users);

    broadcastMessage(`🏆 الفريق الفائز: ${winnerName}\nالأعضاء: ${winnerTeam.join(', ')}\nكل واحد حصل على +10K نقاط!`);

    currentGame = null;
}

let intervalStarted = false;
function startAutoAttackDefenseGame() {
    if (intervalStarted) return;
    intervalStarted = true;

    startAttackDefenseGame();
    setInterval(() => startAttackDefenseGame(), 20 * 60 * 1000);
}

module.exports = { handlePlayerChoice, startAutoAttackDefenseGame };
