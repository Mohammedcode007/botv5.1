const fs = require("fs");
const path = require("path");
const { sendRoomMessage } = require("../utils/fileUtils");

// Paths
const roomsFile = path.join(__dirname, "../data/otherBots.json");
const logsFile = path.join(__dirname, "../data/roomLogs.json");

// ===============================
// Utility Functions
// ===============================
function loadRooms() {
  return JSON.parse(fs.readFileSync(roomsFile, "utf8"));
}

function saveRooms(data) {
  fs.writeFileSync(roomsFile, JSON.stringify(data, null, 2), "utf8");
}

function loadLogs() {
  if (!fs.existsSync(logsFile)) return [];
  return JSON.parse(fs.readFileSync(logsFile, "utf8"));
}

function saveLogs(data) {
  fs.writeFileSync(logsFile, JSON.stringify(data, null, 2), "utf8");
}

// ===============================
// Permission Check
// ===============================
// function hasControlPermission(room, username) {
//   const user = room.users.find(u => u.username === username);
//   return user && (user.role === "owner" || user.role === "admin" || username === room.master);
// }

function hasControlPermission(room, username) {
  const user = room.users.find(u => u.username === username);

  // ✅ الشرط الجديد: يكون ماستر أو أدمن من قائمة الغرفة أو صاحب صلاحية owner/admin
  return (
    username === room.master ||
    (Array.isArray(room.admins) && room.admins.includes(username)) ||
    (user && (user.role === "owner" || user.role === "admin"))
  );
}

// ===============================
// Logging System
// ===============================
function logAction(roomName, performer, target, action) {
  const logs = loadLogs();
  logs.push({
    room: roomName,
    performer,
    target,
    action,
    timestamp: new Date().toISOString()
  });
  saveLogs(logs);
}

// ===============================
// Execute Role Change / Kick / Ban
// ===============================
function executeRoleChange(room, targetUser, role, socket, commandType, performer) {
  const msg = {
    handler: "room_admin",
    id: "crom",
    type: commandType,
    room: room.roomName,
    t_username: targetUser,
    t_role: role
  };
  socket.send(JSON.stringify(msg));

  // Log the action
  logAction(room.roomName, performer, targetUser, `${commandType}:${role}`);

  sendRoomMessage(socket, `✅ ${targetUser} → ${commandType}:${role}`);
}

// ===============================
// Awaiting username system
// ===============================
const awaitingUsername = {}; // { username: { action: 'kick', room, socket } }

// ===============================
// Log pagination sessions
// ===============================
const logSessions = {}; // { username: { page, data, timer } }

// ===============================
// Command Handler
// ===============================
// function handleRoomControlCommand(username, roomName, message, socket) {
//   const rooms = loadRooms();
//   const room = rooms.find(r => r.roomName === roomName);
//   if (!room) return;

//   const lowerMsg = message.toLowerCase().trim();

//   // --- Log command (log@username) ---
//   if (lowerMsg.startsWith("log@")) {
//     const target = lowerMsg.split("@")[1];
//     if (!target) {
//       sendRoomMessage(socket, `⚠️ Missing username.`);
//       return;
//     }

//     const allLogs = loadLogs().filter(l => l.target === target && l.room === roomName);
//     if (allLogs.length === 0) {
//       sendRoomMessage(socket, `📭 No logs found for ${target}.`);
//       return;
//     }

//     logSessions[username] = {
//       page: 0,
//       data: allLogs,
//       timer: setTimeout(() => delete logSessions[username], 60000) // 1 minute
//     };

//     sendLogPage(username, socket);
//     return;
//   }

//   // --- Next page command (.nx) ---
//   if (lowerMsg === ".nx" && logSessions[username]) {
//     logSessions[username].page++;
//     sendLogPage(username, socket);
//     return;
//   }

//   // --- Permission check ---
//   if (!hasControlPermission(room, username)) {
//     sendRoomMessage(socket, `🚫 No permission.`);
//     return;
//   }

//   const actions = {
//     k: "kick",
//     kick: "kick",
//     b: "ban",
//     ban: "ban",
//     m: "member",
//     member: "member",
//     o: "owner",
//     owner: "owner",
//     a: "admin",
//     admin: "admin",
//     n: "none",
//     none: "none"
//   };

//   // If user typed command only, ask for username next
//   if (Object.keys(actions).includes(lowerMsg.replace(".", ""))) {
//     const actKey = lowerMsg.replace(".", "");
//     awaitingUsername[username] = { action: actions[actKey], room, socket };
//     sendRoomMessage(socket, `🧩 Send target username now.`);
//     return;
//   }

//   // Command formats: k@user, .kick user, .k user
// // يقبل: .k user , .k@user , k@user , kick user , kick@user
// const regex = /^(?:\.|\s)*(k|kick|b|ban|m|member|o|owner|a|admin|n|none)(?:[@\s]+)(.+)$/i;

// // const regex = /^(?:\.|\s)*(k|kick|b|ban|m|member|o|owner|n|none)\b[\s@]+(.+)$/i;
//   const match = lowerMsg.match(regex);

//   if (match) {
//     const actionKey = match[1].toLowerCase();
//     const targetUser = match[2].trim();
//     const action = actions[actionKey];
//     if (!targetUser) {
//       sendRoomMessage(socket, `⚠️ No target username.`);
//       return;
//     }
//     processAction(room, username, targetUser, action, socket);
//     return;
//   }

//   // Awaiting username from previous command
//   if (awaitingUsername[username]) {
//     const { action, room, socket: storedSocket } = awaitingUsername[username];
//     delete awaitingUsername[username];
//     const targetUser = message.trim();
//     processAction(room, username, targetUser, action, storedSocket);
//     return;
//   }
// }

function handleRoomControlCommand(username, roomName, message, socket) {


  const rooms = loadRooms();
  const room = rooms.find(r => r.roomName === roomName);


  if (!room) return;

  const lowerMsg = message.toLowerCase().trim();

  // ========================
  // LOG COMMAND
  // ========================
  if (lowerMsg.startsWith("log@")) {

    const target = lowerMsg.split("@")[1];

    if (!target) {
      sendRoomMessage(socket, `⚠️ Missing username.`);
      return;
    }

    const allLogs = loadLogs().filter(l => l.target === target && l.room === roomName);


    if (allLogs.length === 0) {
      sendRoomMessage(socket, `📭 No logs found for ${target}.`);
      return;
    }

    logSessions[username] = {
      page: 0,
      data: allLogs,
      timer: setTimeout(() => delete logSessions[username], 60000)
    };


    sendLogPage(username, socket);
    return;
  }

  // ========================
  // NEXT PAGE
  // ========================
  if (lowerMsg === ".nx" && logSessions[username]) {

    logSessions[username].page++;
    sendLogPage(username, socket);
    return;
  }

  // ========================
  // PERMISSION CHECK
  // ========================

  if (!hasControlPermission(room, username)) {

    sendRoomMessage(socket, `🚫 No permission.`);
    return;
  }


  const actions = {
    k: "kick",
    kick: "kick",
    b: "ban",
    ban: "ban",
    m: "member",
    member: "member",
    o: "owner",
    owner: "owner",
    a: "admin",
    admin: "admin",
    n: "none",
    none: "none"
  };

  // ========================
  // SHORT COMMAND ONLY (.k / .m / .ban)
  // ========================
  const shortKey = lowerMsg.replace(".", "");

  if (Object.keys(actions).includes(shortKey)) {

    awaitingUsername[username] = { action: actions[shortKey], room, socket };
    sendRoomMessage(socket, `🧩 Send target username now.`);
    return;
  }

  // ========================
  // COMBINED COMMANDS (k@user, .k user, kick@user)
  // ========================


  const regex = /^(?:\.|\s)*(k|kick|b|ban|m|member|o|owner|a|admin|n|none)(?:[@\s]+)(.+)$/i;
  const match = lowerMsg.match(regex);


  if (match) {
    const actionKey = match[1].toLowerCase();
    const targetUser = match[2].trim();
    const action = actions[actionKey];


    if (!targetUser) {
      sendRoomMessage(socket, `⚠️ No target username.`);
      return;
    }

    processAction(room, username, targetUser, action, socket);
    return;
  }

  // ========================
  // WAITING USERNAME
  // ========================

  if (awaitingUsername[username]) {

    const { action, room, socket: storedSocket } = awaitingUsername[username];
    delete awaitingUsername[username];

    const targetUser = message.trim();
    processAction(room, username, targetUser, action, storedSocket);
    return;
  }

}

// ===============================
// Helper: Process action types
// ===============================
function processAction(room, performer, targetUser, action, socket) {
  switch (action) {
    case "kick":
      executeRoleChange(room, targetUser, "none", socket, "kick", performer);
      break;
    case "ban":
      executeRoleChange(room, targetUser, "outcast", socket, "change_role", performer);
      break;
    case "member":
      executeRoleChange(room, targetUser, "member", socket, "change_role", performer);
      break;
    case "owner":
      executeRoleChange(room, targetUser, "owner", socket, "change_role", performer);
      break;
    case "admin":
      executeRoleChange(room, targetUser, "admin", socket, "change_role", performer);
      break;
    case "none":
      executeRoleChange(room, targetUser, "none", socket, "change_role", performer);
      break;
  }
}

// ===============================
// Helper: Send log page
// ===============================
function sendLogPage(username, socket) {
  const session = logSessions[username];
  if (!session) return;

  const pageSize = 5;
  const start = session.page * pageSize;
  const end = start + pageSize;
  const logs = session.data.slice(start, end);

  if (logs.length === 0) {
    sendRoomMessage(socket, `📭 No more logs.`);
    delete logSessions[username];
    return;
  }

  let msg = `📜 Logs (page ${session.page + 1}):\n`;
  logs.forEach(l => {
    msg += `🕒 ${new Date(l.timestamp).toLocaleTimeString()} — ${l.performer} ➜ ${l.action} (${l.target})\n`;
  });

  if (end < session.data.length) msg += `\n➡️ Send .nx for next page (1 min active).`;

  sendRoomMessage(socket, msg);
}

module.exports = { handleRoomControlCommand,logAction };
