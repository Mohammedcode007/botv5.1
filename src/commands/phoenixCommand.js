// commands/phoenixCommand.js
const fs = require('fs');
const path = require('path');
const { sendRoomMessage } = require('../utils/fileUtils');
const { getAllRoomSockets } = require('../bot/socketStore');

const usersFile = path.join(__dirname, '../data/users.json');
const phoenixStatsFile = path.join(__dirname, '../data/phoenixStats.json');

// =======================
// 📂 Data Management
// =======================
function loadUsers() {
  if (!fs.existsSync(usersFile)) return [];
  try { return JSON.parse(fs.readFileSync(usersFile, 'utf8')); } 
  catch { return []; }
}

function saveUsers(users) {
  fs.writeFileSync(usersFile, JSON.stringify(users, null, 2));
}

function loadPhoenixStats() {
  if (!fs.existsSync(phoenixStatsFile)) return {};
  try { return JSON.parse(fs.readFileSync(phoenixStatsFile, 'utf8')); } 
  catch { return {}; }
}

function savePhoenixStats(stats) {
  fs.writeFileSync(phoenixStatsFile, JSON.stringify(stats, null, 2));
}

// =======================
// 🔥 Global Phoenix State
// =======================
let phoenixAlive = false;
let phoenixKilledBy = null;
let phoenixRoomKilled = null;

// =======================
// 🔥 Phoenix Spawn
// =======================
function spawnPhoenix(ws) {
  const roomSockets = getAllRoomSockets();
  phoenixAlive = true;
  phoenixKilledBy = null;
  phoenixRoomKilled = null;

  for (const [roomName, socket] of Object.entries(roomSockets)) {
    if (socket && socket.readyState === 1) {
      sendRoomMessage(socket, `📣 🦅 Phoenix appeared! Type 'shot' or 'شوت' to catch it!`);
    }
  }

  console.log(`[PHOENIX] Phoenix appeared in all rooms`);
}

// =======================
// 🎯 Handle Shot Command
// =======================
function handleShotCommand(ws, data) {
  const { body, from, room } = data;

  if (body !== 'shot' && body !== 'شوت') return;

  if (!phoenixAlive) {
    sendRoomMessage(ws, `⚠️ Phoenix is not alive right now!`);
    return;
  }

  // أول شخص يصيد الفونيكس
  phoenixAlive = false;
  phoenixKilledBy = from;
  phoenixRoomKilled = room;

  // تحديث نقاط وصيد المستخدم
  const users = loadUsers();
  let user = users.find(u => u.username === from);
  if (!user) {
    user = { username: from, points: 0, phoenixCaught: 0, verified: true };
    users.push(user);
  }

  user.points = (user.points || 0) + 50000;
  user.phoenixCaught = (user.phoenixCaught || 0) + 1;
  saveUsers(users);

  // تحديث إحصائيات الفينيكس
  const stats = loadPhoenixStats();
  stats[from] = (stats[from] || 0) + 1;
  savePhoenixStats(stats);

  const roomSockets = getAllRoomSockets();

  // إرسال رسالة مختصرة في كل الغرف
  for (const [rName, socket] of Object.entries(roomSockets)) {
    if (socket && socket.readyState === 1) {
      sendRoomMessage(socket, `🏆 ${from} killed the Phoenix!`);
    }
  }

  // إرسال ترتيب أعلى 10 في الغرفة التي قتل فيها الفونيكس فقط
  const killedRoomSocket = roomSockets[phoenixRoomKilled];
  if (killedRoomSocket && killedRoomSocket.readyState === 1) {
    sendTop10(killedRoomSocket);
  }

}

// =======================
// 📋 Send Top 10
// =======================
function sendTop10(socket) {
  const stats = loadPhoenixStats();
  const sorted = Object.entries(stats)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);

  let msg = '🏆 Top 10 Phoenix Hunters:\n';
  sorted.forEach(([name, count], i) => {
    msg += `${i + 1}. ${name} — ${count}\n`;
  });

  if (socket && socket.readyState === 1) {
    sendRoomMessage(socket, msg);
  }
}

// =======================
// ⏱ Start Auto Phoenix Spawn Every 30 mins
// =======================
let phoenixSpawnerStarted = false;
function startPhoenixSpawner(ws) {
  if (phoenixSpawnerStarted) return;
  phoenixSpawnerStarted = true;

  spawnPhoenix(ws); // الجولة الأولى
  setInterval(() => spawnPhoenix(ws), 30 * 60 * 1000); // كل نصف ساعة
}

module.exports = { handleShotCommand, startPhoenixSpawner };
