// // commands/settingsCommands.js
// const { loadOtherBots, saveOtherBots, sendRoomMessage } = require('../utils/fileUtils');

// /**
//  * Handles bot settings commands (enable/disable features, edit welcome message)
//  * @param {WebSocket} ws
//  * @param {object} data
//  */
// function handleBotSettings(ws, data) {
//     if (!data || data.handler !== 'room_event') return;

//     const roomName = data.room || data.name;
//     const fromUser = data.from;
//     const bodyOriginal = (data.body || '').trim();
//     const body = bodyOriginal.toLowerCase();

//     const otherBots = loadOtherBots() || [];
//     const matchedBot = otherBots.find(
//         b => b.username === ws.roomInfo?.username && b.roomName === roomName
//     );
//     if (!matchedBot) return;

//     // فقط الماستر يقدر يعدّل الإعدادات
//     if (fromUser !== matchedBot.master) {
//         sendRoomMessage(ws, `⚠️ بس الماستر يقدر يعدّل إعدادات البوت.`);
//         return;
//     }

//     // 🟢 تعيين خريطة المفاتيح لتفادي مشاكل case-sensitive
//     const keyMap = {
//         autoban: 'autoBan',
//         automember: 'autoMember',
//         welcome: 'welcome',
//         games: 'games',
//         gifts: 'gifts',
//         radio: 'radio'
//     };

//     // تشغيل / إيقاف الإعدادات
//     for (const cmd of Object.keys(keyMap)) {
//         if (body.startsWith(`${cmd} `)) {
//             const action = body.split(' ')[1]?.trim();
//             const key = keyMap[cmd];
//             const section = matchedBot[key];

//             if (!section) {
//                 sendRoomMessage(ws, `⚠️ ${key} setting not found in bot config.`);
//                 return;
//             }

//             // كل الإعدادات الآن تحتوي على enabled
//             section.enabled = action === 'on';
//             saveOtherBots(otherBots);
//             sendRoomMessage(
//                 ws,
//                 `✅ ${key} has been turned ${action.toUpperCase()} in ${roomName}.`
//             );
//             return;
//         }
//     }

//     // ✏️ تعديل نص رسالة الترحيب
//     if (body.startsWith('welcome_msg@')) {
//         const newMessage = bodyOriginal.split('@')[1]?.trim();
//         if (!newMessage) {
//             sendRoomMessage(ws, `⚠️ Usage: welcome_msg@Your welcome message`);
//             return;
//         }

//         matchedBot.welcome.message = newMessage;
//         saveOtherBots(otherBots);
//         sendRoomMessage(ws, `💬 Welcome message updated successfully.`);
//     }
// }

// module.exports = { handleBotSettings };


// commands/settingsCommands.js
const { loadOtherBots, saveOtherBots, sendRoomMessage } = require('../utils/fileUtils');

// نخزن آخر طلب تفاعلي لكل ماستر
const pendingSelections = new Map();

/**
 * Handles bot settings commands (enable/disable features, edit welcome message)
 * @param {WebSocket} ws
 * @param {object} data
 */
function handleBotSettings(ws, data) {
    if (!data || data.handler !== 'room_event') return;

    const roomName = data.room || data.name;
    const fromUser = data.from;
    const bodyOriginal = (data.body || '').trim();
    const body = bodyOriginal.toLowerCase();

    const otherBots = loadOtherBots() || [];
    const matchedBot = otherBots.find(
        b => b.username === ws.roomInfo?.username && b.roomName === roomName
    );
    if (!matchedBot) return;

    // فقط الماستر يقدر يعدّل
    if (fromUser !== matchedBot.master) {
        sendRoomMessage(ws, `⚠️ بس الماستر يقدر يعدّل إعدادات البوت.`);
        return;
    }

    // 🟢 أمر البوت المختصر: b@on أو b@off
    if (body.startsWith('b@')) {
        const action = body.split('@')[1]?.trim();
        if (action !== 'on' && action !== 'off') {
            sendRoomMessage(ws, `⚠️ استخدم: b@on أو b@off`);
            return;
        }

        // لو الأمر b@off → نعطل النوعين معًا فورًا
        if (action === 'off') {
            if (!matchedBot.autoBan) matchedBot.autoBan = {};
            matchedBot.autoBan.newEmails = { enabled: false, date: new Date().toISOString().split('T')[0] };
            matchedBot.autoBan.roleNone = { enabled: false, date: new Date().toISOString().split('T')[0] };
            saveOtherBots(otherBots);

            sendRoomMessage(
                ws,
                `⛔ تم إيقاف AutoBan بالكامل (الإيميلات الجديدة والمستخدمين بدون رتبة) بتاريخ ${matchedBot.autoBan.newEmails.date}`
            );
            return;
        }

        // نخزن الحالة مؤقتًا لهذا الماستر عند b@on
        pendingSelections.set(fromUser, { action, roomName });
        sendRoomMessage(
            ws,
            `🔧 اختر نوع AutoBan لتفعيله:\n1️⃣ الإيميلات الجديدة\n2️⃣ المستخدمين بدون رتبة`
        );
        return;
    }

    // 🧭 متابعة الرد برقم الاختيار
    if (pendingSelections.has(fromUser) && ['1', '2'].includes(body)) {
        const { action, roomName } = pendingSelections.get(fromUser);
        pendingSelections.delete(fromUser);

        const bot = otherBots.find(
            b => b.username === ws.roomInfo?.username && b.roomName === roomName
        );
        if (!bot) return;

        if (!bot.autoBan) bot.autoBan = { enabled: false };
        if (!bot.autoBan.newEmails) bot.autoBan.newEmails = { enabled: false, date: null };
        if (!bot.autoBan.roleNone) bot.autoBan.roleNone = { enabled: false, date: null };

        let target = null;
        if (body === '1') target = bot.autoBan.newEmails;
        if (body === '2') target = bot.autoBan.roleNone;

        target.enabled = action === 'on';
        target.date = new Date().toISOString().split('T')[0];
        saveOtherBots(otherBots);

        const label = body === '1' ? 'الإيميلات الجديدة' : 'المستخدمين بدون رتبة';
        sendRoomMessage(
            ws,
            `✅ تم ${action === 'on' ? 'تفعيل' : 'إيقاف'} AutoBan (${label}) بتاريخ ${target.date}`
        );
        return;
    }

    // ✏️ تعديل رسالة الترحيب
    if (body.startsWith('welcome_msg@')) {
        const newMessage = bodyOriginal.split('@')[1]?.trim();
        if (!newMessage) {
            sendRoomMessage(ws, `⚠️ Usage: welcome_msg@Your welcome message`);
            return;
        }

        if (!matchedBot.welcome) matchedBot.welcome = { enabled: false, message: '' };
        matchedBot.welcome.message = newMessage;
        saveOtherBots(otherBots);
        sendRoomMessage(ws, `💬 Welcome message updated successfully.`);
    }
}

module.exports = { handleBotSettings };
