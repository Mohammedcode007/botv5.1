

const WebSocket = require('ws');
const { loadSilentRooms, saveOtherBots, loadOtherBots, sendRoomMessage } = require('../utils/fileUtils');
const { startKeepAlive } = require('../utils/websocketUtils');
const fs = require('fs');
const path = require('path');
const { handleAdminCommands } = require('../commands/adminCommands');
const { handleBotSettings } = require('../commands/settingsCommands');
const { handleBotAdmins } = require('../commands/adminBotCommands');
const { handleUserCommands } = require('../commands/userCommands');
const { handleJokerCommand } = require('../commands/jokerCommand.js');
const { handleFDCommand } = require('../commands/fdCommand');
const { handleSalaryCommand } = require('../commands/salaryCommand.js');
const { handleCoinChoice, startAutoCoinGame } = require('../commands/coinGameCommand');
const { handlePlayerChoice, startAutoAttackDefenseGame } = require('../commands/attackDefenseCommand');

const { handleRoomControlCommand, logAction } = require("../commands/roomControl.js");
const { handleFloodCommand } = require('../commands/floodCommand');

const { handleUserSearchCommand } = require('../commands/userSearchCommands');
const { handleProfileCommand, fetchUserProfile } = require('../commands/profileCommand.js');


const { handleEmojiGame } = require('../commands/emojiGameCommand');
const { getAllRoomSockets } = require('./socketStore.js');


const { handleMasterMsg } = require('../commands/masterMsgCommand');
const { handleSpinCommand, handleInventoryCommand } = require('../commands/spinCommand');
const { handleBombCommand,
    handleColorResponse,
    handleManualDefuse,
    handleReflectBomb } = require('../commands/bombCommand');
const { handleInvestmentGame } = require('../commands/investmentGame');

const { handleMusicCommands, startAutoMusic } = require('../commands/musicCommand');
const { handleGiftCommands } = require('../commands/giftsHandler');
const { startPhoenixSpawner, handleShotCommand } = require('../commands/phoenixCommand');
const { handlePrivateMention } = require('../commands/privateMention');
const { handleHelpCommand } = require("../commands/helpCommand");
const { handleUserJoinWelcome } = require('../commands/welcomeHandler');

const usersFile = path.join(__dirname, '../data/users.json');
const botsFile = path.join(__dirname, '../data/otherbots.json'); // ملف البوتات
const EMOJIS = ['🍎', '🍌', '🍓', '🍒', '🍉', '🍇', '🍍', '🥭', '🍑', '🍋'];
const controlTrigger = /^(?:\.nx$)|^(?:\.?)(k|kick|b|ban|m|member|o|owner|a|admin|n|none|log)@?(\S*)/i;



const lastActionsFile = path.join(__dirname, '../data/lastActions.json');

function loadLastActions() {
    try {
        if (!fs.existsSync(lastActionsFile)) return {};

        const content = fs.readFileSync(lastActionsFile, 'utf8').trim();

        // لو الملف فاضي
        if (!content) return {};

        return JSON.parse(content);
    } catch (err) {
        console.warn("⚠️ lastActions.json تالف — سيتم إعادة إنشائه تلقائيًا");
        saveLastActions({}); // إعادة ضبط الملف
        return {};
    }
}


function saveLastActions(data) {
    fs.writeFileSync(lastActionsFile, JSON.stringify(data, null, 2));
}

function clearUserAction(username) {
    const data = loadLastActions();
    delete data[username];
    saveLastActions(data);
}

async function unbanUser(ws, roomName, targetUsername) {
    console.log("🔍 بدء تنفيذ أمر فك الحظر (.u)");

    // استخراج جميع سوكتات الغرف
    const sockets = getAllRoomSockets();

    console.log("📌 جميع سوكتات الغرف:", Object.keys(sockets));

    // الحصول على سوكت الغرفة المطلوبة
    const roomSocket = sockets[roomName];

    if (!roomSocket || roomSocket.readyState !== 1) {
        console.log("❌ لا يوجد اتصال نشط مع الغرفة:", roomName);
        sendRoomMessage(ws, "❌ لا يوجد اتصال نشط مع هذه الغرفة.");
        return;
    }

    console.log(`✅ تم العثور على سوكت الغرفة: "${roomName}"`);

    // تجهيز الباكدج الخاصة بفك الحظر
    const payload = {
        handler: "room_admin",
        id: "crom",
        type: "change_role",
        room: roomName,
        t_username: targetUsername,
        t_role: "none"
    };

    console.log("📤 إرسال رسالة فك الحظر للسيرفر:", payload);

    // إرسال فك الحظر فعليًا
    roomSocket.send(JSON.stringify(payload));

    console.log(`♻️ تم إرسال طلب فك الحظر: ${targetUsername}`);

    // رسالة تأكيد داخل الغرفة
    sendRoomMessage(ws, `♻️ تم فك الحظر عن @${targetUsername}`);
}


const bannedUsersQueue = [];
// قائمة محظورين لكل غرفة
const bannedUsers = {};

// ✅ جلب أسماء البوتات من مستوى الغرفة فقط
function loadBots() {
    if (!fs.existsSync(botsFile)) return [];
    try {
        const data = JSON.parse(fs.readFileSync(botsFile, 'utf8'));
        const botNames = [];

        data.forEach(room => {
            // اسم صاحب الغرفة
            if (room.username) botNames.push(room.username);
        });

        return botNames;
    } catch (e) {
        console.error('Error loading bots:', e);
        return [];
    }
}

function loadUsers() {
    if (!fs.existsSync(usersFile)) return [];
    try {
        return JSON.parse(fs.readFileSync(usersFile, 'utf8'));
    } catch {
        return [];
    }
}
// عند استقبال أي رسالة

const otherBotsPath = path.join(__dirname, '../data/otherBots.json');

// دالة مساعدة لتحميل وتحديث ملف otherBots
function updateOtherBotUsers(roomName, callback) {
    let otherBots = [];
    if (fs.existsSync(otherBotsPath)) {
        otherBots = JSON.parse(fs.readFileSync(otherBotsPath, 'utf8'));
    }
    callback(otherBots);
    fs.writeFileSync(otherBotsPath, JSON.stringify(otherBots, null, 2), 'utf8');
}
const { addRoomSocket, removeRoomSocket } = require('./socketStore');
const { handleDice } = require('../commands/diceGame.js');
const { handlePointsCommand } = require('../commands/userPointsCommand.js');
const { handleSwordShield } = require('../commands/swordShieldGame.js');
const { handleSvipGiftCommand, handleSvipImage } = require('../commands/giftSvipVIP.js');
const { updateRecentUsers, handleRecentUsersCommand } = require('../commands/handleRecentUsersCommand.js');
const { startVote, vote, cancelVote, resendVote, showVoters } = require('../commands/voteSystem.js');
const { handleReplay } = require('../commands/replaySystem.js');
function createChatMessage(to, body) {
    return {
        handler: 'chat_message',
        id: 'e4e72b1f-46f5-4156-b04e-ebdb84a2c1c2',
        to,
        body,
        type: 'text'
    };
}
const createMainImageMessage = (roomName, imageURL) => {

    return {
        handler: 'room_message',
        id: 'TclBVHgBzPGTMRTNpgWV',
        type: 'image',
        room: roomName,
        url: imageURL,
        length: '',
        body: ''
    };
};

const createRoomMessage = (roomName, body) => {
    return {
        handler: 'room_message',
        id: 'TclBVHgBzPGTMRTNpgWV', // يمكن استخدام ثابت مثل MESSAGE_ID
        room: roomName,
        type: 'text',
        body,
        url: '',
        length: '',
    };
};

/**
 * توصيل غرفة واحدة
 */
function connectRoom(room, type = 'other') {
    const ws = new WebSocket('wss://chatp.net:5333/server');
    ws.roomInfo = room;
    // roomSockets[room.roomName] = ws;
    addRoomSocket(room.roomName, ws); // ✅ تسجيل الاتصال في socketStore

    ws.on('open', () => {
        startKeepAlive(ws, room.roomName);
        ws.send(JSON.stringify({
            handler: 'login',
            username: room.username,
            password: room.password,
            session: 'PQodgiKBfujFZfvJTnmM',
            sdk: '25',
            ver: '332',
            id: 'xOEVOVDfdSwVCjYqzmTT',
        }));
    });

    ws.on('message', (msg) => {
        try {
            const data = JSON.parse(msg);

            // تسجيل الدخول بنجاح
            if (data.handler === 'login_event' && data.type === 'success') {
                setTimeout(() => {
                    ws.send(JSON.stringify({
                        handler: 'room_join',
                        id: 'QvyHpdnSQpEqJtVbHbFY',
                        name: room.roomName,
                    }));
                }, 1000);
            }


            if (data.handler === 'room_event' && data.type === 'you_joined') {
                if (type === 'silent') return;

                const roomName = data.name;
                const username = room.username;
                const usersInRoom = data.users || [];


                try {
                    const fs = require('fs');
                    const path = require('path');
                    const otherBotsPath = path.join(__dirname, '../data/otherBots.json');

                    // تحميل الملف الحالي
                    let bots = [];
                    if (fs.existsSync(otherBotsPath)) {
                        bots = JSON.parse(fs.readFileSync(otherBotsPath, 'utf8'));
                    }

                    // البحث عن البوت في الملف
                    const botIndex = bots.findIndex(b => b.username === username && b.roomName === roomName);

                    if (botIndex !== -1) {
                        // تحديث قائمة المستخدمين
                        bots[botIndex].users = usersInRoom.map(u => ({
                            username: u.username,
                            role: u.role
                        }));
                    } else {
                        // لو البوت غير موجود (إضافة جديدة)
                        bots.push({
                            username,
                            password: room.password,
                            roomName,
                            master: room.master || '',
                            users: usersInRoom.map(u => ({
                                username: u.username,
                                role: u.role
                            }))
                        });
                    }

                    // حفظ الملف
                    fs.writeFileSync(otherBotsPath, JSON.stringify(bots, null, 2), 'utf8');

                } catch (err) {
                    console.error('⚠️ خطأ أثناء تحديث otherBots.json:', err.message);
                }
            }

            // 📥 عند دخول البوت أو المستخدمين الغرفة
            /* ==========================================================
    📥 عند دخول البوت للغرفة (you_joined)
    ========================================================== */
            if (data.handler === 'room_event' && data.type === 'you_joined') {
                if (type === 'silent') return;
                startPhoenixSpawner(ws); // 🌟 يبدأ إرسال الفونيكس كل نصف ساعة
                startAutoCoinGame();
                startAutoAttackDefenseGame();
                // startAutoMusic(ws);

                // داخل ws.on('message', (msg) => { ... })
                const roomName = data.name;
                const users = data.users || [];

                updateOtherBotUsers(roomName, (otherBots) => {
                    const index = otherBots.findIndex(r => r.roomName === roomName);

                    if (index !== -1) {
                        otherBots[index].users = users.map(u => ({
                            username: u.username,
                            role: u.role
                        }));
                    } else {
                        otherBots.push({
                            roomName,
                            username: room.username,
                            password: room.password,
                            users: users.map(u => ({
                                username: u.username,
                                role: u.role
                            }))
                        });
                    }
                });

            }




            if (data.handler === 'room_event' && data.type === 'user_joined') {
                if (type === 'silent') return;

                handleUserJoinWelcome(ws, data);

                const roomName = data.name;
                const username = data.username;
                updateRecentUsers(roomName, username);

                const role = data.role || 'member';

                updateOtherBotUsers(roomName, (otherBots) => {
                    const roomIndex = otherBots.findIndex(r => r.roomName === roomName);
                    if (roomIndex === -1) return;

                    const roomBot = otherBots[roomIndex];
                    const users = roomBot.users || [];
                    if (!users.some(u => u.username === username)) {
                        users.push({ username, role });
                        roomBot.users = users;
                    }

                    const autoBan = roomBot.autoBan || {};
                    const { newEmails, roleNone } = autoBan;

                    const banUser = (reason) => {
                        const msg = {
                            handler: "room_admin",
                            id: "crom",
                            type: "change_role",
                            room: roomName,
                            t_username: username,
                            t_role: "outcast"
                        };
                        ws.send(JSON.stringify(msg));
                        sendRoomMessage(ws, `🚫 تم حظر ${username} تلقائيًا (${reason})`);

                        try {
                            if (typeof logAction === 'function') logAction(roomName, 'AutoBan', username, reason);
                        } catch { }
                    };

                    const today = new Date().toISOString().split('T')[0]; // yyyy-mm-dd

                    // ✅ 1. فحص الرتبة
                    if (roleNone?.enabled && role === 'none' && roleNone.date === today) {
                        banUser('role none');
                        return;
                    }

                    // ✅ 2. فحص الحسابات الجديدة عبر تاريخ التسجيل
                    if (newEmails?.enabled && newEmails.date === today) {

                        fetchUserProfile({
                            username: 'hb_bot',
                            password: '12345678',
                            targetId: username,
                        })
                            .then(profile => {
                                console.log('📄 بيانات البروفايل:', profile);

                                const regDateStr = profile?.reg_date?.trim() || '';
                                if (!regDateStr) return;

                                const [year, month, day] = regDateStr.split('-').map(Number);
                                const regDate = new Date(year, month - 1, day);

                                const now = new Date();
                                const sameDay =
                                    regDate.getFullYear() === now.getFullYear() &&
                                    regDate.getMonth() === now.getMonth() &&
                                    regDate.getDate() === now.getDate();

                                if (sameDay) {
                                    banUser(`new account (registered today: ${regDateStr})`);
                                }
                            })
                            .catch(err => {
                                console.error('❌ فشل جلب البروفايل:', err.message);
                            });
                    }
                });
            }




            /* ==========================================================
               ========================================================== */


            // 📤 عند خروج مستخدم من الغرفة
            if (data.handler === 'room_event' && data.type === 'user_left') {
                if (type === 'silent') return;

                const username = data.username;
                const roomName = data.name;

                // تحقق أن الحدث يخص البوت نفسه
                if (username === room.username) {
                    // تحقق من حالة الاتصال
                    if (ws.readyState !== WebSocket.OPEN) {
                        setTimeout(() => connectRoom(room), 3000);
                    } else {
                    }
                    return; // لا تتابع تحديث الملفات
                }

                // باقي الأحداث الخاصة بالمستخدمين العاديين
                updateOtherBotUsers(roomName, (otherBots) => {
                    const roomIndex = otherBots.findIndex(r => r.roomName === roomName);
                    if (roomIndex !== -1 && Array.isArray(otherBots[roomIndex].users)) {
                        otherBots[roomIndex].users = otherBots[roomIndex].users.filter(u => u.username !== username);
                    }
                });

            }


            if (data.handler === 'room_event') {
                if (type === 'silent') return;

                const fromUser = data.from;
                // const body = (data.body || '').trim();
                const bodyRaw = data.body || '';
                const body = bodyRaw.trim();          // إزالة المسافات من البداية والنهاية
                const bodyLower = body.toLowerCase(); // تحويل كل الحروف لصغيرة لتسهيل المقارنة
                const roomName = data.room || data.name; // دعم الحالتين
                const wsBotInfo = ws.roomInfo; // بيانات البوت المتصل بهذا الـ WS
                const username = data.from;
                const lastActions = loadLastActions();

                // 🔍 تحميل قائمة otherBots
                const otherBots = loadOtherBots() || [];

                // 🔹 التأكد من أن البوت الحالي موجود فعلاً في ملف otherBots بنفس الغرفة
                const matchedBot = otherBots.find(
                    b => b.username === wsBotInfo?.username && b.roomName === roomName
                );



                // ❌ لو مفيش بوت مطابق — تجاهل
                if (!matchedBot) {
                    return;
                }


                // ✅ أوامر البوت فقط لو تحقق التطابق
                if (body === 'info') {
                    sendRoomMessage(ws, `ℹ️ أنا ${matchedBot.username} المسؤول عن الغرفة ${matchedBot.roomName}`);
                }
                else if (body === '!ping') {
                    sendRoomMessage(ws, `🏓 Pong! (${matchedBot.username})`);
                }
                else if (body.startsWith('like@') || body.startsWith('com@')) {
                    handleMusicCommands(ws, data); // سيقوم الآن بمعالجة اللايك أو الكومنت
                } else if (body === '.likes') {
                    handleMusicCommands(ws, data); // سيقوم الآن بمعالجة اللايك أو الكومنت

                }
                // else if (data.room === '𝕍𝕠𝕚𝕕-pvt') {

                //     // sendRoomMessage(ws, `🏓 Pong! (${matchedBot.username})`);
                // }
                // ====================== فك الحظر عند كتابة .u ======================





                // عند تغيير الرتبة
                else if (data.handler === 'room_event' && data.type === 'role_changed') {
                    const { t_username, new_role, old_role, name: roomName } = data;

                    if (new_role === 'outcast') {
                        if (!bannedUsers[roomName]) bannedUsers[roomName] = [];

                        // حفظ الرتبة القديمة بشكل صريح، أو member لو غير موجودة
                        bannedUsers[roomName].push({
                            username: t_username,
                            oldRole: old_role && old_role !== 'none' ? old_role : 'member'
                        });

                        console.log(`🚫 تم حظر ${t_username} في غرفة: ${roomName} (الرتبة السابقة: ${old_role || 'member'})`);
                    }
                }

                // أمر فك الحظر بالترتيب عند كتابة ".u"
                else if (body === ".u") {
                    const roomBans = bannedUsers[roomName];
                    if (!roomBans || roomBans.length === 0) {
                        sendRoomMessage(ws, "⚠️ لا يوجد محظورين لفك الحظر في هذه الغرفة.");
                        return;
                    }

                    const lastBanned = roomBans.pop();
                    const targetUsername = lastBanned.username;
                    const oldRole = lastBanned.oldRole || "member"; // ضمان استخدام الرتبة القديمة

                    console.log(`♻️ جاري فك الحظر عن: ${targetUsername}`);

                    const sockets = getAllRoomSockets();
                    const roomSocket = sockets[roomName];

                    if (!roomSocket || roomSocket.readyState !== 1) {
                        console.log("❌ لا يوجد اتصال نشط مع الغرفة:", roomName);
                        sendRoomMessage(ws, "❌ لا يوجد اتصال نشط مع هذه الغرفة.");
                        return;
                    }

                    const payload = {
                        handler: "room_admin",
                        id: "crom",
                        type: "change_role",
                        room: roomName,
                        t_username: targetUsername,
                        t_role: oldRole // إعادة الرتبة الأصلية وليس none
                    };

                    console.log("📤 إرسال رسالة فك الحظر للسيرفر:", payload);
                    roomSocket.send(JSON.stringify(payload));

                    sendRoomMessage(ws, `♻️ تم فك الحظر عن @${targetUsername} وأعيدت له رتبة ${oldRole}`);
                }



                else if (
                    bodyLower.startsWith('.ps') ||
                    bodyLower.startsWith('شغل') ||
                    bodyLower.startsWith('غني') ||
                    bodyLower.startsWith('تشغيل') ||
                    bodyLower.startsWith('بحث') ||
                    bodyLower.startsWith('.sh') ||

                    bodyLower.startsWith('غنى')
                ) {
                    console.log('🎵 Music command detected:', body); // يطبع كل الرسائل اللي تطابق الأمر
                    try {
                        handleMusicCommands(ws, data);             // استدعاء الدالة الخاصة بتشغيل الموسيقى
                    } catch (err) {
                        console.error('❌ Error in handleMusicCommands:', err.message);
                        const errorMsg = createRoomMessage(data.room, '❌ حدث خطأ عند تشغيل الموسيقى.');
                        ws.send(JSON.stringify(errorMsg));
                    }
                }
                // ====================== فك الحظر عند كتابة .u ======================




                else if (body === '.r' || body === '.nx' || /^i[@ ]\d+$/i.test(body)) {
                    handleRecentUsersCommand(ws, data.room, body, data.from, sendRoomMessage);
                }


                else if (body.startsWith('mas@') || body.startsWith('delmass@') || body.startsWith('remass@')) {
                    handleAdminCommands(ws, data);
                }
                else if (
                    body.startsWith('autoban') ||
                    body.startsWith('automember') ||
                    body.startsWith('welcome') ||
                    body.startsWith('games') ||
                    body.startsWith('gifts') ||
                    body.startsWith('radio') ||
                    body.startsWith('welcome_msg@') ||
                    body.startsWith('b@') ||   // ✅ أمر مختصر جديد لتفعيل/إيقاف AutoBan التفاعلي
                    ['1', '2'].includes(body)  // ✅ لالتقاط رد الماستر برقم الاختيار
                ) {
                    handleBotSettings(ws, data);
                }
                else if ((data.body || '').startsWith('flood@')) {
                    handleFloodCommand(ws, data);
                    return;
                }
                else if (
                    body.startsWith('addadmin@') ||
                    body.startsWith('deladmin@')
                ) {
                    handleBotAdmins(ws, data);
                }
                else if (data.body && (data.body.startsWith('p@') || data.body.startsWith('P@'))) {
                    const targetId = data.body.split('@')[1]?.trim();

                    if (!targetId) {
                        const errorMsg = createRoomMessage(data.room, '❌ Please provide a valid username after p@');
                        ws.send(JSON.stringify(errorMsg));
                        return;
                    }

                    fetchUserProfile({
                        username: 'hb_bot',
                        password: '12345678',
                        targetId: targetId,
                    })
                        .then(profile => {
                            console.log('✅ Profile data:', profile);

                            const profileImage = profile.photo_url || 'https://cdn.chatp.net/default_profile.png';

                            // ✅ رسالة الصورة في الغرفة
                            const roomImageMessage = createMainImageMessage(data.room, profileImage);
                            ws.send(JSON.stringify(roomImageMessage));

                            // ✅ نص بيانات البروفايل
                            // تحقق إذا كان المستخدم Online
                            const isOnline = profile.last_activity === '-1' ? '🟢 Online' : '⚫ Offline';

                            // تحقق من نص الحالة إذا كان طويل
                            const statusText = profile.status
                                ? (profile.status.length > 100 ? 'Long status message' : profile.status)
                                : 'No status';

                            // تحقق من الجنس
                            const genderText = profile.gender === '1' ? '♂️ Male' : profile.gender === '2' ? '♀️ Female' : '❓ Unknown';

                            // تحقق من حالة VIP
                            const vipText = profile.is_vip === '1' ? '💎 Yes' : '❌ No';

                            // نص الرسالة النهائي
                            const profileInfo =
                                `━━━━━━━━━━━━━━━━
👤 𝗣𝗿𝗼𝗳𝗶𝗹𝗲 𝗜𝗻𝗳𝗼
━━━━━━━━━━━━━━━━
🆔 Username: ${profile.type}
🆕 User ID: ${profile.user_id}
🌐 Country: ${profile.country || 'N/A'}
🚻 Gender: ${genderText}
👁️ Views: ${profile.views}
🎁 Sent Gifts: ${profile.sent_gifts}
🎉 Received Gifts: ${profile.received_gifts}
👥 Friends: ${profile.roster_count}
💎 VIP: ${vipText}
🔋 Status: ${statusText}
📅 Registered: ${profile.reg_date}
📶 Status: ${isOnline}
━━━━━━━━━━━━━━━━`;


                            // ✅ إرسال المعلومات في الغرفة
                            const roomMessage = createRoomMessage(data.room, profileInfo);
                            ws.send(JSON.stringify(roomMessage));

                            // ✅ إرسال في الخاص إلى الشخص المستهدف

                            // تحميل بيانات المستخدمين من ملف users.json
                            const users = loadUsers();
                            const targetUser = users.find(u => u.username === targetId);

                            // تحقق إذا كان المستخدم مفعّل التنبيه عند البحث عنه
                            if (targetUser && targetUser.vip === true) {

                                const notifyText = `📢 تم البحث عنك بواسطة "${data.from}" داخل الغرفة "${data.room}".`
                                console.log(notifyText, 'fallbackText');

                                const notifyMessage = createChatMessage(targetId, notifyText);
                                ws.send(JSON.stringify(notifyMessage));

                            } else {
                                // إرسال إشعار للباحث أن هذا الشخص لا يفعّل التنبيهات
                                const adminName = 'ا◙☬ځُــۥـ☼ـڈ◄أڵـــســمـــٱ۽►ـۉد☼ــۥــۓ☬◙ا';

                                const fallbackText = `👁️ تم البحث عن ملفك الشخصي بواسطة أحد الأشخاص.\n📩 للتفاصيل أو الاعتراض، يمكنك التواصل مع "${adminName}".`

                                const fallbackMessage = createChatMessage(targetId, fallbackText);
                                ws.send(JSON.stringify(fallbackMessage));
                            }
                        })
                        .catch(error => {
                            console.error('❌ Error fetching profile:', error);
                            const errorMsg = createRoomMessage(data.room, '❌ Failed to fetch profile. Please try again.');
                            ws.send(JSON.stringify(errorMsg));
                        });
                }

                else if (
                    body.startsWith('ver@') ||       // إضافة أو توثيق مستخدم
                    body.startsWith('points@') ||
                    body.startsWith('unver@') ||
                    body.startsWith('vip@') ||
                    body.startsWith('unvip@') ||    // إضافة نقاط
                    body.startsWith('info@') ||      // عرض بيانات المستخدم
                    body.startsWith('blk@') ||       // حظر مستخدم
                    body.startsWith('unblk@')) {
                    handleUserCommands(ws, data);
                } else if
                    (
                    body.startsWith('msg#')       // ✅ الأمر الجديد لإرسال رسالة لكل الغرف
                ) {
                    handleMasterMsg(ws, data);
                } else if (
                    body.trim() === '.s'             // ✅ أمر الهدية أو السحب
                ) {

                    handleSpinCommand(ws, data);
                } else if (
                    body.startsWith('is@')       // الأمر الجديد للبحث عن المستخدم
                ) {
                    handleUserSearchCommand(ws, data);
                }
                else if (
                    body === 'كتابة' || body === 'كتابه' || body === 'ملك'    // الأمر الجديد للبحث عن المستخدم
                ) {
                    handleCoinChoice(ws, data);
                }
                else if (
                    body === 'هجوم' || body === 'دفاع'    // الأمر الجديد للبحث عن المستخدم
                ) {
                    handlePlayerChoice(ws, data);
                }



                else if (body.trim() === '.iv') {
                    handleInventoryCommand(ws, data);
                } else if (body.startsWith('bomb@')) {
                    handleBombCommand(ws, data);
                }
                else if (
                    body.trim() === 'جوكر' ||
                    ['4', '5', '6'].includes(body.trim())
                ) {
                    handleJokerCommand(ws, data);
                }
                if (body.toLowerCase() === 'استثمار' || body.toLowerCase() === 'مضاربة' || body.toLowerCase() === 'حظ') {
                    handleInvestmentGame(ws, data);
                }
                if (body === 'نرد' || body === 'dice') {
                    handleDice(ws, data);
                }
                if (body.startsWith('roll@')) startVote(ws, data);
if (/^v@[1-3]$/.test(body)) {
    vote(ws, data);
}
                 if (body.startsWith('c')) cancelVote(ws, data); // لإلغاء التصويت
 if (body.startsWith('rt')) {
        // إعادة إرسال التصويت مرة واحدة فقط من منشئ التصويت
        resendVote(ws, data);
    }
    if (body.startsWith('ai@') || body.startsWith('Ai@') ) {
          handleReplay(ws, data);

}
// if (body.startsWith('replay@')) {
//     console.log("Replay command detected from:", data.from);
//     if (data.from === "ا◙☬ځُــۥـ☼ـڈ◄أڵـــســمـــٱ۽►ـۉد☼ــۥــۓ☬◙ا") {
//         console.log("✅ المرسل هو المستخدم المسموح، يتم تنفيذ handleReplay");
//         handleReplay(ws, data);
//     } else {
//         console.log("❌ المرسل غير مصرح له بالرد عبر replay@");
//     }
// }

    if (body.startsWith('show@')) showVoters(ws, data);
                if (body === "سيف" || body === "درع") {
                    handleSwordShield(ws, data);
                }


                //    if (data.body && data.body.startsWith('svip@')) {
                //         handleSvipGiftCommand(data, ws, data.from);
                //     }




                // ====================== نصوص ======================
                if (data.type !== "image" && data.body) {
                    const body = data.body.trim();

                    // 1) منشن عادي
                    if (body.includes('@') && !body.startsWith('svip@')) {

                        // نفذ دالة المنشن مباشرة
                        handlePrivateMention(ws, data);

                        // خزّن المهمة لتنفيذها عند الصورة أيضًا
                        lastActions[username] = {
                            action: "mention",
                            target: body.replace('@', '').trim()
                        };
                        saveLastActions(lastActions);
                        return;
                    }

                    // 2) svip@
                    if (body.startsWith('svip@')) {

                        // نفذ دالة الهدايا مباشرة
                        handleSvipGiftCommand(data, ws, username);

                        // خزّن المهمة لتنفيذها عند الصورة أيضًا
                        lastActions[username] = {
                            action: "svip",
                            target: body.replace('svip@', '').trim()
                        };
                        saveLastActions(lastActions);
                        console.log(`[DEBUG] Stored svip action for ${username}`);
                        return;
                    }
                }

                // ====================== صورة ======================
                if (data.type === "image") {

                    if (!lastActions[username]) {
                        return;
                    }

                    const { action, target } = lastActions[username];

                    if (action === "mention") {
                        handlePrivateMention(ws, {
                            ...data,
                            body: '@' + target
                        });
                        clearUserAction(username);
                        return;
                    }

                    if (action === "svip") {
                        handleSvipImage({
                            ...data,
                            body: 'svip@' + target
                        }, username);
                        clearUserAction(username);
                        return;
                    }
                }






                // إذا كانت رسالة تحتوي على صورة
                // if (data.type === 'image') {
                //     handleSvipImage(data, data.from);
                // }
                else if (body.startsWith('FD@')) {
                    handleFDCommand(body, sendRoomMessage, ws, roomName);
                }
                // 💰 لعبة الراتب والوظائف
                else if (body === 'راتب') {
                    handleSalaryCommand(ws, data);
                }



                else if (body.trim() === '.iv') {
                    handleInventoryCommand(ws, data);
                } else if (body.startsWith('bomb@')) {
                    handleBombCommand(ws, data);
                }
                else if (['1', '2', '3'].includes(body.trim())) {
                    handleColorResponse(ws, data);
                } else if (body.toLowerCase() === "help" || body.toLowerCase() === ".nx") {
                    handleHelpCommand(data.from, body, ws);
                }

                else if (body.trim() === '.d') {
                    handleManualDefuse(ws, data);
                }
                else if (body.trim() === '.r') {
                    handleReflectBomb(ws, data);
                }
                // if (body.startsWith('play ') || body.startsWith('تشغيل ')) {
                //     handleMusicCommands(ws, data);
                // }
                // 🎮 لعبة الفواكه (الإيموجي)
                else if (
                    EMOJIS.includes(body.trim()) &&         // الرسالة إيموجي واحد فقط
                    !loadBots().includes(data.from)         // المرسل ليس بوت
                ) {
                    handleEmojiGame(ws, data);
                }





                else if (body === '.cc') {
                    handlePointsCommand(ws, data);
                }
                else if (body === '.gfg') {
                    handleGiftCommands(ws, data);
                } else if (body.startsWith('gf@')) {
                    handleGiftCommands(ws, data);
                } else if (body === 'shot' || body === 'شوت') {
                    handleShotCommand(ws, data);
                } else if (body === '.list') {
                    handlePhoenixList(ws, data);
                }
                // else if (body.includes('@')) {

                //     handlePrivateMention(ws, data); // ← هنا بنستدعيها لما الرسالة تحتوي على إشارة
                // } 
                // else if (data.type === 'image') {
                //     handlePrivateMention(ws, data); // ← هنا بنستدعيها لما الرسالة تحتوي على إشارة
                // }







                else if (body.startsWith('!say ')) {
                    const text = body.slice(5).trim();
                    if (text) sendRoomMessage(ws, `🗣️ ${text}`);
                }
                else if (body === '!help') {
                    sendRoomMessage(ws, `📜 أوامر متاحة:
!ping - اختبار الاتصال
info - معلومات عن البوت
!say <نص> - جعل البوت يتحدث`);
                } else if (controlTrigger.test(body)) {
                    console.log(`🟦 Control Command Used: "${body}" by ${data.from} in room ${data.room}`);

                    handleRoomControlCommand(data.from, data.room, body, ws);
                }

            }


        } catch (e) {
            console.error('⚠️ خطأ في رسالة الغرفة:', e.message);
        }
    });


    ws.on('close', (code) => {
        removeRoomSocket(room.roomName); // ✅ إزالة الغرفة من التخزين عند الإغلاق

        setTimeout(() => {
            // إعادة الاتصال فقط إذا الغرفة موجودة في الملفات
            const currentSilent = loadSilentRooms();
            const currentOther = loadOtherBots();

            if (currentSilent.some(r => r.roomName === room.roomName && r.username === room.username) ||
                currentOther.some(r => r.roomName === room.roomName && r.username === room.username)) {
                connectRoom(room);
            }
        }, 5000);
    });
}






/**
 * توصيل جميع الغرف تلقائيًا عند تشغيل البوت
 */
function connectAllRooms() {
    const silentRooms = loadSilentRooms();
    const otherBots = loadOtherBots();

    silentRooms.forEach(room => connectRoom(room));
    otherBots.forEach(room => connectRoom(room));
}

// module.exports = { connectRoom, connectAllRooms, roomSockets };
module.exports = { connectRoom, connectAllRooms };
