// // commands/userCommands.js
// const { sendRoomMessage } = require('../utils/fileUtils');
// const fs = require('fs');
// const path = require('path');
// const WebSocket = require('ws');

// const usersFilePath = path.join(__dirname, '../data/users.json');
// const adminsFilePath = path.join(__dirname, '../data/botAdmins.json');

// // 🔹 Load users
// function loadUsers() {
//     if (!fs.existsSync(usersFilePath)) return [];
//     try {
//         return JSON.parse(fs.readFileSync(usersFilePath, 'utf8'));
//     } catch {
//         return [];
//     }
// }

// // 🔹 Save users
// function saveUsers(users) {
//     fs.writeFileSync(usersFilePath, JSON.stringify(users, null, 2));
// }

// // 🔹 Load bot admins
// function loadBotAdmins() {
//     if (!fs.existsSync(adminsFilePath)) return [];
//     try {
//         return JSON.parse(fs.readFileSync(adminsFilePath, 'utf8'));
//     } catch {
//         return [];
//     }
// }

// // 🔹 Add or update user
// function addUser(username) {
//     const users = loadUsers();
//     if (users.some(u => u.username === username)) return false;
//     users.push({ username, verified: false, points: 0 });
//     saveUsers(users);
//     return true;
// }

// function setVerified(username, value) {
//     const users = loadUsers();
//     let user = users.find(u => u.username === username);
//     if (!user) {
//         users.push({
//             username,
//             verified: !!value,
//             points: 0,
//             searchEnabled: false,
//             profileSearchEnabled: false,
//             searchCount: 0,
//             profileSearchCount: 0,
//              bombShieldCount: 0,     // 🛡️ عدد مرات الحماية من القنبلة
//     bombReflectCount: 0  
//         });
//         saveUsers(users);
//         return true;
//     }
//     user.verified = !!value;
//     saveUsers(users);
//     return true;
// }

// function addPoints(username, amount) {
//     const users = loadUsers();
//     const user = users.find(u => u.username === username);
//     if (!user) return false;
//     user.points += Number(amount) || 0;
//     saveUsers(users);
//     return true;
// }

// function getUser(username) {
//     const users = loadUsers();
//     return users.find(u => u.username === username) || null;
// }

// // 🔹 Send private message
// function sendPrivate(socket, to, text) {
//     if (socket.readyState === WebSocket.OPEN) {
//         const msg = {
//             handler: 'chat_message',
//             id: 'e4e72b1f-46f5-4156-b04e-ebdb84a2c1c2',
//             to,
//             body: text,
//             type: 'text',
//         };
//         socket.send(JSON.stringify(msg));
//     }
// }



// // 🔹 Handle user commands (تعديل موجود)
// function handleUserCommands(ws, data) {
//     if (!data || data.handler !== 'room_event') return;

//     const bodyOriginal = (data.body || '').trim();
//     const body = bodyOriginal.toLowerCase();
//     const fromUser = data.from;

//     const admins = loadBotAdmins();
//     const botData = admins[0] || { master: '', admins: [] };
//     const allowedUsers = [botData.master, ...(botData.admins || [])];

//     // Only master/admin can verify/unverify users
//     if (body.startsWith('ver@') || body.startsWith('unver@')) {
//         const username = bodyOriginal.split('@')[1]?.trim();
//         if (!username) {
//             sendRoomMessage(ws, `⚠️ Usage: ${body.startsWith('ver@') ? 'ver@username' : 'unver@username'}`);
//             return;
//         }

//         if (!allowedUsers.includes(fromUser)) {
//             sendRoomMessage(ws, `⚠️ Only the master or bot admins can ${body.startsWith('ver@') ? 'verify' : 'unverify'} users.`);
//             return;
//         }

//         const user = getUser(username);
//         if (body.startsWith('ver@')) {
//             if (user && user.verified) {
//                 sendRoomMessage(ws, `⚠️ User ${username} is already verified.`);
//                 return;
//             }
//             setVerified(username, true);
//             sendRoomMessage(ws, `✅ User ${username} has been successfully verified.`);
//             sendPrivate(ws, username, `✅ You have been verified by ${fromUser}.`);
//         } else {
//             if (!user || !user.verified) {
//                 sendRoomMessage(ws, `⚠️ User ${username} is not verified.`);
//                 return;
//             }
//             setVerified(username, false);
//             sendRoomMessage(ws, `✅ Verification for user ${username} has been removed.`);
//             sendPrivate(ws, username, `⚠️ Your verification has been removed by ${fromUser}.`);
//         }
//         return;
//     }

//     // Points command
//     if (body.startsWith('points@')) {
//         const parts = bodyOriginal.split('@');
//         const username = parts[1]?.trim();
//         const amount = Number(parts[2]) || 0;
//         if (!username) {
//             sendRoomMessage(ws, `⚠️ Usage: points@username@amount`);
//             return;
//         }
//         if (addPoints(username, amount)) {
//             sendRoomMessage(ws, `✅ ${amount} points have been added to user ${username}.`);
//         } else {
//             sendRoomMessage(ws, `⚠️ User ${username} does not exist.`);
//         }
//         return;
//     }

//     // VIP command
//    // 🔹 VIP / unVIP command
// if (body.startsWith('vip@') || body.startsWith('unvip@')) {
//     const username = bodyOriginal.split('@')[1]?.trim();
//     const allowedUsersVip = [botData.master]; // فقط Master

//     if (!username) {
//         sendRoomMessage(ws, `⚠️ Usage: ${body.startsWith('vip@') ? 'vip@username' : 'unvip@username'}`);
//         return;
//     }

//     if (!allowedUsersVip.includes(fromUser)) {
//         sendRoomMessage(ws, `⚠️ Only the master or bot admins can ${body.startsWith('vip@') ? 'set VIP' : 'remove VIP'}.`);
//         return;
//     }

//     const users = loadUsers();
//     let user = users.find(u => u.username === username);

//     if (!user) {
//         if (body.startsWith('vip@')) {
//             // إذا المستخدم مش موجود ونفذ vip@، نضيفه مع vip:true
//             user = {
//                 username,
//                 verified: false,
//                 points: 0,
//                 searchEnabled: false,
//                 profileSearchEnabled: false,
//                 searchCount: 0,
//                 profileSearchCount: 0,
//                 bombShieldCount: 0,
//                 bombReflectCount: 0,
//                 vip: true
//             };
//             users.push(user);
//             sendRoomMessage(ws, `✅ User ${username} is now VIP.`);
//             sendPrivate(ws, username, `✨ Congratulations! You have been granted VIP status by ${fromUser}.`);
//         } else {
//             // إذا نفذ unvip@ والمستخدم مش موجود
//             sendRoomMessage(ws, `⚠️ User ${username} does not exist.`);
//         }
//     } else {
//         if (body.startsWith('vip@')) {
//             user.vip = true;
//             sendRoomMessage(ws, `✅ User ${username} is now VIP.`);
//             sendPrivate(ws, username, `✨ Congratulations! You have been granted VIP status by ${fromUser}.`);
//         } else {
//             user.vip = false;
//             sendRoomMessage(ws, `✅ VIP status removed for user ${username}.`);
//             sendPrivate(ws, username, `⚠️ Your VIP status has been removed by ${fromUser}.`);
//         }
//     }

//     saveUsers(users);
//     return;
// }


//     // Info command
//     if (body.startsWith('info@')) {
//         const username = bodyOriginal.split('@')[1]?.trim();
//         if (!username) {
//             sendRoomMessage(ws, `⚠️ Usage: info@username`);
//             return;
//         }
//         const user = getUser(username);
//         if (user) {
//             sendRoomMessage(ws, `ℹ️ Data for ${username}:\n- Verified: ${user.verified}\n- Points: ${user.points}\n- VIP: ${user.vip ? 'Yes' : 'No'}`);
//         } else {
//             sendRoomMessage(ws, `⚠️ User ${username} does not exist.`);
//         }
//         return;
//     }
// }


// module.exports = { handleUserCommands, sendPrivate };
// commands/userCommands.js
const { sendRoomMessage } = require('../utils/fileUtils');
const fs = require('fs');
const path = require('path');
const WebSocket = require('ws');

const usersFilePath = path.join(__dirname, '../data/users.json');
const adminsFilePath = path.join(__dirname, '../data/botAdmins.json');
const bannedFilePath = path.join(__dirname, '../data/banned.json');

// Load banned users
function loadBanned() {
    if (!fs.existsSync(bannedFilePath)) return [];
    try {
        return JSON.parse(fs.readFileSync(bannedFilePath, 'utf8'));
    } catch {
        return [];
    }
}

// Save banned users
function saveBanned(list) {
    fs.writeFileSync(bannedFilePath, JSON.stringify(list, null, 2));
}

// 🔹 Load users
function loadUsers() {
    if (!fs.existsSync(usersFilePath)) return [];
    try {
        return JSON.parse(fs.readFileSync(usersFilePath, 'utf8'));
    } catch {
        return [];
    }
}

// 🔹 Save users
function saveUsers(users) {
    fs.writeFileSync(usersFilePath, JSON.stringify(users, null, 2));
}

// 🔹 Load bot admins
function loadBotAdmins() {
    if (!fs.existsSync(adminsFilePath)) return [];
    try {
        return JSON.parse(fs.readFileSync(adminsFilePath, 'utf8'));
    } catch {
        return [];
    }
}

// 🔹 Add or update user
function addUser(username) {
    const users = loadUsers();
    if (users.some(u => u.username === username)) return false;
    users.push({ username, verified: false, points: 0 });
    saveUsers(users);
    return true;
}

function setVerified(username, value) {
    const users = loadUsers();
    let user = users.find(u => u.username === username);
    if (!user) {
        users.push({
            username,
            verified: !!value,
            points: 0,
            searchEnabled: false,
            profileSearchEnabled: false,
            searchCount: 0,
            profileSearchCount: 0,
             bombShieldCount: 0,     // 🛡️ عدد مرات الحماية من القنبلة
    bombReflectCount: 0  
        });
        saveUsers(users);
        return true;
    }
    user.verified = !!value;
    saveUsers(users);
    return true;
}

function addPoints(username, amount) {
    const users = loadUsers();
    const user = users.find(u => u.username === username);
    if (!user) return false;
    user.points += Number(amount) || 0;
    saveUsers(users);
    return true;
}

function getUser(username) {
    const users = loadUsers();
    return users.find(u => u.username === username) || null;
}

// 🔹 Send private message
function sendPrivate(socket, to, text) {
    if (socket.readyState === WebSocket.OPEN) {
        const msg = {
            handler: 'chat_message',
            id: 'e4e72b1f-46f5-4156-b04e-ebdb84a2c1c2',
            to,
            body: text,
            type: 'text',
        };
        socket.send(JSON.stringify(msg));
    }
}



// 🔹 Handle user commands (تعديل موجود)
function handleUserCommands(ws, data) {
    if (!data || data.handler !== 'room_event') return;

    const bodyOriginal = (data.body || '').trim();
    const body = bodyOriginal.toLowerCase();
    const fromUser = data.from;

    const admins = loadBotAdmins();
    const botData = admins[0] || { master: '', admins: [] };
    const allowedUsers = [botData.master, ...(botData.admins || [])];
// 🔹 blk@username  —  unblk@username
if (body.startsWith('blk@') || body.startsWith('unblk@')) {
    const username = bodyOriginal.split('@')[1]?.trim();

    if (!username) {
        sendRoomMessage(ws, `⚠️ Usage: ${body.startsWith('blk@') ? 'blk@username' : 'unblk@username'}`);
        return;
    }

    // Only Master
    if (fromUser !== botData.master) {
        sendRoomMessage(ws, `⚠️ Only the master can ban or unban users.`);
        return;
    }

    let banned = loadBanned();

    if (body.startsWith('blk@')) {
        if (!banned.includes(username)) {
            banned.push(username);
            saveBanned(banned);
        }
        sendRoomMessage(ws, `🚫 User ${username} has been banned.`);
        sendPrivate(ws, username, `❌ You have been banned by the master.`);
    } else {
        banned = banned.filter(u => u !== username);
        saveBanned(banned);

        sendRoomMessage(ws, `✅ User ${username} has been unbanned.`);
        sendPrivate(ws, username, `⚠️ Your ban has been removed by the master.`);
    }

    return;
}

    // Only master/admin can verify/unverify users
    if (body.startsWith('ver@') || body.startsWith('unver@')) {
        
        const username = bodyOriginal.split('@')[1]?.trim();
        if (!username) {
            sendRoomMessage(ws, `⚠️ Usage: ${body.startsWith('ver@') ? 'ver@username' : 'unver@username'}`);
            return;
        }

        if (!allowedUsers.includes(fromUser)) {
            sendRoomMessage(ws, `⚠️ Only the master or bot admins can ${body.startsWith('ver@') ? 'verify' : 'unverify'} users.`);
            return;
        }
const banned = loadBanned();
if (banned.includes(username)) {
    sendRoomMessage(ws, `❌ Cannot verify ${username} because they are banned.`);
    return;
}

        const user = getUser(username);
        if (body.startsWith('ver@')) {
            if (user && user.verified) {
                sendRoomMessage(ws, `⚠️ User ${username} is already verified.`);
                return;
            }
            setVerified(username, true);
            sendRoomMessage(ws, `✅ User ${username} has been successfully verified.`);
            sendPrivate(ws, username, `✅ You have been verified by ${fromUser}.`);
        } else {
            if (!user || !user.verified) {
                sendRoomMessage(ws, `⚠️ User ${username} is not verified.`);
                return;
            }
            setVerified(username, false);
            sendRoomMessage(ws, `✅ Verification for user ${username} has been removed.`);
            sendPrivate(ws, username, `⚠️ Your verification has been removed by ${fromUser}.`);
        }
        return;
    }

    // Points command
    if (body.startsWith('points@')) {
        const parts = bodyOriginal.split('@');
        const username = parts[1]?.trim();
        const amount = Number(parts[2]) || 0;
        if (!username) {
            sendRoomMessage(ws, `⚠️ Usage: points@username@amount`);
            return;
        }
        if (addPoints(username, amount)) {
            sendRoomMessage(ws, `✅ ${amount} points have been added to user ${username}.`);
        } else {
            sendRoomMessage(ws, `⚠️ User ${username} does not exist.`);
        }
        return;
    }

    // VIP command
   // 🔹 VIP / unVIP command
if (body.startsWith('vip@') || body.startsWith('unvip@')) {
    const username = bodyOriginal.split('@')[1]?.trim();
    const allowedUsersVip = [botData.master]; // فقط Master

    if (!username) {
        sendRoomMessage(ws, `⚠️ Usage: ${body.startsWith('vip@') ? 'vip@username' : 'unvip@username'}`);
        return;
    }const banned = loadBanned();
if (banned.includes(username)) {
    sendRoomMessage(ws, `❌ Cannot set VIP for ${username} because they are banned.`);
    return;
}


    if (!allowedUsersVip.includes(fromUser)) {
        sendRoomMessage(ws, `⚠️ Only the master or bot admins can ${body.startsWith('vip@') ? 'set VIP' : 'remove VIP'}.`);
        return;
    }

    const users = loadUsers();
    let user = users.find(u => u.username === username);

    if (!user) {
        if (body.startsWith('vip@')) {
            // إذا المستخدم مش موجود ونفذ vip@، نضيفه مع vip:true
            user = {
                username,
                verified: false,
                points: 0,
                searchEnabled: false,
                profileSearchEnabled: false,
                searchCount: 0,
                profileSearchCount: 0,
                bombShieldCount: 0,
                bombReflectCount: 0,
                vip: true
            };
            users.push(user);
            sendRoomMessage(ws, `✅ User ${username} is now VIP.`);
            sendPrivate(ws, username, `✨ Congratulations! You have been granted VIP status by ${fromUser}.`);
        } else {
            // إذا نفذ unvip@ والمستخدم مش موجود
            sendRoomMessage(ws, `⚠️ User ${username} does not exist.`);
        }
    } else {
        if (body.startsWith('vip@')) {
            user.vip = true;
            sendRoomMessage(ws, `✅ User ${username} is now VIP.`);
            sendPrivate(ws, username, `✨ Congratulations! You have been granted VIP status by ${fromUser}.`);
        } else {
            user.vip = false;
            sendRoomMessage(ws, `✅ VIP status removed for user ${username}.`);
            sendPrivate(ws, username, `⚠️ Your VIP status has been removed by ${fromUser}.`);
        }
    }

    saveUsers(users);
    return;
}


    // Info command
    if (body.startsWith('info@')) {
        const username = bodyOriginal.split('@')[1]?.trim();
        if (!username) {
            sendRoomMessage(ws, `⚠️ Usage: info@username`);
            return;
        }
        const user = getUser(username);
        if (user) {
            sendRoomMessage(ws, `ℹ️ Data for ${username}:\n- Verified: ${user.verified}\n- Points: ${user.points}\n- VIP: ${user.vip ? 'Yes' : 'No'}`);
        } else {
            sendRoomMessage(ws, `⚠️ User ${username} does not exist.`);
        }
        return;
    }
}


module.exports = { handleUserCommands, sendPrivate };
