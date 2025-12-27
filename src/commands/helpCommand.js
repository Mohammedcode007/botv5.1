// commands/helpCommand.js
// ==========================
// 📘 Help Command System with pagination
// ==========================

const { sendRoomMessage } = require("../utils/fileUtils");

// In-memory storage for active help sessions
const activeHelpSessions = {}; // { username: { page: 1, expiresAt: timestamp } }

// Each page of help text
const helpPages = [
  `📘 **Help Menu (Page 1/3) - Room Control**
─────────────────────
.k or kick ➜ Kick a user  
.b or ban ➜ Ban a user  
.m or member ➜ Set as member  
.a or admin ➜ Set as admin  
.o or owner ➜ Promote to owner  
.n or none ➜ Remove all roles  
log@username ➜ Show all actions done on a user  
─────────────────────
Send ".nx" for next page.`,
  `🎮 **Help Menu (Page 2/3) - Games & Fun**
─────────────────────
[جوكر] ➜ Start Joker game  
.s ➜ Spin game  
─────────────────────
Send ".nx" for next page.`,
  `⚙️ **Help Menu (Page 3/3) - Settings & Info**
─────────────────────
welcome on/off ➜ Toggle welcome  
welcome_msg@message ➜ Change the welcome message  
💡 Use "$" in your message to insert the new user's name.  
Example: welcome_msg@أهلاً بك $ في الغرفة!  
radio on/off ➜ Toggle radio  
─────────────────────
Send ".nx" to restart help menu.`
];

// Send specific help page
function sendHelpPage(socket, username, page) {
  const totalPages = helpPages.length;
  if (page > totalPages) page = 1; // Loop back to start
  const message = helpPages[page - 1];
  sendRoomMessage(socket, message);
  activeHelpSessions[username] = {
    page,
    expiresAt: Date.now() + 60 * 1000 // Expires in 1 minute
  };
}

// Handle help and .nx commands
function handleHelpCommand(username, message, socket) {
  const lower = message.toLowerCase().trim();

  if (lower === "help") {
    sendHelpPage(socket, username, 1);
    return;
  }

  if (lower === ".nx") {
    const session = activeHelpSessions[username];
    if (!session) {
      sendRoomMessage(socket, `⌛ Your help session expired. Type "help" again.`);
      return;
    }

    if (Date.now() > session.expiresAt) {
      delete activeHelpSessions[username];
      sendRoomMessage(socket, `⌛ Your help session expired. Type "help" again.`);
      return;
    }

    sendHelpPage(socket, username, session.page + 1);
  }
}

module.exports = { handleHelpCommand };
