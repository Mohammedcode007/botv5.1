
const WebSocket = require('ws');

function fetchUserProfile({ username, password, targetId, targetType = 'ƒåȟåď' }) {
    const WEBSOCKET_URL = 'wss://chatp.net:5333/server';
const DEFAULT_SESSION = 'PQodgiKBfujFZfvJTnmM';
const DEFAULT_SDK = '25';
const DEFAULT_VER = '332';
const DEFAULT_ID = 'xOEVOVDfdSwVCjYqzmTT';
    return new Promise((resolve, reject) => {
        const socket = new WebSocket(WEBSOCKET_URL);

        socket.onopen = () => {

            // 🛰️ طباعة معلومات الاتصال بالكامل
            printSocketInfo(socket);

            const loginMessage = {
                handler: 'login',
                username,
                password,
                session: DEFAULT_SESSION,
                sdk: DEFAULT_SDK,
                ver: DEFAULT_VER,
                id: DEFAULT_ID
            };

            socket.send(JSON.stringify(loginMessage));
        };

        socket.onmessage = (event) => {

            let data;
            try {
                data = JSON.parse(event.data);
            } catch (err) {
                console.error('❌ Error parsing message:', err);
                return;
            }

            // التحقق من نجاح تسجيل الدخول

                const profileRequest = {
                    handler: 'profile_other',
                    type: targetType,
                    id: targetId
                };

                socket.send(JSON.stringify(profileRequest));
            

            // استقبال بيانات الصفحة الشخصية
            if (data.handler === 'profile_other') {
                resolve(data);

                socket.close();
            }
        };

        socket.onerror = (error) => {
            console.error('❌ WebSocket error:', error);
            reject(error);
        };

        socket.onclose = (event) => {
            console.log('🔌 Connection closed:', {
                code: event.code,
                reason: event.reason,
                wasClean: event.wasClean
            });
        };
    });
}


// ✅ دالة طباعة معلومات الاتصال
function printSocketInfo(socket) {
    console.log('================= 🌐 WebSocket Connection Info =================');
    console.log('URL:', socket.url || WEBSOCKET_URL);
    console.log('Protocol:', socket._protocol || 'N/A');

    if (socket._socket) {
      
    } else {
        console.log('⚠️ Socket not fully established yet.');
    }

    console.log('Ready State:', socket.readyState);
    console.log('==============================================================');
}

module.exports = { fetchUserProfile };

