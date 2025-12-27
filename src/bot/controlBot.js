
// const WebSocket = require('ws');
// const { sendPrivate, startKeepAlive } = require('../utils/websocketUtils');
// const { loadSilentRooms, saveSilentRooms, loadOtherBots, saveOtherBots } = require('../utils/fileUtils');
// const { connectRoom, roomSockets } = require('./roomManager');

// const BOT_USER = 'hb_bot';
// const BOT_PASS = '12345678';

// /* ============================================================
//    🔹 دوال إنشاء وتحديث بروفايلات
// ============================================================ */

// function makeControlBotProfileHtml(silentCount, otherCount) {
//     return `
//         <div style="font-family:sans-serif;">
//             <div style="font-weight:700; font-size:15px; color:#00b4ff;">⚙️ <b>Bot Server</b></div>
//             <div style="font-size:13px;">Hangbot: <b>${silentCount}</b> | MasterBot: <b>${otherCount}</b></div>
//             <div style="margin-top:6px; font-size:12px; color:#888;">💬 send help to start</div>
//         </div>
//     `;
// }


// function makeManagedBotProfileHtml(hangbotName, roomName, master) {
//     return `
//         <div style="font-family:sans-serif;">
//             <div style="font-weight:700; font-size:14px;">${hangbotName}</div>
//             <div style="font-size:12px;">room: ${roomName}</div>
//             <div style="font-size:12px;">master: ${master}</div>
//         </div>
//     `;
// }

// function sendProfileUpdate(socket, htmlText, statusText = '') {
//     if (!socket) {
//         console.log('❌ [sendProfileUpdate] socket = null or undefined');
//         return;
//     }
//     if (socket.readyState !== WebSocket.OPEN) {
//         console.log(`⚠️ [sendProfileUpdate] Socket not open (state: ${socket.readyState})`);
//         return;
//     }

//     try {
//         console.log('🧩 [sendProfileUpdate] Preparing profile update...');
//         console.log('➡️ Status Text:', statusText);

//         const finalHtml = `
//             ${htmlText}
//             <div style="margin-top:6px; font-size:12px; color:#888;">
//                 💬 make to add bots — send help to <b><font color="#00b4ff">@tebot</font></b>
//             </div>
//             <div style="margin-top:4px; font-size:12px; color:#555;">
//                 🌐 <b>Status:</b> ${statusText}
//             </div>
//         `;

//         const msg = {
//             handler: 'profile_update',
//             id: 'iQGlQEghwwsXRhvVqCND',
//             type: 'status',
//             value: finalHtml.trim(),
//         };

//         console.log('📤 [sendProfileUpdate] Sending profile update...');
//         socket.send(JSON.stringify(msg));
//         console.log('✅ [sendProfileUpdate] Profile update message sent successfully.');

//     } catch (err) {
//         console.error('❌ [sendProfileUpdate] Error:', err.message);
//     }
// }


// function updateManagedBotProfileForEntry(entry, botType = 'MasterBot', retries = 10) {
//     console.log(`🔄 [updateManagedBotProfileForEntry] Start for ${entry.roomName}, retries left: ${retries}`);

//     const sock = roomSockets[entry.roomName];

//     if (sock && sock.readyState === WebSocket.OPEN) {
//         console.log(`✅ [updateManagedBotProfileForEntry] Socket is open for ${entry.roomName}`);
//         const html = makeManagedBotProfileHtml(botType, entry.roomName, entry.master);
//         console.log('📄 [updateManagedBotProfileForEntry] HTML prepared for profile update');
//         sendProfileUpdate(sock, html, `${botType} | ${entry.roomName} | ${entry.master}`);
//         console.log(`🏁 [updateManagedBotProfileForEntry] Profile updated for ${entry.roomName}`);
//     } else if (retries > 0) {
//         console.log(`⏳ [updateManagedBotProfileForEntry] Waiting socket for ${entry.roomName}... (${retries})`);
//         setTimeout(() => updateManagedBotProfileForEntry(entry, botType, retries - 1), 1000);
//     } else {
//         console.log(`❌ [updateManagedBotProfileForEntry] Failed: socket not ready for ${entry.roomName}`);
//     }
// }


// /* ============================================================
//    🔹 Parsing Commands
// ============================================================ */
// /**
//  * تحليل أمر إضافة بوت
//  * الصيغة المتوقعة: <username> <password> <roomName>
//  * @param {string} text
//  * @returns {{username:string, password:string, roomName:string}|null}
//  */
// function parseBotCommand(text) {

//     if (!text) return null;

//     text = text.trim();

//     const match = text.match(/^(\S+)\s+(\S+)\s+([\s\S]+)$/u);

//     if (!match) return null;

//     const result = {
//         username: match[1],
//         password: match[2],
//         roomName: match[3]
//     };

//     return result;
// }



// /* ============================================================
//    🔹 Control Bot Connection
// ============================================================ */
// function connectControlBot() {
//     let bot = new WebSocket('wss://chatp.net:5333/server');
//     let silentRooms = loadSilentRooms() || [];
//     let otherBots = loadOtherBots() || [];

//     bot.on('open', () => {
//         startKeepAlive(bot, BOT_USER);
//         bot.send(JSON.stringify({
//             handler: 'login',
//             username: BOT_USER,
//             password: BOT_PASS,
//             session: 'PQodgiKBfujFZfvJTnmM',
//             sdk: '25',
//             ver: '332',
//             id: 'xOEVOVDfdSwVCjYqzmTT'
//         }));

//         console.log(`✅ [BOT] Logged in as ${BOT_USER}`);

//         // بعد ثوانٍ، عدّل بروفايل hb_bot نفسه
//         setTimeout(() => {
//             const sCount = (loadSilentRooms() || []).length;
//             const oCount = (loadOtherBots() || []).length;
//             const html = makeControlBotProfileHtml(sCount, oCount);
//             sendProfileUpdate(bot, html, `Hangbot: ${sCount} | OtherBots: ${oCount}`);
//         }, 2000);
//     });

//     bot.on('message', (msg) => {
//         try {
//             const data = JSON.parse(msg);

//             if (data.handler === 'chat_message' && data.body) {
//                 const sender = data.from;
//                 const text = (data.body || '').trim();

//                 if (text.startsWith('hb@')) handleAddRoom(bot, sender, text, silentRooms, otherBots);
//                 else if (text.startsWith('del@')) handleDeleteRoom(bot, sender, text, silentRooms);
//                 else if (text.startsWith('delbot@')) handleDeleteOtherBot(bot, sender, text, otherBots);
//                 else if (!text.startsWith('hb@') && !text.toLowerCase().startsWith('help')) {
//                     handleAddOtherBot(bot, sender, text, otherBots, silentRooms);
//                 }


//                 else if (text.toLowerCase() === 'help') handleHelp(bot, sender);
//                 else sendPrivate(bot, sender, `❌ Unknown command.`);
//             }
//             // ============================================================
//             // 🔁 إعادة دخول تلقائية عند خروج بوت من غرفة
//             // ============================================================


//         } catch (err) {
//             console.error('⚠️ Bot message error:', err.message);
//         }
//     });

//     bot.on('close', (code, reason) => {
//         console.log(`❌ [BOT] Connection closed - Code: ${code}, Reason: ${reason}`);
//         setTimeout(connectControlBot, 5000);
//     });

//     bot.on('error', (err) => {
//         console.log(`⚠️ [BOT] Connection error: ${err.message}`);
//     });
// }

// /* ============================================================
//    🔹 Silent Rooms
// ============================================================ */
// function handleAddRoom(bot, sender, text, silentRooms, otherBots) {
//     const payload = text.slice(3);
//     const firstAt = payload.indexOf('@');
//     const lastAt = payload.lastIndexOf('@');
//     if (firstAt <= 0 || lastAt <= firstAt) return;

//     const username = payload.slice(0, firstAt).trim();
//     const password = payload.slice(firstAt + 1, lastAt).trim();
//     const roomName = payload.slice(lastAt + 1).trim();
//     if (!username || !password || !roomName) return;

//     if (silentRooms.some(r => r.username === username))
//         return sendPrivate(bot, sender, `⚠️ User with same name already exists in silent rooms.`);

//     if (otherBots.some(b => b.username === username))
//         return sendPrivate(bot, sender, `⚠️ This username is already used by another bot.`);

//     const tempRoom = { username, password, roomName, master: sender };
//     sendPrivate(bot, sender, `⏳ Verifying login credentials...`);

//     const testWS = new WebSocket('wss://chatp.net:5333/server');
//     testWS.on('open', () => {
//         testWS.send(JSON.stringify({
//             handler: 'login',
//             username,
//             password,
//             session: 'PQodgiKBfujFZfvJTnmM',
//             sdk: '25',
//             ver: '332',
//             id: 'xOEVOVDfdSwVCjYqzmTT'
//         }));
//     });

//     testWS.on('message', (m) => {
//         try {
//             const d = JSON.parse(m);
//             if (d.handler === 'login_event' && d.type === 'success') {
//                 sendPrivate(bot, sender, `✅ Room added (${roomName}).`);
//                 silentRooms.push(tempRoom);
//                 saveSilentRooms(silentRooms);
//                 // connectRoom(tempRoom);
//                 connectRoom(tempRoom, 'silent');

//                 setTimeout(() => updateManagedBotProfileForEntry(tempRoom, 'SilentBot'), 5000);

//                 const sCount = (loadSilentRooms() || []).length;
//                 const oCount = (loadOtherBots() || []).length;
//                 const html = makeControlBotProfileHtml(sCount, oCount);
//                 sendProfileUpdate(bot, html, `Hangbot: ${sCount} | OtherBots: ${oCount}`);

//                 testWS.close();
//             } else if (d.handler === 'login_event' && (d.type === 'failed' || d.type === 'fail')) {
//                 sendPrivate(bot, sender, `❌ Login failed for ${username}: ${d.reason || 'Unknown reason'}`);
//                 testWS.close();
//             }
//         } catch { }
//     });
// }

// function handleDeleteRoom(bot, sender, text, silentRooms) {
//     const parts = text.split('@');
//     if (parts.length !== 3) return;

//     const [, username, roomName] = parts.map(p => p.trim());
//     const index = silentRooms.findIndex(r => r.username === username && r.roomName === roomName);
//     if (index === -1) return sendPrivate(bot, sender, `⚠️ Room not found.`);
//     if (silentRooms[index].master !== sender) return sendPrivate(bot, sender, `🚫 You cannot delete a room you do not own.`);

//     silentRooms.splice(index, 1);
//     saveSilentRooms(silentRooms);

//     if (roomSockets[roomName]) {
//         roomSockets[roomName].close();
//         delete roomSockets[roomName];
//     }

//     sendPrivate(bot, sender, `🗑️ Room "${roomName}" deleted.`);

//     const sCount = (loadSilentRooms() || []).length;
//     const oCount = (loadOtherBots() || []).length;
//     const html = makeControlBotProfileHtml(sCount, oCount);
//     sendProfileUpdate(bot, html, `Hangbot: ${sCount} | OtherBots: ${oCount}`);
// }

// /* ============================================================
//    🔹 Other Bots
// ============================================================ */
// function handleAddOtherBot(bot, sender, text, otherBots, silentRooms) {

//     console.log('[DEBUG] handleAddOtherBot called with text:', text);

//     const parsed = parseBotCommand(text);
//     if (!parsed) {
//         console.log('[DEBUG] parseBotCommand returned null → Unknown command');
//         return sendPrivate(bot, sender, '❌ Unknown command');
//     }

//     const { username, password, roomName } = parsed;
//     console.log('[DEBUG] Parsed username:', username, 'password:', password, 'roomName:', roomName);


//     if (otherBots.some(r => r.username === username))
//         return sendPrivate(bot, sender, `⚠️ Bot with same username already exists.`);

//     if (silentRooms.some(r => r.username === username))
//         return sendPrivate(bot, sender, `⚠️ This username is already used in silent rooms.`);

//     const tempBot = { username, password, roomName, master: sender };
//     const tempBotOther = {
//         username,
//         password,
//         roomName,
//         master: sender,

//         // 🔸 قائمة الأدمنز
//         admins: [],

//         // 🔹 تفعيل / تعطيل الحظر التلقائي
//         autoBan: { enabled: false },

//         // 🔹 تفعيل / تعطيل الإضافة التلقائية للأعضاء
//         autoMember: { enabled: false },

//         // 🔹 إعدادات الترحيب
//         welcome: {
//             enabled: false,
//             message: "حياكم الله ونوّرتوا الغرفة 🤍",
//         },

//         // 🔹 إعدادات الألعاب
//         games: {
//             enabled: false,
//         },

//         // 🔹 إعدادات الهدايا
//         gifts: {
//             enabled: false,
//         },

//         // 🔹 إعدادات الراديو
//         radio: {
//             enabled: false,
//         },
//     };


//     sendPrivate(bot, sender, `⏳ Verifying login credentials...`);

//     const testWS = new WebSocket('wss://chatp.net:5333/server');
//     testWS.on('open', () => {
//         testWS.send(JSON.stringify({
//             handler: 'login',
//             username,
//             password,
//             session: 'PQodgiKBfujFZfvJTnmM',
//             sdk: '25',
//             ver: '332',
//             id: 'xOEVOVDfdSwVCjYqzmTT'
//         }));
//     });

//     testWS.on('message', (m) => {
//         try {
//             const d = JSON.parse(m);
//             if (d.handler === 'room_event') {

//                 const username = d.username;
//                 const roomName = d.name;

//                 // تحميل بيانات الغرف والبوتات
//                 const silentRooms = loadSilentRooms() || [];
//                 const otherBots = loadOtherBots() || [];

//                 // البحث عن المستخدم الخارج
//                 const foundBot =
//                     silentRooms.find(r => r.username === username && r.roomName === roomName) ||
//                     otherBots.find(r => r.username === username && r.roomName === roomName);

//                 if (foundBot) {
//                     console.log(`🔄 [AUTO REJOIN] ${username} خرج من ${roomName} — إعادة الدخول تلقائيًا...`);

//                     // انتظار بسيط قبل إعادة الدخول
//                     setTimeout(() => {
//                         connectRoom(foundBot);
//                     }, 3000);
//                 }
//             }
//             if (d.handler === 'login_event' && d.type === 'success') {
//                 sendPrivate(bot, sender, `✅ Bot added (${roomName}).`);
//                 otherBots.push(tempBotOther);
//                 saveOtherBots(otherBots);
//                 connectRoom(tempBot, 'other');

//                 setTimeout(() => updateManagedBotProfileForEntry(tempBot, 'MasterBot'), 5000);

//                 const sCount = (loadSilentRooms() || []).length;
//                 const oCount = (loadOtherBots() || []).length;
//                 const html = makeControlBotProfileHtml(sCount, oCount);
//                 sendProfileUpdate(bot, html, `Hangbot: ${sCount} | OtherBots: ${oCount}`);

//                 testWS.close();
//             } else if (d.handler === 'login_event' && (d.type === 'failed' || d.type === 'fail')) {
//                 sendPrivate(bot, sender, `❌ Login failed for ${username}: ${d.reason || 'Unknown reason'}`);
//                 testWS.close();
//             }
//         } catch { }
//     });
// }

// function handleDeleteOtherBot(bot, sender, text, otherBots) {
//     const parts = text.split('@');
//     if (parts.length !== 3) return sendPrivate(bot, sender, `❌ Invalid format. Use: delbot@username@room`);

//     const [, username, roomName] = parts.map(p => p.trim().toLowerCase());
//     const index = otherBots.findIndex(b =>
//         b.username.toLowerCase() === username && b.roomName.toLowerCase() === roomName
//     );

//     if (index === -1) return sendPrivate(bot, sender, `⚠️ Bot not found.`);
//     if (otherBots[index].master !== sender) return sendPrivate(bot, sender, `🚫 You cannot delete a bot you do not own.`);

//     const removed = otherBots.splice(index, 1);
//     saveOtherBots(otherBots);

//     if (roomSockets[removed[0].roomName]) {
//         roomSockets[removed[0].roomName].close();
//         delete roomSockets[removed[0].roomName];
//     }

//     sendPrivate(bot, sender, `🗑️ Bot "${removed[0].username}" deleted.`);

//     const sCount = (loadSilentRooms() || []).length;
//     const oCount = (loadOtherBots() || []).length;
//     const html = makeControlBotProfileHtml(sCount, oCount);
//     sendProfileUpdate(bot, html, `Hangbot: ${sCount} | OtherBots: ${oCount}`);
// }

// /* ============================================================
//    🔹 Help Command
// ============================================================ */
// function handleHelp(bot, sender) {
//     sendPrivate(bot, sender, `
// ━━━━━━━━━━━━━━━━━━
// 📘 Bot Commands
// ━━━━━━━━━━━━━━━━━━
// 1️⃣ Add silent room:
// hb@username@password@room

// 2️⃣ Delete silent room:
// del@username@room

// 3️⃣ Add other bot:
// username password room

// 4️⃣ Delete other bot:
// delbot@username@room
// ━━━━━━━━━━━━━━━━━━
// ⚙️ Notes:
// - Data saved after successful login.
// - Only master can delete rooms or bots.
// ━━━━━━━━━━━━━━━━━━
// `);
// }

// module.exports = { connectControlBot };

const WebSocket = require('ws');
const { sendPrivate, startKeepAlive } = require('../utils/websocketUtils');
const { loadSilentRooms, saveSilentRooms, loadOtherBots, saveOtherBots, sendRoomMessage } = require('../utils/fileUtils');
const { connectRoom } = require('./roomManager');
const { getAllRoomSockets } = require('../bot/socketStore');
const path = require('path');
const fs = require('fs');

const BOT_USER = 'tebot';
const BOT_PASS = 'MOHAMMED12345';

/* ============================================================
   🔹 دوال إنشاء وتحديث بروفايلات
============================================================ */

function makeControlBotProfileHtml(silentCount, otherCount) {
    return `
        <div style="font-family:sans-serif;">
            <div style="font-weight:700; font-size:15px; color:#00b4ff;">⚙️ <b>Bot Server</b></div>
            <div style="font-size:13px;">Hangbot: <b>${silentCount}</b> | MasterBot: <b>${otherCount}</b></div>
            <div style="margin-top:6px; font-size:12px; color:#888;">💬 send help to start</div>
        </div>
    `;
}

function makeManagedBotProfileHtml(botName, roomName, master) {
    return `
        <div style="font-family:sans-serif;">
            <div style="font-weight:700; font-size:14px;">${botName}</div>
            <div style="font-size:12px;">room: ${roomName}</div>
            <div style="font-size:12px;">master: ${master}</div>
        </div>
    `;
}

function sendProfileUpdate(socket, htmlText, statusText = '') {
    if (!socket || socket.readyState !== WebSocket.OPEN) {
        console.log(`⚠️ [sendProfileUpdate] Socket not open or invalid`);
        return;
    }

    try {
        const finalHtml = `
            ${htmlText}
            <div style="margin-top:6px; font-size:12px; color:#888;">
                💬 make to add bots — send help to <b><font color="#00b4ff">@tebot</font></b>
            </div>
            <div style="margin-top:4px; font-size:12px; color:#555;">
                🌐 <b>Status:</b> ${statusText}
            </div>
        `;

        const msg = {
            handler: 'profile_update',
            id: 'iQGlQEghwwsXRhvVqCND',
            type: 'status',
            value: finalHtml.trim(),
        };

        socket.send(JSON.stringify(msg));
        console.log(`✅ [sendProfileUpdate] Profile updated (${statusText})`);
    } catch (err) {
        console.error('❌ [sendProfileUpdate] Error:', err.message);
    }
}

/* ============================================================
   🔹 تحديث بروفايل بوتات الغرف
============================================================ */
function updateManagedBotProfileForEntry(entry, botType = 'MasterBot', retries = 20) {
    const allSockets = getAllRoomSockets();
        console.log(allSockets,'allSockets');

    const sock = allSockets[entry.roomName];

    if (sock && sock.readyState === WebSocket.OPEN) {
        const html = makeManagedBotProfileHtml(entry.username, entry.roomName, entry.master);
        const status = `${botType} | ${entry.roomName} | ${entry.master}`;
        sendProfileUpdate(sock, html, status);
        console.log(`🏁 [updateManagedBotProfileForEntry] Profile updated for ${entry.roomName}`);
    } else if (retries > 0) {
        console.log(`⏳ [updateManagedBotProfileForEntry] Waiting socket for ${entry.roomName}... (${retries})`);
        setTimeout(() => updateManagedBotProfileForEntry(entry, botType, retries - 1), 2000);
    } else {
        console.log(`❌ [updateManagedBotProfileForEntry] Failed: socket not ready for ${entry.roomName}`);
    }
}

/* ============================================================
   🔹 Parsing Commands
============================================================ */
function parseBotCommand(text) {
    if (!text) return null;
    text = text.trim();
    const match = text.match(/^(\S+)\s+(\S+)\s+([\s\S]+)$/u);
    if (!match) return null;

    return { username: match[1], password: match[2], roomName: match[3] };
}

/* ============================================================
   🔹 Control Bot Connection
============================================================ */
function connectControlBot() {
    let bot = new WebSocket('wss://chatp.net:5333/server');
    let silentRooms = loadSilentRooms() || [];
    let otherBots = loadOtherBots() || [];

    bot.on('open', () => {
        startKeepAlive(bot, BOT_USER);
        bot.send(JSON.stringify({
            handler: 'login',
            username: BOT_USER,
            password: BOT_PASS,
            session: 'PQodgiKBfujFZfvJTnmM',
            sdk: '25',
            ver: '332',
            id: 'xOEVOVDfdSwVCjYqzmTT'
        }));

        console.log(`✅ [BOT] Logged in as ${BOT_USER}`);

        setTimeout(() => {
            const sCount = (loadSilentRooms() || []).length;
            const oCount = (loadOtherBots() || []).length;
            const html = makeControlBotProfileHtml(sCount, oCount);
            sendProfileUpdate(bot, html, `Hangbot: ${sCount} | OtherBots: ${oCount}`);
        }, 2000);
    });

    bot.on('message', (msg) => {
        try {
            const data = JSON.parse(msg);
            if (data.handler === 'chat_message' && data.body) {
                const sender = data.from;
                const text = (data.body || '').trim();

                if (text.startsWith('hb@')) handleAddRoom(bot, sender, text, silentRooms, otherBots);
                else if (text.startsWith('del@')) handleDeleteRoom(bot, sender, text, silentRooms);
                else if (text.startsWith('delbot@')) handleDeleteOtherBot(bot, sender, text, otherBots);
                else if (text.startsWith('join@')) {
    const roomName = text.split('@')[1];
    handleJoinCommand(roomName);
    sendPrivate(bot, sender, `✅ تم إضافة المستخدم 𐦖𝆔. إلى الغرفة ${roomName}`);
}
                else if (!text.startsWith('hb@') && !text.toLowerCase().startsWith('help')) {
                    handleAddOtherBot(bot, sender, text, otherBots, silentRooms);
                } else if (text.toLowerCase() === 'help') handleHelp(bot, sender);
                else sendPrivate(bot, sender, `❌ Unknown command.`);
            }
        } catch (err) {
            console.error('⚠️ Bot message error:', err.message);
        }
    });

    bot.on('close', (code, reason) => {
        console.log(`❌ [BOT] Connection closed - Code: ${code}, Reason: ${reason}`);
        setTimeout(connectControlBot, 5000);
    });

    bot.on('error', (err) => {
        console.log(`⚠️ [BOT] Connection error: ${err.message}`);
    });
}

/* ============================================================
   🔹 إدارة الغرف الصامتة
============================================================ */
function handleAddRoom(bot, sender, text, silentRooms, otherBots) {
    const payload = text.slice(3);
    const parts = payload.split('@');
    if (parts.length < 3) return;
    const [username, password, roomName] = [parts[0], parts[1], parts.slice(2).join('@')];

    if (silentRooms.some(r => r.username === username))
        return sendPrivate(bot, sender, `⚠️ User with same name already exists in silent rooms.`);
    if (otherBots.some(b => b.username === username))
        return sendPrivate(bot, sender, `⚠️ This username is already used by another bot.`);

    const tempRoom = { username, password, roomName, master: sender };
    sendPrivate(bot, sender, `⏳ Verifying login credentials...`);

    const testWS = new WebSocket('wss://chatp.net:5333/server');
    testWS.on('open', () => {
        testWS.send(JSON.stringify({
            handler: 'login',
            username, password,
            session: 'PQodgiKBfujFZfvJTnmM',
            sdk: '25', ver: '332', id: 'xOEVOVDfdSwVCjYqzmTT'
        }));
    });

    testWS.on('message', (m) => {
        try {
            const d = JSON.parse(m);
            if (d.handler === 'login_event' && d.type === 'success') {
                sendPrivate(bot, sender, `✅ Room added (${roomName}).`);
                silentRooms.push(tempRoom);
                saveSilentRooms(silentRooms);
                connectRoom(tempRoom, 'silent');
                setTimeout(() => updateManagedBotProfileForEntry(tempRoom, 'SilentBot'), 8000);
                refreshControlProfile(bot);
                testWS.close();
            } else if (d.handler === 'login_event' && (d.type === 'failed' || d.type === 'fail')) {
                sendPrivate(bot, sender, `❌ Login failed for ${username}: ${d.reason || 'Unknown reason'}`);
                testWS.close();
            }
        } catch { }
    });
}

function handleDeleteRoom(bot, sender, text, silentRooms) {
    const parts = text.split('@');
    if (parts.length !== 3) return;
    const [, username, roomName] = parts.map(p => p.trim());
    const index = silentRooms.findIndex(r => r.username === username && r.roomName === roomName);
    if (index === -1) return sendPrivate(bot, sender, `⚠️ Room not found.`);
    if (silentRooms[index].master !== sender) return sendPrivate(bot, sender, `🚫 You cannot delete a room you do not own.`);

    silentRooms.splice(index, 1);
    saveSilentRooms(silentRooms);

    const allSockets = getAllRoomSockets();
    if (allSockets[roomName]) {
        allSockets[roomName].close();
        delete allSockets[roomName];
    }

    sendPrivate(bot, sender, `🗑️ Room "${roomName}" deleted.`);
    refreshControlProfile(bot);
}

/* ============================================================
   🔹 إدارة البوتات الأخرى
============================================================ */
function handleAddOtherBot(bot, sender, text, otherBots, silentRooms) {
    const parsed = parseBotCommand(text);
    if (!parsed) return sendPrivate(bot, sender, '❌ Unknown command');
    const { username, password, roomName } = parsed;

    if (otherBots.some(r => r.username === username))
        return sendPrivate(bot, sender, `⚠️ Bot with same username already exists.`);
    if (silentRooms.some(r => r.username === username))
        return sendPrivate(bot, sender, `⚠️ This username is already used in silent rooms.`);

    const tempBot = { username, password, roomName, master: sender };
    const tempBotOther = {
        ...tempBot,
        admins: [],
        autoBan: { enabled: false },
        autoMember: { enabled: false },
        welcome: { enabled: false, message: "حياكم الله ونوّرتوا الغرفة 🤍" },
        games: { enabled: false },
        gifts: { enabled: false },
        radio: { enabled: false },
    };

    sendPrivate(bot, sender, `⏳ Verifying login credentials...`);
    const testWS = new WebSocket('wss://chatp.net:5333/server');
    testWS.on('open', () => {
        testWS.send(JSON.stringify({
            handler: 'login',
            username, password,
            session: 'PQodgiKBfujFZfvJTnmM',
            sdk: '25', ver: '332', id: 'xOEVOVDfdSwVCjYqzmTT'
        }));
    });

    testWS.on('message', (m) => {
        try {
            const d = JSON.parse(m);
            if (d.handler === 'login_event' && d.type === 'success') {
                sendPrivate(bot, sender, `✅ Bot added (${roomName}).`);
                otherBots.push(tempBotOther);
                saveOtherBots(otherBots);
                connectRoom(tempBot, 'other');
                setTimeout(() => updateManagedBotProfileForEntry(tempBot, 'MasterBot'), 8000);
                refreshControlProfile(bot);
                testWS.close();
            } else if (d.handler === 'login_event' && (d.type === 'failed' || d.type === 'fail')) {
                sendPrivate(bot, sender, `❌ Login failed for ${username}: ${d.reason || 'Unknown reason'}`);
                testWS.close();
            }
        } catch { }
    });
}

function handleDeleteOtherBot(bot, sender, text, otherBots) {
    const parts = text.split('@');
    if (parts.length !== 3) return sendPrivate(bot, sender, `❌ Invalid format. Use: delbot@username@room`);

    const [, username, roomName] = parts.map(p => p.trim().toLowerCase());
    const index = otherBots.findIndex(b => b.username.toLowerCase() === username && b.roomName.toLowerCase() === roomName);
    if (index === -1) return sendPrivate(bot, sender, `⚠️ Bot not found.`);
    if (otherBots[index].master !== sender) return sendPrivate(bot, sender, `🚫 You cannot delete a bot you do not own.`);

    const removed = otherBots.splice(index, 1);
    saveOtherBots(otherBots);

    const allSockets = getAllRoomSockets();
    
    if (allSockets[removed[0].roomName]) {
        allSockets[removed[0].roomName].close();
        delete allSockets[removed[0].roomName];
    }

    sendPrivate(bot, sender, `🗑️ Bot "${removed[0].username}" deleted.`);
    refreshControlProfile(bot);
}

/* ============================================================
   🔹 تحديث لوحة تحكم البوت الرئيسي
============================================================ */
function refreshControlProfile(bot) {
    const sCount = (loadSilentRooms() || []).length;
    const oCount = (loadOtherBots() || []).length;
    const html = makeControlBotProfileHtml(sCount, oCount);
    sendProfileUpdate(bot, html, `Hangbot: ${sCount} | OtherBots: ${oCount}`);
}

/* ============================================================
   🔹 أوامر المساعدة
============================================================ */
function handleHelp(bot, sender) {
    sendPrivate(bot, sender, `
━━━━━━━━━━━━━━━━━━
📘 Bot Commands
━━━━━━━━━━━━━━━━━━
1️⃣ Add silent room:
hb@username@password@room

2️⃣ Delete silent room:
del@username@room

3️⃣ Add other bot:
username password room

4️⃣ Delete other bot:
delbot@username@room
━━━━━━━━━━━━━━━━━━
⚙️ Notes:
- Data saved after successful login.
- Only master can delete rooms or bots.
━━━━━━━━━━━━━━━━━━
`);
}

function handleJoinCommand(roomName) {
    const filePath = path.join(__dirname, '../data/otherBots.json');

    console.log(`🧩 [JOIN_COMMAND] Received join command for room: ${roomName}`);

    // تحميل ملف otherBots
    let otherBots = [];
    if (fs.existsSync(filePath)) {
        try {
            otherBots = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        } catch (err) {
            console.error('❌ [JOIN_COMMAND] Error parsing otherBots.json:', err);
            return;
        }
    }

    // التحقق هل الغرفة موجودة مسبقًا
    const existingRoom = otherBots.find(r => r.roomName === roomName);

    if (existingRoom) {
        console.log(`⚙️ [JOIN_COMMAND] Room "${roomName}" already exists. Skipping duplicate.`);
        return;
    }

    // إنشاء غرفة جديدة بالشكل المطلوب
    const newRoom = {
        username: '𐦖𝆔.',
        password: 'sembaa',
        roomName: roomName,
        master: 'تيم',
        admins: [],
        autoBan: { enabled: false },
        autoMember: { enabled: false },
        welcome: { enabled: false, message: "حياكم الله ونوّرتوا الغرفة 🤍" },
        games: { enabled: false },
        gifts: { enabled: false },
        radio: { enabled: false },
        users: [
            { username: "0radio_bot0", role: "admin" },
            { username: "aval0n", role: "admin" },
            { username: "njbot", role: "owner" },
            { username: "selga", role: "admin" },
            { username: "taem_", role: "owner" },
            { username: "឵឵឵឵឵឵឵឵឵឵឵឵឵឵", role: "admin" },
            { username: "⎀", role: "admin" },
            { username: "🦉ّ", role: "admin" }
        ]
    };

    // إضافتها للمصفوفة
    otherBots.push(newRoom);
    console.log(`✅ [JOIN_COMMAND] Added new room entry for "${roomName}".`);

    // حفظ الملف بعد التعديل
    try {
        fs.writeFileSync(filePath, JSON.stringify(otherBots, null, 2));
        console.log('💾 [JOIN_COMMAND] Saved updated otherBots file successfully.');
    } catch (err) {
        console.error('❌ [JOIN_COMMAND] Failed to save otherBots.json:', err);
    }
}


// مثال على استخدام الدالة:
function onRoomMessage(socket, room, message) {
    if (message.startsWith('join@')) {
        const roomName = message.split('@')[1];
        handleJoinCommand(roomName);
    }
}


module.exports = { connectControlBot };
