const fs = require('fs');
const path = require('path');
const WebSocket = require('ws');

const silentRoomsFile = path.join(__dirname, '../data/silentRooms.json');

function loadSilentRooms() {
    if (!fs.existsSync(silentRoomsFile)) return [];
    try {
        return JSON.parse(fs.readFileSync(silentRoomsFile, 'utf8'));
    } catch {
        return [];
    }
}

function saveSilentRooms(data) {
    fs.writeFileSync(silentRoomsFile, JSON.stringify(data, null, 2));
}

function loadOtherBots() {
    try {
        const filePath = path.join(__dirname, '../data/otherBots.json');
        if (!fs.existsSync(filePath)) return [];
        return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    } catch {
        return [];
    }
}

function saveOtherBots(data) {
    try {
        const filePath = path.join(__dirname, '../data/otherBots.json');
        fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
    } catch (err) {
        console.error('Error saving other bots:', err.message);
    }
}


/**
 * دالة إرسال رسالة إلى الغرفة المرتبطة بالـ WebSocket الحالي
 */
function sendRoomMessage(ws, text) {
    try {
        // 🔍 طباعة حالة الاتصال والبيانات الحالية
      
        // تحقق من أن الاتصال مفتوح
        if (!ws || ws.readyState !== WebSocket.OPEN) {
            console.log('⚠️ لا يمكن الإرسال — الاتصال غير مفتوح أو غير صالح');
            return;
        }

        // استخراج اسم الغرفة من خصائص ws
        const roomName = ws.roomInfo?.roomName;
        if (!roomName) {
            console.log('⚠️ لا توجد معلومات عن الغرفة في هذا الـ WebSocket');
            return;
        }

        // تجهيز البيانات للإرسال
        const messageData = {
            handler: 'room_message',
            id: 'TclBVHgBzPGTMRTNpgWV', // ثابت عشوائي، يمكن تغييره لاحقًا
            room: roomName,
            type: 'text',
            body: text,
            url: '',
            length: ''
        };

        // إرسال الرسالة
        ws.send(JSON.stringify(messageData));

    } catch (err) {
        console.error('❌ خطأ أثناء إرسال الرسالة:', err.message);
    }
}


module.exports = { loadSilentRooms, saveSilentRooms,loadOtherBots, saveOtherBots,sendRoomMessage };
