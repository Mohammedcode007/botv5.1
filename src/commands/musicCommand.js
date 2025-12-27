

const axios = require('axios');
const WebSocket = require('ws');
const fs = require('fs');
const path = require('path');
const ytdl = require("@distube/ytdl-core");
require("dotenv").config();
const { getAllRoomSockets } = require('../bot/socketStore');
const { sendRoomMessage } = require('../utils/fileUtils');
const { sendPrivate } = require('../utils/websocketUtils');
const { getAudioUrl } = require('../../Getsong');
const bannedFilePath = path.join(__dirname, '../data/banned.json');

// Likes file path
const likesFilePath = path.join(__dirname, '../data/likes.json');
function loadBanned() {
    if (!fs.existsSync(bannedFilePath)) return [];
    try { return JSON.parse(fs.readFileSync(bannedFilePath, 'utf8')); }
    catch { return []; }
}
// =========================
// Read likes from file
// =========================
function loadLikes() {
    if (!fs.existsSync(likesFilePath)) return {};
    try {
        return JSON.parse(fs.readFileSync(likesFilePath, 'utf8'));
    } catch {
        return {};
    }
}

// =========================
// Save likes to file
// =========================
function saveLikes(data) {
    fs.writeFileSync(likesFilePath, JSON.stringify(data, null, 2));
}

// =========================
// Generate short 5-char ID
// =========================
function generateShortId() {
    return Math.random().toString(36).substring(2, 7); // 5 chars
}

// =========================
// Create audio room message
// =========================
function createAudioRoomMessage(roomName, audioURL) {
    return {
        handler: 'room_message',
        id: generateShortId(),
        room: roomName,
        type: 'audio',
        url: audioURL,
        length: "2",
        body: ''
    };
}

// =========================
// Search song
// =========================
async function searchSongMp3(songName) {
    try {
        const encodedName = encodeURIComponent(songName);
        const url = `https://c-bot.space/so?song_name=${encodedName}`;
        const response = await axios.get(url);
        if (!response.data) return null;

        if (typeof response.data === 'object') return response.data;
        try { return JSON.parse(response.data); }
        catch { return null; }
    } catch (err) {
        console.error('Error fetching song:', err.message);
        return null;
    }
}






let currentSongs = {}; // { songId: { ownerId, title, room } }



async function handlePlayCommand(ws, data) {
    const songName = data.body.split(' ').slice(1).join(' ').trim();
    if (!songName) return;

    const ownerId = data.from || 'Unknown';
    sendRoomMessage(ws, `🎵 Playing the song… ⏳ Please wait…`);

    try {
        // 🔍 استخدام getAudioUrl بدلاً من searchSongMp3
        const songData = await getAudioUrl(songName);

        if (!songData || !songData.url) {
            sendRoomMessage(ws, `❌ Song not found: "${songName}"`);
            return;
        }

        const songId = generateShortId(); // معرف فريد لكل أغنية
        currentSongs[songId] = {
            ownerId,
            title: songData.title,
            room: data.room
        };

        // 🎧 إرسال الصوت للغرفة
        try {
            ws.send(JSON.stringify(createAudioRoomMessage(data.room, songData.url)));
        } catch (err) {
            console.error('❌ Failed to send audio message:', err);
        }

        // 💬 رسالة تشغيل مع خيارات لايك وكومنت
        sendRoomMessage(ws, `
🎵 Now playing: "${songData.title}"

👤 by: ${data.from || 'Unknown'}

👍 To like: like@${songId}
💬 To comment: com@${songId}@Your message
        `);

    } catch (err) {
        console.error('❌ Error while fetching song:', err.message);
        sendRoomMessage(ws, `❌ Failed to play "${songName}"`);
    }
}




// =========================
// Play song in all rooms (.ps)
// =========================
async function handlePlaySongAllRooms(ws, songNameWithMessage, username,data) {
    if (!songNameWithMessage) return;

    // فصل اسم الأغنية عن الرسالة بعد @
    const [songName, userMessage] = songNameWithMessage.split('@').map(s => s.trim());

    const allSockets = getAllRoomSockets();

    sendRoomMessage(ws, `🎵 Playing the song… ⏳ Please wait…`);

    const songData = await searchSongMp3(songName);
    if (!songData || !songData.url) {
        sendRoomMessage(ws, `❌ Song not found: "${songName}"`);
        return;
    }

    for (const [roomName, socket] of Object.entries(allSockets)) {
        const songId = generateShortId(); // معرف فريد لكل غرفة
        currentSongs[songId] = {
            ownerId: username,
            title: songData.title,
            room: roomName
        };

        // إرسال الأغنية
        try {
            socket.send(JSON.stringify(createAudioRoomMessage(roomName, songData.url)));
        } catch (err) {
            console.error(`Failed to send audio to room ${roomName}:`, err);
        }

        // إنشاء الرسالة مع كوبليه (userMessage)
        let couplMessage = '';
        if (userMessage) {
            couplMessage = `🎵 Couplet: ${userMessage}\n\n`;
        }
sendRoomMessage(socket, `
🎵 "${songData.title}"
${couplMessage}
🏠 Room: ${data.room}
👤 by: ${data.from}
👍  like@${songId}
💬  com@${songId}@Your message
• .ps اسم_الأغنية
• شغل اسم_الأغنية
• غني اسم_الأغنية

📊 لمشاهدة أفضل 10 مستخدمين من حيث الإعجابات، اكتب: .likes
`);

//         sendRoomMessage(socket, `
// 🎵 Now playing: "${songData.title}"

// ${couplMessage}

// 🏠 Room: ${data.room}
// 👤 by: ${username}

// 👍  like@${songId}
// 💬  com@${songId}@Your message

// To see Top 10 users with most likes, type: .likes
// `);
    }
}



// =========================
// Store likes per song per user to prevent duplicates
// =========================
let userSongLikes = {}; // { songId: { userId: true } }

// =========================
// Handle like or comment (by songId) with duplicate check
// =========================
function handleSongReaction(ws, data) {
    const body = data.body.trim();
    const fromUser = data.from || 'Unknown';
    const likesData = loadLikes();

    // عرض أكثر 10 مستخدمين لديهم لايكات
    if (body === '.likes') {
        const top10 = Object.entries(likesData)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10)
            .map(([user, likes], i) => `${i + 1}. ${user} - ${likes} likes`)
            .join('\n') || 'No likes yet.';
        sendRoomMessage(ws, `🏆 Top 10 Likes:\n${top10}`);
        return;
    }

    if (body.startsWith('like@')) {
        const songId = body.split('@')[1];
        if (!songId || !currentSongs[songId]) {
            sendRoomMessage(ws, `❌ Invalid like command or song not found.`);
            return;
        }

        // منع التكرار
        if (!userSongLikes[songId]) userSongLikes[songId] = {};
        if (userSongLikes[songId][fromUser]) {
            sendRoomMessage(ws, `⚠️ You already liked this song.`);
            return;
        }

        userSongLikes[songId][fromUser] = true;

        const ownerId = currentSongs[songId].ownerId;
        if (!likesData[ownerId]) likesData[ownerId] = 0;
        likesData[ownerId] += 1;
        saveLikes(likesData);

        sendRoomMessage(ws, `✅ [${fromUser}] liked song of [${ownerId}]. Total likes: ${likesData[ownerId]}`);
        sendPrivate(ws, ownerId, `👍 [${fromUser}] liked your song. Total likes: ${likesData[ownerId]}`);

    } else if (body.startsWith('com@')) {
        const parts = body.split('@');
        const songId = parts[1];
        const commentMessage = parts.slice(2).join('@');
        if (!songId || !commentMessage || !currentSongs[songId]) {
            sendRoomMessage(ws, `❌ Invalid comment command or song not found.`);
            return;
        }

        const ownerId = currentSongs[songId].ownerId;
        sendRoomMessage(ws, `💬 [${fromUser}] commented on song of [${ownerId}]: ${commentMessage}`);
        sendPrivate(ws, ownerId, `💬 Comment from [${fromUser}] on your song: ${commentMessage}`);
    }
}


// =========================
// Check music commands
// =========================
function handleMusicCommands(ws, data) {
    const body = data.body.trim();

    if (body.startsWith('play ') ) {
        handlePlayCommand(ws, data);
    } else if (body.startsWith('.ps ') || body.startsWith('شغل ') || body.startsWith('غني ') ||body.startsWith('تشغيل ') ||body.startsWith('بحث ') || body.startsWith('غنى ')) {
        const songName = body.split(' ').slice(1).join(' ').trim();
        const username = data.from || 'Unknown';
        console.log(username,'username');
        const banned = loadBanned();
        if (banned.includes(username)) {
sendRoomMessage(ws, `❌ ${username}, you cannot play music because you are banned.`);
            return;
        }
        handlePlaySongAllRooms(ws, songName, username,data);
    } else if (body.startsWith('like@') || body.startsWith('com@')) {
        handleSongReaction(ws, data);
    } else if (body === '.likes') {
        const likesData = loadLikes();
        const top10 = Object.entries(likesData)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10)
            .map(([user, likes], i) => `${i + 1}. ${user} - ${likes} likes`)
            .join('\n') || 'No likes yet.';
        sendRoomMessage(ws, `🏆 Top 10 Likes:\n${top10}`);
    }
}



const usersFilePath = path.join(__dirname, '../data/users.json');
const AUTO_SONG_INTERVAL = 15 * 60 * 1000; // 15 دقيقة

const autoSongsList = [
    "Amr Diab - Tamally Maak",
    "Elissa - Ayshalak",
    "Tamer Hosny - 180 Daraga",
    "Nancy Ajram - Ah W Noss",
    "Cairokee - Etghayart",
    "Sherine - Hobbo Gana",
    "Hamaki - Ma Balash",
    "Mohamed Mounir - Alby Mateshbehash Haga",
    "Angham - Omry Ma'ak",
    "Hussain Al Jassmi - Bahbek Wahashtini",
    "Ehab Tawfik - Habibi",
    "Ramy Sabry - Enta El Wahid",
    "Wael Kfoury - Kel El Kalam"
];

function loadUsers() {
    if (!fs.existsSync(usersFilePath)) return [];
    try {
        return JSON.parse(fs.readFileSync(usersFilePath, 'utf8'));
    } catch {
        return [];
    }
}

function getRandomUser() {
    const users = loadUsers();
    if (!users.length) return "MusicBot";
    const randomUser = users[Math.floor(Math.random() * users.length)];
    return randomUser.username || "MusicBot";
}

function getRandomSong() {
    return autoSongsList[Math.floor(Math.random() * autoSongsList.length)];
}

function startAutoMusic(ws) {
    console.log("✅ تم تفعيل التشغيل التلقائي للأغاني كل 15 دقيقة");

    setTimeout(() => {
        setInterval(async () => {
            const songName = getRandomSong();
            const username = getRandomUser();

            console.log(`🎵 تشغيل تلقائي: ${songName} بواسطة ${username}`);

            try {
                sendRoomMessage(ws, `🎶 تشغيل تلقائي: ${songName} 🎤 بواسطة ${username}`);
                await handlePlaySongAllRooms(ws, songName, username, { room: 'Auto' });
            } catch (err) {
                console.error('❌ خطأ أثناء التشغيل التلقائي:', err.message);
            }

        }, AUTO_SONG_INTERVAL);
    }, 60 * 1000);
}



module.exports = {
    handleMusicCommands,startAutoMusic
};
