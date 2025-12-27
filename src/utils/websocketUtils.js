const WebSocket = require('ws');

function sendPrivate(socket, to, text) {
    if (socket.readyState === WebSocket.OPEN) {
        const msg = {
            handler: 'chat_message',
            id: 'e4e72b1f-46f5-4156-b04e-ebdb84a2c1c2',
            to,
            body: text,
            type: 'text',
        };
        socket.send(JSON.stringify(msg));
    }
}

function startKeepAlive(ws, name = 'socket') {
    const interval = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
            ws.ping();
        } else {
            clearInterval(interval);
        }
    }, 30000);
}

module.exports = { sendPrivate, startKeepAlive };
