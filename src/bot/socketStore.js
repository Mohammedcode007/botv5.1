// bot/socketStore.js
// هذا الملف مسؤول عن حفظ جميع WebSocket الخاصة بالغرف

const roomSockets = {}; // { roomName: WebSocket }

function addRoomSocket(roomName, ws) {
    roomSockets[roomName] = ws;
    console.log(`[SOCKET_STORE] ✅ تم إضافة الغرفة ${roomName}`);
}

function removeRoomSocket(roomName) {
    delete roomSockets[roomName];
    console.log(`[SOCKET_STORE] ❌ تم حذف الغرفة ${roomName}`);
}

function getAllRoomSockets() {
    return roomSockets;
}

module.exports = {
    addRoomSocket,
    removeRoomSocket,
    getAllRoomSockets
};
