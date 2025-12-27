
const fs = require('fs');
const path = require('path');
const { sendRoomMessage } = require('../utils/fileUtils');

/* ==========================================================
   🗂️ Storage Files
========================================================== */
const usersFile = path.join(__dirname, '../data/users.json');
const cooldownFile = path.join(__dirname, '../data/jokerCooldown.json');

/* ==========================================================
   🖼️ Image Message Creator
========================================================== */
const createMainImageMessage = (roomName, imageURL) => ({
    handler: 'room_message',
    id: 'TclBVHgBzPGTMRTNpgWV',
    type: 'image',
    room: roomName,
    url: imageURL,
    length: '',
    body: ''
});

/* ==========================================================
   💾 Data Loaders & Savers
========================================================== */
function loadUsers() {
    if (!fs.existsSync(usersFile)) return [];
    try {
        return JSON.parse(fs.readFileSync(usersFile, 'utf8'));
    } catch {
        return [];
    }
}

function saveUsers(users) {
    fs.writeFileSync(usersFile, JSON.stringify(users, null, 2));
}

function loadCooldowns() {
    if (!fs.existsSync(cooldownFile)) return {};
    try {
        return JSON.parse(fs.readFileSync(cooldownFile, 'utf8'));
    } catch {
        return {};
    }
}

function saveCooldowns(cooldowns) {
    fs.writeFileSync(cooldownFile, JSON.stringify(cooldowns, null, 2));
}

/* ==========================================================
   ⚙️ Game Configuration
========================================================== */
const chooseImage = 'https://i.pinimg.com/1200x/4c/67/2d/4c672d098ee6fd16e70ba460c1910aca.jpg'; // "Choose 1, 2, or 3" image
const jokerImage = 'https://i.pinimg.com/736x/3d/11/f6/3d11f69213074c97133072b7d986ff45.jpg'; // Joker image

const activePlayers = {}; // { username: roomName }
let activeRoom = null;    // Only one active room at a time

/* ==========================================================
   🎯 Main Joker Game Handler
========================================================== */
function handleJokerCommand(ws, data) {
    try {
        if (!data || !data.body || !data.from || !data.room) return;

        const message = data.body.trim();
        const username = data.from;
        const roomName = data.room;

        // Load users and cooldown data
        const users = loadUsers();
        const cooldowns = loadCooldowns();

        // Find user record
        const user = users.find(u => u.username === username);

        if (!user) {
            sendRoomMessage(ws, `❌ ${username}, you are not registered in the system.`);
            return;
        }

        // Only verified users can play
        if (!user.verified) {
            sendRoomMessage(ws, `⚠️ ${username}, you must be verified to play the Joker game.`);
            return;
        }

        const now = Date.now();
        const lastPlay = cooldowns[username] || 0;
        const cooldown = 15 * 60 * 1000; // 15 minutes

        /* ======================================================
           🃏 Start Game with "joker" Command
        ======================================================= */
        if (message.toLowerCase() === 'joker' || message === 'جوكر') {
            // If no room is active, assign the current one
            if (!activeRoom) activeRoom = roomName;

            // Ignore if another room is already active
            if (roomName !== activeRoom) return;

            // Check cooldown
            if (now - lastPlay < cooldown) {
                const remaining = Math.ceil((cooldown - (now - lastPlay)) / 60000);
                sendRoomMessage(ws, `⏳ ${username}, you can play again in ${remaining} minute(s).`);
                return;
            }

            // Register player and update cooldown
            activePlayers[username] = roomName;
            cooldowns[username] = now;
            saveCooldowns(cooldowns);

            // Send choice image and prompt
            ws.send(JSON.stringify(createMainImageMessage(roomName, chooseImage)));
const options = ['4️⃣', '5️⃣', '6️⃣'];
sendRoomMessage(ws, `🎭 ${username}, pick a number: ${options.join(' - ')}`);


            console.log(`[JOKER] 🎮 ${username} started the game in ${roomName}`);
            return;
        }

        /* ======================================================
           🔢 Handle Number Selection (1, 2, or 3)
        ======================================================= */
        if (['4', '5', '6'].includes(message)) {
            if (activeRoom !== roomName) return;
            if (!activePlayers[username]) return;

            const correct = Math.floor(Math.random() * 3) + 1;

            if (parseInt(message) === correct) {
                // ✅ User wins
                ws.send(JSON.stringify(createMainImageMessage(roomName, jokerImage)));

                const reward = 500;
                user.points = (user.points || 0) + reward;
                saveUsers(users);

                sendRoomMessage(ws, `🎉 ${username} guessed correctly (${correct})! 👑 You won the Joker and earned +${reward} points (total: ${user.points}).`);
            } else {
                // ❌ Wrong guess
                sendRoomMessage(ws, `💀 ${username} chose ${message}, but the correct number was ${correct}. Try again next time.`);
            }

            delete activePlayers[username];
        }

        /* ======================================================
           🧹 Clean Up After Game Ends
        ======================================================= */
        if (Object.keys(activePlayers).length === 0) {
            activeRoom = null;
            console.log(`[JOKER] 🧹 Game ended and state cleared.`);
        }

    } catch (err) {
        console.error('[JOKER] ❌ Error while running the game:', err.message);
    }
}

/* ==========================================================
   📤 Export
========================================================== */
module.exports = { handleJokerCommand };
