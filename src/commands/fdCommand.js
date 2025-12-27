// =======================================================
// 🧨 FD Command - دخول وخروج متكرر وإرسال رسالة بسرعة محددة
// =======================================================

const WebSocket = require('ws');

// دالة لتوليد ID عشوائي لكل عملية
function randomId(length = 10) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let id = '';
    for (let i = 0; i < length; i++) id += chars.charAt(Math.floor(Math.random() * chars.length));
    return id;
}

// =======================================================
// دالة التنفيذ
// =======================================================
function connectAndSend(user, pass, room, message, times, speed) {
    let count = 0;

    const interval = setInterval(() => {
        if (count >= times) {
            clearInterval(interval);
            console.log(`✅ انتهى المستخدم ${user}`);
            return;
        }

        const wsFlood = new WebSocket('wss://chatp.net:5333/server');

        wsFlood.on('open', () => {
            wsFlood.send(JSON.stringify({
                handler: 'login',
                username: user,
                password: pass,
                session: 'PQodgiKBfujFZfvJTnmM',
                sdk: '25',
                ver: '332',
                id: 'xOEVOVDfdSwVCjYqzmTT',
            }));
        });

        wsFlood.on('message', (msg) => {
            try {
                const data = JSON.parse(msg);

                // ✅ عند نجاح تسجيل الدخول
                if (data.handler === 'login_event' && data.type === 'success') {
                    wsFlood.send(JSON.stringify({
                        handler: 'room_join',
                        id: 'QvyHpdnSQpEqJtVbHbFY',
                        name: room,
                    }));
                }

                // ✅ بعد الانضمام للغرفة
                if (data.handler === 'room_event' && data.type === 'you_joined') {
                    setTimeout(() => {
                        // 📨 إرسال الرسالة
                        wsFlood.send(JSON.stringify({
                            handler: 'room_message',
                            id: 'TclBVHgBzPGTMRTNpgWV',
                            type: 'text',
                            url: '',
                            length: '',
                            room: room,
                            body: message,
                        }));
                        console.log(`💬 ${user} أرسل: ${message}`);

                        // ⏏️ خروج بعد ثانية واحدة
                        setTimeout(() => {
                            const leaveMsg = {
                                handler: "room_leave",
                                id: randomId(),
                                name: room
                            };
                            wsFlood.send(JSON.stringify(leaveMsg));
                            console.log(`🚪 ${user} خرج من الغرفة ${room}`);
                            wsFlood.close();
                        }, 1000);

                    }, 500);
                }

            } catch (err) {
                console.error(`⚠️ خطأ في ${user}:`, err.message);
            }
        });

        wsFlood.on('close', () => {
            console.log(`🔌 ${user} قطع الاتصال`);
        });

        count++;
    }, speed); // ⏱️ الفاصل الزمني (سرعة الدخول والخروج)
}


// =======================================================
// دالة التعامل مع أمر FD@
// =======================================================
function handleFDCommand(body, sendRoomMessage, ws, roomName) {
    if (!body.startsWith('FD@')) return false;

    const parts = body.split('@');
    if (parts.length < 7) {
        sendRoomMessage(ws, `❌ الصيغة غير صحيحة\n📘 مثال: FD@user1,user2@pass@room@msg@5@1000`);
        return true;
    }

    const users = parts[1].split(',');
    const pass = parts[2];
    const room = parts[3];
    const msg = parts[4];
    const times = parseInt(parts[5]);
    const speed = parseInt(parts[6]); // السرعة بالمللي ثانية

    sendRoomMessage(ws, `🚀 بدأ تنفيذ أمر FD على ${users.length} مستخدم لمدة ${times} مرة بسرعة ${speed}ms ...`);

    users.forEach(u => {
        connectAndSend(u.trim(), pass, room, msg, times, speed);
    });

    return true;
}


// =======================================================
// 📤 التصدير
// =======================================================
module.exports = {
    handleFDCommand
};
