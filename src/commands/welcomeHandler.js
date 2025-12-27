const { loadOtherBots, sendRoomMessage } = require('../utils/fileUtils');

/**
 * ✅ handleUserJoinWelcome
 * ترسل رسالة ترحيب عند دخول مستخدم جديد إذا كانت الغرفة مفعّلة الترحيب
 */
function handleUserJoinWelcome(ws, data) {
    try {
        if (!data || data.handler !== 'room_event' || data.type !== 'user_joined') return;

        const roomName = data.name;
        const username = data.username;

        const otherBots = loadOtherBots();
        if (!Array.isArray(otherBots)) return;

        // ابحث عن إعدادات الغرفة الحالية
        const botRoom = otherBots.find(r => r.roomName === roomName);
        if (!botRoom || !botRoom.welcome || !botRoom.welcome.enabled) return;

        // النص الأصلي من إعدادات الغرفة
        let welcomeMsg = botRoom.welcome.message || `🌟 Welcome, ${username}!`;
        // let welcomeMsg =  `🌟 Welcome, ${username}!`;

        // 🔄 استبدال $ باسم المستخدم
        // مثال: "أهلاً بك $ في الغرفة" → "أهلاً بك محمد في الغرفة"
        welcomeMsg = welcomeMsg.replace(/\$/g, username);

        // إرسال الرسالة
        sendRoomMessage(ws, welcomeMsg);

    } catch (err) {
        console.error(`[WELCOME] ❌ Error: ${err.message}`);
    }
}

module.exports = { handleUserJoinWelcome };
