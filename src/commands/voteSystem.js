

// voteSystem.js
const { sendRoomMessage } = require('../utils/fileUtils');
const { getAllRoomSockets } = require('../bot/socketStore');

let activeVote = null;
let voteTimeout = null;
let reminderSent = false; // لضمان إعادة الإرسال مرة واحدة فقط

// بدء التصويت
function startVote(ws, data) {
    if (!data || !data.from || !data.body || !data.room) return;
    const body = data.body.trim();

    if (activeVote) {
        sendRoomMessage(ws, `❌ ${data.from}, يوجد تصويت جارٍ حاليًا. الرجاء الانتظار حتى ينتهي.`);
        return;
    }

    if (!body.startsWith('roll@')) return;

    const parts = body.split('@');
    const question = parts[1];
    const choices = parts.slice(2);

    if (choices.length < 2 || choices.length > 3) {
        sendRoomMessage(ws, `❌ ${data.from}, يجب أن يكون عدد الخيارات 2 أو 3 فقط.`);
        return;
    }

    activeVote = {
        question,
        choices,
        votes: Array(choices.length).fill(0),
        voters: {},       // { username: choiceIndex }
        originRoom: data.room,
        creator: data.from
    };
    reminderSent = false;

    // انتهاء التصويت بعد 5 دقائق
    voteTimeout = setTimeout(() => {
        broadcastVote(true);
        activeVote = null;
        voteTimeout = null;
        reminderSent = false;
    }, 5 * 60 * 1000);

    // إعادة إرسال رسالة التذكير بعد نصف المدة (2.5 دقيقة)
    setTimeout(() => {
        sendReminder();
    }, 2.5 * 60 * 1000);

    // إرسال جميع الغرف الرسالة عند البداية
    broadcastVoteAllRooms();
}

// إرسال تذكير بالتصويت
function sendReminder() {
    if (!activeVote || reminderSent) return;
    reminderSent = true;

    const roomSockets = getAllRoomSockets();
    let reminderMsg = `⏰ تذكير: التصويت جاري على السؤال التالي:\n${activeVote.question}\n\n`;
    reminderMsg += `📢 منشئ التصويت: @${activeVote.creator}\n`;
    reminderMsg += `✏️ للتصويت: v@1 أو v@2${activeVote.choices[2] ? " أو v@3" : ""}\n\n`;

    const letters = ['A', 'B', 'C'];
    activeVote.choices.forEach((choice, i) => {
        const check = activeVote.votes[i] > 0 ? "✅" : "";
        reminderMsg += `${letters[i]}) ${choice} | 👤 ${activeVote.votes[i]} ${check}\n`;
    });

    Object.values(roomSockets).forEach(socket => {
        if (socket && socket.readyState === 1) {
            sendRoomMessage(socket, reminderMsg);
        }
    });
}

// التصويت
function vote(ws, data) {
    if (!activeVote || !data || !data.from || !data.body || !data.room) return;

    const username = data.from;
    const body = data.body.trim();
    const room = data.room;

    if (!body.startsWith('v@')) return;

    const voteIndex = parseInt(body.split('@')[1], 10) - 1;

    if (voteIndex < 0 || voteIndex >= activeVote.choices.length) {
        sendRoomMessage(ws,
            `❌ ${username}, رقم الخيار غير صحيح. استخدم فقط: v@1 أو v@2${activeVote.choices[2] ? " أو v@3" : ""}.`
        );
        return;
    }

    if (activeVote.voters[username] !== undefined) {
        sendRoomMessage(ws, `❌ ${username}, لقد قمت بالتصويت سابقًا.`);
        return;
    }

    activeVote.votes[voteIndex]++;
    activeVote.voters[username] = voteIndex;

    const roomSockets = getAllRoomSockets();

    // رسالة للمنشئ تخبره بمن صوت وعلى أي خيار
    const creatorSocket = roomSockets[activeVote.originRoom];
    if (creatorSocket && creatorSocket.readyState === 1) {
        sendRoomMessage(
            creatorSocket,
            `⚡ ${username} قام بالتصويت على الخيار رقم ${voteIndex + 1}: ${activeVote.choices[voteIndex]}`
        );
    }

    broadcastVote(false, room);
}

// إلغاء التصويت
function cancelVote(ws, data) {
    if (!activeVote || !data || !data.from) return;

    if (data.from !== activeVote.creator) {
        sendRoomMessage(ws, `❌ ${data.from}, فقط منشئ التصويت يمكنه إلغاؤه.`);
        return;
    }

    clearTimeout(voteTimeout);
    voteTimeout = null;

    const roomSockets = getAllRoomSockets();
    const msg = `⚠️ تم إلغاء التصويت بواسطة ${data.from}.`;

    const roomsToSend = [activeVote.originRoom, data.room];
    roomsToSend.forEach(r => {
        const socket = roomSockets[r];
        if (socket && socket.readyState === 1) sendRoomMessage(socket, msg);
    });

    activeVote = null;
    reminderSent = false;
}

// إعادة إرسال التصويت بأمر rt
function resendVote(ws, data) {
    if (!activeVote) return;
    if (!data || !data.from) return;
    if (data.from !== activeVote.creator) {
        sendRoomMessage(ws, `❌ ${data.from}, فقط منشئ التصويت يمكنه إعادة الإرسال.`);
        return;
    }
    if (reminderSent) {
        sendRoomMessage(ws, `❌ ${data.from}, تم إعادة إرسال التصويت بالفعل مرة واحدة.`);
        return;
    }

    sendReminder();
}

// عرض من اختار خيار معين show@رقم
function showVoters(ws, data) {
    if (!activeVote || !data || !data.from || !data.body) return;

    const body = data.body.trim();
    if (!body.startsWith('show@')) return;

    const choiceNum = parseInt(body.split('@')[1], 10) - 1;
    if (choiceNum < 0 || choiceNum >= activeVote.choices.length) {
        sendRoomMessage(ws, `❌ الرقم غير صحيح. استخدم show@1 أو show@2${activeVote.choices[2] ? " أو show@3" : ""}.`);
        return;
    }

    const votersList = Object.entries(activeVote.voters)
        .filter(([username, index]) => index === choiceNum)
        .map(([username]) => username);

    const msg = votersList.length > 0
        ? `👥 الأشخاص الذين اختاروا الخيار رقم ${choiceNum + 1}: ${votersList.join(', ')}`
        : `⚠️ لم يصوت أحد على الخيار رقم ${choiceNum + 1} بعد.`;

    sendRoomMessage(ws, msg);
}

// إرسال رسالة التصويت في غرفتين فقط
function broadcastVote(final = false, userRoom = null) {
    if (!activeVote) return;

    const roomSockets = getAllRoomSockets();
    let msg = final
        ? `🏁 النتائج النهائية للتصويت:\n${activeVote.question}\n`
        : `🗳️ تصويت جاري:\n${activeVote.question}\n`;

    msg += `📢 منشئ التصويت: @${activeVote.creator}\n`;
    msg += `✏️ للتصويت: v@1 أو v@2${activeVote.choices[2] ? " أو v@3" : ""}\n\n`;

    const letters = ['A', 'B', 'C'];
    activeVote.choices.forEach((choice, i) => {
        const check = activeVote.votes[i] > 0 ? "✅" : "";
        msg += `${letters[i]}) ${choice} | 👤 ${activeVote.votes[i]} ${check}\n`;
    });

    const roomsToSend = [activeVote.originRoom];
    if (userRoom && !roomsToSend.includes(userRoom)) roomsToSend.push(userRoom);

    roomsToSend.forEach(room => {
        const socket = roomSockets[room];
        if (socket && socket.readyState === 1) sendRoomMessage(socket, msg);
    });
}

// بث رسالة البداية لجميع الغرف
function broadcastVoteAllRooms() {
    if (!activeVote) return;

    const roomSockets = getAllRoomSockets();
    let msg = `🎲 سؤال من @${activeVote.creator}:\n${activeVote.question}\n\n`;

    const letters = ['A', 'B', 'C'];
    activeVote.choices.forEach((choice, i) => {
        msg += `${letters[i]}) ${choice} | 👤 0\n`;
    });

    msg += `\nللتصويت: v@1 أو v@2${activeVote.choices[2] ? " أو v@3" : ""}`;

    Object.values(roomSockets).forEach(socket => {
        if (socket && socket.readyState === 1) sendRoomMessage(socket, msg);
    });
}

// استقبال الرسائل
function handleMessage(ws, data) {
    const body = data.body.trim();
    if (body.startsWith('roll@')) startVote(ws, data);
    else if (/^v@[1-3]$/.test(body)) vote(ws, data);
    else if (body.startsWith('c')) cancelVote(ws, data);
    else if (body.startsWith('rt')) resendVote(ws, data);
    else if (body.startsWith('show@')) showVoters(ws, data); // عرض من اختار خيار
}

module.exports = {
    startVote,
    vote,
    cancelVote,
    resendVote,
    showVoters,
    handleMessage
};

