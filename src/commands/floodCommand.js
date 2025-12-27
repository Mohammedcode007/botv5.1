const { sendPrivate } = require('../utils/websocketUtils');
const { sendRoomMessage } = require('../utils/fileUtils');
const WebSocket = require('ws');

/* ==========================================================
   🧩 Flood command handler
========================================================== */
function handleFloodCommand(socket, data) {
    const body = (data.body || '').trim();
    const sender = data.from;

    // ✅ Pattern: flood@content@user@count@interval
    if (!body.startsWith('flood@')) return;

    const parts = body.split('@');
    if (parts.length < 4) {
        sendRoomMessage(socket, `⚠️ @${sender}, usage: flood@link_or_text@user@count@interval`);
        return;
    }

    const content = parts[1];
    const target = parts[2];
    const count = parseInt(parts[3]) || 1;
    const interval = parseInt(parts[4]) * 1000 || 2000; // default 2s between messages

    // ✅ Check WebSocket state
    if (socket.readyState !== WebSocket.OPEN) {
        sendRoomMessage(socket, `⚠️ @${sender}, socket not open.`);
        return;
    }

    let sent = 0;

    const isImage = /^https?:\/\/.*\.(jpg|jpeg|png|gif|webp)$/i.test(content);

    const intervalId = setInterval(() => {
        if (sent >= count) {
            clearInterval(intervalId);
            sendRoomMessage(socket, `✅ Flood finished: sent ${count} to @${target}`);
            return;
        }

        if (isImage) {
            // 🖼️ Send image
            const msg = {
                handler: 'chat_message',
                id: Date.now().toString(),
                to: target,
                type: 'image',
                url: content,
                body: '',
            };
            socket.send(JSON.stringify(msg));
        } else {
            // 💬 Send text
            sendPrivate(socket, target, `💣 @${sender}: ${content}`);
        }

        sent++;
    }, interval);

    sendRoomMessage(socket, `🚀 @${sender} started flood → @${target} (${count}x every ${interval / 1000}s)`);
}

/* ==========================================================
   ⚙️ Main export
========================================================== */
module.exports = { handleFloodCommand };
