// commands/spinCommand.js
const fs = require('fs');
const path = require('path');
const { sendRoomMessage } = require('../utils/fileUtils');

const usersFile = path.join(__dirname, '../data/users.json');
const cooldownFile = path.join(__dirname, '../data/spinCooldown.json');

/* ==========================================================
   📂 Data Management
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
   ⚙️ Admin Action (Kick)
========================================================== */
function kickUser(room, targetUser, socket) {
    const msg = {
        handler: 'room_admin',
        id: 'crom',
        type: 'kick',
        room,
        t_username: targetUser,
        t_role: 'none'
    };
    socket.send(JSON.stringify(msg));
}

/* ==========================================================
   🎯 Reward Options
========================================================== */
const rewards = [
    { type: 'points', value: 50, text: '🎯 50 Points' },
    { type: 'points', value: 100, text: '💎 100 Points' },
    { type: 'points', value: 200, text: '🔥 200 Points' },
    { type: 'points', value: 500, text: '💰 500 Points' },
    { type: 'points', value: 1000, text: '🏆 1000 Points' },
    { type: 'points', value: 2000, text: '💎💎 2000 Points' },
    { type: 'points', value: 5000, text: '💎💎💎 5000 Points' },
    { type: 'item', value: '🍰 Cake', text: '🍰 Cake' },
    { type: 'item', value: '🎁 Special Gift', text: '🎁 Special Gift' },
    { type: 'item', value: '🥤 Energy Drink', text: '🥤 Energy Drink' },
    { type: 'item', value: '⚡ Speed Boost', text: '⚡ Speed Boost' },
    { type: 'item', value: '🪄 Magic Wand', text: '🪄 Magic Wand' },
    { type: 'kick', text: '💣 KICK from the room!' },
    { type: 'shield', mode: 'protect', text: '🛡️ Bomb Protection Shield' },
    { type: 'shield', mode: 'reflect', text: '🔄 Bomb Reflect Shield' },
];


/* ==========================================================
   🌀 Spin Command Handler (.s)
========================================================== */
function handleSpinCommand(ws, data) {
    try {
        if (!data || !data.body || !data.from) return;
        const message = data.body.trim();
        if (message !== '.s') return;

        const username = data.from;
        const roomName = data.room;


        const users = loadUsers();
        const cooldowns = loadCooldowns();
        const userIndex = users.findIndex(u => u.username === username);

        if (userIndex === -1) {
            sendRoomMessage(ws, `❌ ${username}, you are not registered.`);
            return;
        }

        const user = users[userIndex];
        if (!user.verified) {
            sendRoomMessage(ws, `⚠️ ${username}, this feature is for verified users only.`);
            return;
        }

        const now = Date.now();
        const lastSpin = cooldowns[username] || 0;
        const cooldown = 15 * 60 * 1000; // 15 minutes

        if (now - lastSpin < cooldown) {
            const remaining = Math.ceil((cooldown - (now - lastSpin)) / 60000);
            sendRoomMessage(ws, `⏳ You can spin again in ${remaining} minutes.`);
            return;
        }

        // 🎁 Random Reward
        const reward = rewards[Math.floor(Math.random() * rewards.length)];

        if (reward.type === 'points') {
            user.points = (user.points || 0) + reward.value;
            saveUsers(users);
            sendRoomMessage(ws, `🎉 ${username} won ${reward.text}! (Total: ${user.points} points)`);
        } 
        else if (reward.type === 'item') {
            sendRoomMessage(ws, `🎁 ${username} received ${reward.value}!`);
        } 
        else if (reward.type === 'kick') {
            sendRoomMessage(ws, `💣 ${username} triggered bad luck and got kicked!`);
            kickUser(roomName, username, ws);
        } 
        else if (reward.type === 'shield') {
            if (reward.mode === 'protect') {
                user.bombShieldCount = (user.bombShieldCount || 0) + 1;
                saveUsers(users);
                sendRoomMessage(ws, `🎖️ ${username} won a 🛡️ Bomb Protection Shield! (Now: ${user.bombShieldCount})`);
            } else if (reward.mode === 'reflect') {
                user.bombReflectCount = (user.bombReflectCount || 0) + 1;
                saveUsers(users);
                sendRoomMessage(ws, `🎖️ ${username} won a 🔄 Bomb Reflect Shield! (Now: ${user.bombReflectCount})`);
            }
        }

        cooldowns[username] = now;
        saveCooldowns(cooldowns);

    } catch (err) {
        console.error('[SPIN] ❌ Error:', err.message);
    }
}

/* ==========================================================
   📊 .iv Command - View Shield Inventory
========================================================== */
function handleInventoryCommand(ws, data) {
    try {
        if (!data || !data.body || !data.from) return;
        const message = data.body.trim();
        if (message !== '.iv') return;
console.log('77777777777');

        const username = data.from;
        const users = loadUsers();
        const user = users.find(u => u.username === username);

        if (!user) {
            sendRoomMessage(ws, `❌ ${username}, you are not registered.`);
            return;
        }

        const shieldCount = user.bombShieldCount || 0;
        const reflectCount = user.bombReflectCount || 0;

        sendRoomMessage(ws, `🧾 ${username}'s Inventory:\n🛡️ Protection Shields: ${shieldCount}\n🔄 Reflect Shields: ${reflectCount}`);
        console.log(`[SPIN] 📊 Inventory viewed by ${username}`);
    } catch (err) {
        console.error('[SPIN] ❌ Error in inventory command:', err.message);
    }
}

module.exports = { handleSpinCommand, handleInventoryCommand };
