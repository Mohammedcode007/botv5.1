
// const { sendRoomMessage } = require('../utils/fileUtils');
// const fs = require('fs');
// const path = require('path');
// const WebSocket = require('ws');

// const usersFilePath = path.join(__dirname, '../data/users.json');
// const pendingImageMentions = {}; // track pending image mentions

// /* ==========================================================
//    📂 Load users
// ========================================================== */
// function loadUsers() {
//     if (!fs.existsSync(usersFilePath)) return [];
//     try {
//         return JSON.parse(fs.readFileSync(usersFilePath, 'utf8'));
//     } catch {
//         return [];
//     }
// }

// function getUser(username) {
//     const users = loadUsers();
//     return users.find(u => u.username === username) || null;
// }

// /* ==========================================================
//    💬 Send private text
// ========================================================== */
// function sendPrivate(socket, to, text) {
//     if (socket.readyState === WebSocket.OPEN) {
//         const msg = {
//             handler: 'chat_message',
//             id: Date.now().toString(),
//             to,
//             body: text,
//             type: 'text',
//         };
//         socket.send(JSON.stringify(msg));
//     }
// }

// /* ==========================================================
//    🖼️ Send private image
// ========================================================== */
// function sendPrivateImage(socket, to, imageUrl, sender) {
//     if (socket.readyState !== WebSocket.OPEN) return;

//     const imgMsg = {
//         handler: 'chat_message',
//         id: "60b9cd76-c459-4c52-b782-199737cc1041",
//         to,
//         body: '',
//         type: 'image',
//         url: imageUrl,
//     };

//     socket.send(JSON.stringify(imgMsg));

//     sendPrivate(socket, to, `📸 from @${sender}`);
// }

// /* ==========================================================
//    🧠 Handle @mention [message]
// ========================================================== */
// function handleMentionMessage(data, socket) {
//     const body = (data.body || '').trim();
//     const sender = data.from;
//     const mentionedUser = body.split(' ')[0].replace('@', '').trim();
//     const message = body.split(' ').slice(1).join(' ').trim();

//     if (!mentionedUser) return;

//     const senderData = getUser(sender);
//     const targetData = getUser(mentionedUser);

//     // ✅ Verify both sender and receiver
//   if (!senderData?.verified || !targetData?.verified) {
//     let notVerified = [];

//     if (!senderData?.verified) notVerified.push(`@${sender}`);
//     if (!targetData?.verified) notVerified.push(`@${target}`);

//     sendRoomMessage(
//         socket,
//         `⚠️ Cannot send mention. The following user(s) are not verified: ${notVerified.join(', ')}`
//     );
//     return;
// }


//     // If message text exists
//     if (message) {
//         sendPrivate(socket, mentionedUser, `💌 @${sender}: ${message}`);
//         sendRoomMessage(socket, `✅ Sent to @${mentionedUser}`);
//         return;
//     }

//     // Wait for image
//     sendRoomMessage(socket, `⏳ @${sender}, send image in 2m.`);
//     const timeoutId = setTimeout(() => {
//         if (pendingImageMentions[sender]) {
//             delete pendingImageMentions[sender];
//             sendRoomMessage(socket, `⌛ @${sender}, time over.`);
//         }
//     }, 2 * 60 * 1000);

//     pendingImageMentions[sender] = { mentionedUser, timeoutId };
// }

// /* ==========================================================
//    🖼️ Handle image sending
// ========================================================== */
// function handleImageMessage(data, socket) {
//     if (data.type !== 'image') return;

//     const sender = data.from;
//     const imageUrl = data.url;

//     if (pendingImageMentions[sender]) {
//         const { mentionedUser, timeoutId } = pendingImageMentions[sender];
//         clearTimeout(timeoutId);
//         delete pendingImageMentions[sender];

//         const targetData = getUser(mentionedUser);
//         if (!targetData || !targetData.verified) {
//             sendRoomMessage(socket, `⚠️ @${mentionedUser} not verified.`);
//             return;
//         }

//         sendPrivateImage(socket, mentionedUser, imageUrl, sender);
//         sendRoomMessage(socket, `✅ Sent image to @${mentionedUser}`);
//     } else {
//     }
// }

// /* ==========================================================
//    ⚙️ Main handler
// ========================================================== */
// function handlePrivateMention(ws, data) {
//     if (!data) return;

//     const body = (data.body || '').trim();

//     if (data.room && body.startsWith('@')) {
//         handleMentionMessage(data, ws);
//         return;
//     }

//     if (data.type === 'image') {
//         handleImageMessage(data, ws);
//         return;
//     }
// }

// module.exports = { handlePrivateMention, sendPrivate };


const { sendRoomMessage } = require('../utils/fileUtils');
const fs = require('fs');
const path = require('path');
const WebSocket = require('ws');

const usersFilePath = path.join(__dirname, '../data/users.json');
const pendingImageMentions = {}; // لتتبع المنشنات المنتظرة للصور

/* ==========================================================
   📂 تحميل المستخدمين
========================================================== */
function loadUsers() {
    if (!fs.existsSync(usersFilePath)) return [];
    try {
        return JSON.parse(fs.readFileSync(usersFilePath, 'utf8'));
    } catch {
        return [];
    }
}

function getUser(username) {
    const users = loadUsers();
    return users.find(u => u.username === username) || null;
}

/* ==========================================================
   💬 إرسال رسالة خاصة نصية
========================================================== */
function sendPrivate(socket, to, text) {
    if (socket.readyState === WebSocket.OPEN) {
        const msg = {
            handler: 'chat_message',
            id: Date.now().toString(),
            to,
            body: text,
            type: 'text',
        };
        socket.send(JSON.stringify(msg));
    }
}

/* ==========================================================
   🖼️ إرسال صورة خاصة
========================================================== */
function sendPrivateImage(socket, to, imageUrl, sender) {
    if (socket.readyState !== WebSocket.OPEN) return;

    const imgMsg = {
        handler: 'chat_message',
        id: Date.now().toString(),
        to,
        body: '',
        type: 'image',
        url: imageUrl,
    };

    socket.send(JSON.stringify(imgMsg));
    sendPrivate(socket, to, `📸 from @${sender}`);
}

/* ==========================================================
   🧠 التعامل مع رسالة منشن (@user)
========================================================== */
function handleMentionMessage(data, socket) {
    const body = (data.body || '').trim();
    const sender = data.from;
    const mentionedUser = body.split(' ')[0].replace('@', '').trim();
    const message = body.split(' ').slice(1).join(' ').trim();

    if (!mentionedUser) return;

    const senderData = getUser(sender);
    const targetData = getUser(mentionedUser);

    // التحقق من التوثيق
    if (!senderData?.verified || !targetData?.verified) {
        let notVerified = [];
        if (!senderData?.verified) notVerified.push(`@${sender}`);
        if (!targetData?.verified) notVerified.push(`@${mentionedUser}`);
        sendRoomMessage(socket, `⚠️ Cannot send mention. The following user(s) are not verified: ${notVerified.join(', ')}`);
        return;
    }

    // إذا في نص، أرسله مباشرة
    if (message) {
        sendPrivate(socket, mentionedUser, `💌 @${sender}: ${message}`);
        sendRoomMessage(socket, `✅ Sent to @${mentionedUser}`);
        return;
    }

    // إذا لا يوجد نص، انتظر الصورة
    sendRoomMessage(socket, `⏳ @${sender}, please send the image within 2 minutes.`);
    const timeoutId = setTimeout(() => {
        if (pendingImageMentions[sender]) {
            delete pendingImageMentions[sender];
            sendRoomMessage(socket, `⌛ @${sender}, time is over.`);
        }
    }, 2 * 60 * 1000);

    pendingImageMentions[sender] = { mentionedUser, timeoutId };
}

/* ==========================================================
   🖼️ التعامل مع صورة
========================================================== */
function handleImageMessage(data, socket) {
    if (data.type !== 'image') return;

    const sender = data.from;
    const imageUrl = data.url;

    if (pendingImageMentions[sender]) {
        const { mentionedUser, timeoutId } = pendingImageMentions[sender];
        clearTimeout(timeoutId);
        delete pendingImageMentions[sender];

        const targetData = getUser(mentionedUser);
        if (!targetData || !targetData.verified) {
            sendRoomMessage(socket, `⚠️ @${mentionedUser} is not verified.`);
            return;
        }

        sendPrivateImage(socket, mentionedUser, imageUrl, sender);
        sendRoomMessage(socket, `✅ Image sent to @${mentionedUser}`);
    }
}

/* ==========================================================
   ⚙️ المعالج الرئيسي للمنشن
========================================================== */
function handlePrivateMention(ws, data) {
    if (!data) return;

    const body = (data.body || '').trim();

    if (data.type === 'image') {
        handleImageMessage(data, ws);
        return;
    }

    if (body.startsWith('@')) {
        handleMentionMessage(data, ws);
        return;
    }
}

module.exports = { handlePrivateMention, sendPrivate, sendPrivateImage };
