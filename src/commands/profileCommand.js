// // commands/profileCommand.js
// const WebSocket = require('ws');
// const fs = require('fs');
// const path = require('path');
// const { sendRoomMessage } = require('../utils/fileUtils');

// // ==================== إعدادات الاتصال ====================
// const WEBSOCKET_URL = 'wss://chatp.net:5333/server';
// const DEFAULT_SESSION = 'PQodgiKBfujFZfvJTnmM';
// const DEFAULT_SDK = '25';
// const DEFAULT_VER = '332';
// const DEFAULT_ID = 'xOEVOVDfdSwVCjYqzmTT';

// // ==================== تحميل المستخدمين ====================
// function loadUsers() {
//     const filePath = path.join(__dirname, '../data/users.json');
//     if (!fs.existsSync(filePath)) return [];
//     try {
//         return JSON.parse(fs.readFileSync(filePath, 'utf8'));
//     } catch {
//         return [];
//     }
// }

// // ==================== إرسال رسالة خاصة ====================
// function sendPrivate(socket, to, text) {
//     if (socket.readyState === WebSocket.OPEN) {
//         const msg = {
//             handler: 'chat_message',
//             id: 'e4e72b1f-46f5-4156-b04e-ebdb84a2c1c2',
//             to,
//             body: text,
//             type: 'text',
//         };
//         console.log(`📩 [PRIVATE] Sending to "${to}": ${text}`);
//         socket.send(JSON.stringify(msg));
//     } else {
//         console.log(`⚠️ [PRIVATE] Socket not open, couldn't send to ${to}`);
//     }
// }

// // ==================== إرسال صورة في الغرفة ====================
// const createMainImageMessage = (roomName, imageURL) => ({
//     handler: 'room_message',
//     id: 'TclBVHgBzPGTMRTNpgWV',
//     type: 'image',
//     room: roomName,
//     url: imageURL,
//     length: '',
//     body: ''
// });

// // ==================== جلب البروفايل من السيرفر ====================
// function fetchUserProfile({ username, password, targetId, targetType }) {
//     console.log(`🌐 [PROFILE_FETCH] Connecting to ${WEBSOCKET_URL} to fetch ${targetType}`);
//     return new Promise((resolve, reject) => {
//         const socket = new WebSocket(WEBSOCKET_URL);

//         socket.onopen = () => {
//             console.log('🔑 [PROFILE_FETCH] Connected, logging in...');
//             socket.send(JSON.stringify({
//                 handler: 'login',
//                 username,
//                 password,
//                 session: DEFAULT_SESSION,
//                 sdk: DEFAULT_SDK,
//                 ver: DEFAULT_VER,
//                 id: DEFAULT_ID
//             }));
//         };

//         socket.onmessage = (event) => {
//             console.log('📥 [PROFILE_FETCH] Raw message from server:', event.data); // 👈 هنا الجديد

//             let data;
//             try {
//                 data = JSON.parse(event.data);
//             } catch {
//                 console.log('⚠️ [PROFILE_FETCH] Invalid JSON received.');
//                 return;
//             }

//             if (data.handler === 'login') {
//                 console.log(`🧾 [PROFILE_FETCH] Login response: ${JSON.stringify(data, null, 2)}`);
//                 if (data.status === 'ok') {
//                     console.log('✅ [PROFILE_FETCH] Login successful, requesting profile...');
//                     socket.send(JSON.stringify({
//                         handler: 'profile_other',
//                         type: targetType,
//                         id: targetId
//                     }));
//                 } else {
//                     console.log('❌ [PROFILE_FETCH] Login failed. Response:', data);
//                     reject('Login failed.');
//                     socket.close();
//                 }
//             }

//             if (data.handler === 'profile_other') {
//                 console.log('📦 [PROFILE_FETCH] Profile data received successfully.');
//                 resolve(data);
//                 socket.close();
//             }
//         };

//         socket.onerror = (err) => {
//             console.log('❌ [PROFILE_FETCH] WebSocket error:', err.message);
//             reject(err);
//         };
//     });
// }


// // ==================== تنفيذ أمر p@ ====================
// async function handleProfileCommand(ws, data) {
//     if (!data.body || !(data.body.startsWith('p@') || data.body.startsWith('P@'))) return;

//     console.log(`🧭 [PROFILE_COMMAND] Received command from ${data.from} in room ${data.room}`);
//     console.log(`📨 [PROFILE_COMMAND] Message body: ${data.body}`);

//     const targetId = data.body.split('@')[1]?.trim();
//     if (!targetId) {
//         ws.roomInfo = { roomName: data.room };
//         console.log('⚠️ [PROFILE_COMMAND] Missing username after p@');
//         sendRoomMessage(ws, '⚠️ Usage: p@username');
//         return;
//     }

//     try {
//         ws.roomInfo = { roomName: data.room };
//         console.log(`🚀 [PROFILE_COMMAND] Fetching profile for target: ${targetId}`);

//         const profile = await fetchUserProfile({
//             username: 'hb_bot',
//             password: '12345678',
//             targetId
//         });

//         console.log('🧾 [PROFILE_COMMAND] Profile response received:', {
//             user_id: profile.user_id,
//             username: profile.type,
//             is_vip: profile.is_vip
//         });

//         // 🖼️ إرسال صورة البروفايل في الغرفة
//         const profileImage = profile.photo_url || 'https://cdn.chatp.net/default_profile.png';
//         console.log(`🖼️ [PROFILE_COMMAND] Sending profile image: ${profileImage}`);
//         ws.send(JSON.stringify(createMainImageMessage(data.room, profileImage)));

//         // 🧩 إعداد بيانات العرض
//         const isOnline = profile.last_activity === '-1' ? '🟢 Online' : '⚫ Offline';
//         const statusText = profile.status
//             ? (profile.status.length > 100 ? 'Long status message' : profile.status)
//             : 'No status';
//         const genderText = profile.gender === '1' ? '♂️ Male' : profile.gender === '2' ? '♀️ Female' : '❓ Unknown';
//         const vipText = profile.is_vip === '1' ? '💎 Yes' : '❌ No';

//         const profileInfo = `━━━━━━━━━━━━━━━━
// 👤 𝗣𝗿𝗼𝗳𝗶𝗹𝗲 𝗜𝗻𝗳𝗼
// ━━━━━━━━━━━━━━━━
// 🆔 Username: ${profile.type}
// 🆕 User ID: ${profile.user_id}
// 🌐 Country: ${profile.country || 'N/A'}
// 🚻 Gender: ${genderText}
// 👁️ Views: ${profile.views}
// 🎁 Sent Gifts: ${profile.sent_gifts}
// 🎉 Received Gifts: ${profile.received_gifts}
// 👥 Friends: ${profile.roster_count}
// 💎 VIP: ${vipText}
// 🔋 Status: ${statusText}
// 📅 Registered: ${profile.reg_date}
// 📶 Status: ${isOnline}
// ━━━━━━━━━━━━━━━━`;

//         console.log(`💬 [PROFILE_COMMAND] Sending profile info to room ${data.room}`);
//         sendRoomMessage(ws, profileInfo);

//         // 📨 إشعار المستخدم الهدف
//         const users = loadUsers();
//         const targetUser = users.find(u => u.username === targetId);
//         const adminName = 'ا◙☬ځُــۥـ☼ـڈ◄أڵـــســمـــٱ۽►ـۉد☼ــۥــۓ☬◙ا';

//         if (targetUser && targetUser.vip === true) {
//             console.log(`💎 [NOTIFY] Target ${targetId} is VIP. Sending detailed alert.`);
//             sendPrivate(ws, targetId, `👁️ Your profile was viewed by "${data.from}" in room "${data.room}".`);
//         } else {
//             console.log(`📢 [NOTIFY] Target ${targetId} is NOT VIP. Sending general alert.`);
//             sendPrivate(ws, targetId, `👁️ Your profile has been searched.\n📩 Contact "${adminName}" for more details.`);
//         }

//     } catch (error) {
//         console.error('❌ [PROFILE_COMMAND] Error fetching profile:', error);
//         ws.roomInfo = { roomName: data.room };
//         sendRoomMessage(ws, '❌ Failed to fetch profile. Please try again.');
//     }
// }

// module.exports = { handleProfileCommand };
// commands/profileCommand.js

const WebSocket = require('ws');
const fs = require('fs');
const path = require('path');
const { sendRoomMessage } = require('../utils/fileUtils');

// ==================== إعدادات الاتصال ====================
const WEBSOCKET_URL = 'wss://chatp.net:5333/server';
const DEFAULT_SESSION = 'PQodgiKBfujFZfvJTnmM';
const DEFAULT_SDK = '25';
const DEFAULT_VER = '332';
const DEFAULT_ID = 'xOEVOVDfdSwVCjYqzmTT';

// ==================== تحميل المستخدمين ====================
function loadUsers() {
    const filePath = path.join(__dirname, '../data/users.json');
    if (!fs.existsSync(filePath)) return [];
    try {
        return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    } catch {
        return [];
    }
}

// ==================== إرسال رسالة خاصة ====================
function sendPrivate(socket, to, text) {
    if (socket.readyState === WebSocket.OPEN) {
        const msg = {
            handler: 'chat_message',
            id: 'e4e72b1f-46f5-4156-b04e-ebdb84a2c1c2',
            to,
            body: text,
            type: 'text',
        };
        console.log(`📩 [PRIVATE] Sending to "${to}": ${text}`);
        socket.send(JSON.stringify(msg));
    } else {
        console.log(`⚠️ [PRIVATE] Socket not open, couldn't send to ${to}`);
    }
}

// ==================== إنشاء رسالة صورة ====================
const createMainImageMessage = (roomName, imageURL) => ({
    handler: 'room_message',
    id: 'TclBVHgBzPGTMRTNpgWV',
    type: 'image',
    room: roomName,
    url: imageURL,
    length: '',
    body: ''
});

// ==================== جلب البروفايل من السيرفر ====================
function fetchUserProfile({ username, password, targetId }) {
    console.log(`🌐 [PROFILE_FETCH] Connecting to ${WEBSOCKET_URL} to fetch username: ${targetId}`);

    return new Promise((resolve, reject) => {
        const socket = new WebSocket(WEBSOCKET_URL);

        socket.onopen = () => {
            console.log('🔑 [PROFILE_FETCH] Connected, logging in...');
            socket.send(JSON.stringify({
                handler: 'login',
                username,
                password,
                session: DEFAULT_SESSION,
                sdk: DEFAULT_SDK,
                ver: DEFAULT_VER,
                id: DEFAULT_ID
            }));
        };

        socket.onmessage = (event) => {
            let data;
            try {
                data = JSON.parse(event.data);
            } catch {
                console.log('⚠️ [PROFILE_FETCH] Invalid JSON received.');
                return;
            }

          if ((data.handler === 'login' && data.status === 'ok') ||
    (data.handler === 'login_event' && data.type === 'success')) {
    console.log('✅ [PROFILE_FETCH] Login successful, requesting profile...');
    socket.send(JSON.stringify({
        handler: 'profile_other',
        type: targetId,
        id: "ا◙☬ځُــۥـ☼ـڈ◄أڵـــســمـــٱ۽►ـۉد☼ــۥــۓ☬◙ا"
    }));
}


            if (data.handler === 'profile_other') {
                console.log('📦 [PROFILE_FETCH] Profile data received successfully.');
                resolve(data);
                socket.close();
            }
        };

        socket.onerror = (err) => {
            console.log('❌ [PROFILE_FETCH] WebSocket error:', err.message);
            reject(err);
        };
    });
}

// ==================== تنفيذ أمر p@username ====================
async function handleProfileCommand(ws, data) {
    if (!data.body || !(data.body.startsWith('p@') || data.body.startsWith('P@'))) return;

    console.log(`🧭 [PROFILE_COMMAND] Received command from ${data.from} in room ${data.room}`);
    console.log(`📨 [PROFILE_COMMAND] Message body: ${data.body}`);

    const targetId = data.body.split('@')[1]?.trim();
    if (!targetId) {
        ws.roomInfo = { roomName: data.room };
        sendRoomMessage(ws, '⚠️ Usage: p@username');
        return;
    }

    try {
        ws.roomInfo = { roomName: data.room };
        console.log(`🚀 [PROFILE_COMMAND] Fetching profile for target: ${targetId}`);

        const profile = await fetchUserProfile({
            username: 'hb_bot',
            password: '12345678',
            targetId
        });

        // 🖼️ صورة البروفايل
        const profileImage = profile.photo_url || 'https://cdn.chatp.net/default_profile.png';
        ws.send(JSON.stringify(createMainImageMessage(data.room, profileImage)));

        // 🔍 معلومات المستخدم
        const isOnline = profile.last_activity === '-1' ? '🟢 Online' : '⚫ Offline';
        const genderText = profile.gender === '1' ? '♂️ Male' : profile.gender === '2' ? '♀️ Female' : '❓ Unknown';
        const vipText = profile.is_vip === '1' ? '💎 Yes' : '❌ No';
        const statusText = profile.status || 'No status';

        const info = `
━━━━━━━━━━━━━━━━
👤 𝗣𝗿𝗼𝗳𝗶𝗹𝗲 𝗜𝗻𝗳𝗼
━━━━━━━━━━━━━━━━
🆔 Username: ${profile.type}
🆕 User ID: ${profile.user_id}
🌍 Country: ${profile.country || 'N/A'}
🚻 Gender: ${genderText}
👁️ Views: ${profile.views}
🎁 Sent Gifts: ${profile.sent_gifts}
🎉 Received Gifts: ${profile.received_gifts}
👥 Friends: ${profile.roster_count}
💎 VIP: ${vipText}
📅 Registered: ${profile.reg_date}
📶 Status: ${isOnline}
━━━━━━━━━━━━━━━━`;

        sendRoomMessage(ws, info);

        // 📩 تنبيه المستخدم الهدف
        const users = loadUsers();
        const targetUser = users.find(u => u.username === targetId);
        const adminName = 'ا◙☬ځُــۥـ☼ـڈ◄أڵـــســمـــٱ۽►ـۉد☼ــۥــۓ☬◙ا';

        if (targetUser?.vip) {
            sendPrivate(ws, targetId, `👁️ Your profile was viewed by "${data.from}" in room "${data.room}".`);
        } else {
            sendPrivate(ws, targetId, `👁️ Your profile has been searched.\n📩 Contact "${adminName}" for more details.`);
        }

    } catch (error) {
        console.error('❌ [PROFILE_COMMAND] Error fetching profile:', error);
        ws.roomInfo = { roomName: data.room };
        sendRoomMessage(ws, '❌ Failed to fetch profile. Please try again.');
    }
}

module.exports = { handleProfileCommand ,fetchUserProfile};
