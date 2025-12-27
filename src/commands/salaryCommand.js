const fs = require('fs');
const path = require('path');
const WebSocket = require('ws');
const { sendRoomMessage } = require('../utils/fileUtils');

/* ==========================================================
   🗂️ ملفات البيانات
========================================================== */
const usersFile = path.join(__dirname, '../data/users.json');
const cooldownFile = path.join(__dirname, '../data/salaryCooldown.json');

function loadUsers() {
    if (!fs.existsSync(usersFile)) return [];
    try {
        return JSON.parse(fs.readFileSync(usersFile, 'utf8'));
    } catch {
        return [];
    }
}

function saveUsers(users) {
    fs.writeFileSync(usersFile, JSON.stringify(users, null, 2));
}

function loadCooldowns() {
    if (!fs.existsSync(cooldownFile)) return {};
    try {
        return JSON.parse(fs.readFileSync(cooldownFile, 'utf8'));
    } catch {
        return {};
    }
}

function saveCooldowns(cooldowns) {
    fs.writeFileSync(cooldownFile, JSON.stringify(cooldowns, null, 2));
}

/* ==========================================================
   👔 الوظائف (اسم + صورة + نطاق راتب)
========================================================== */
const jobs = [
    { name: 'مبرمج', min: 700, max: 2000, img: 'https://i.pinimg.com/736x/70/93/73/70937347db691d282f14064238160d59.jpg' },
    { name: 'طبيب', min: 1000, max: 2500, img: 'https://i.pinimg.com/736x/ea/2d/2e/ea2d2ebdcd84f6741e06cd6e31aca174.jpg' },
    { name: 'مهندس', min: 800, max: 2200, img: 'https://i.pinimg.com/1200x/e6/1b/3d/e61b3d173719ac36405081a9499cfed1.jpg' },
    { name: 'مدرس', min: 500, max: 1500, img: 'https://i.pinimg.com/736x/d6/d1/27/d6d127569d8ea4a80a9ed94d6aea844d.jpg' },
    { name: 'تاجر', min: 600, max: 2000, img: 'https://i.pinimg.com/1200x/e6/f6/65/e6f665c928e363bc0c06b39f1a49812c.jpg' },
    { name: 'طيار', min: 1200, max: 3000, img: 'https://i.pinimg.com/1200x/a8/53/f2/a853f255326e792c6e13fdcb3343c26b.jpg' },
    { name: 'نادل', min: 300, max: 900, img: 'https://i.pinimg.com/736x/94/89/9b/94899b25698508c036f573782117afa0.jpg' },
    { name: 'سائق تاكسي', min: 400, max: 1000, img: 'https://i.pinimg.com/736x/61/41/ab/6141ab9fcff6759ebf22a72ac894a460.jpg' },
     { name: 'نجار', min: 500, max: 1500, img: 'https://i.pinimg.com/1200x/6f/a6/06/6fa6068177d1e13db5c8b39680011606.jpg' },
    { name: 'سباك', min: 550, max: 1400, img: 'https://i.pinimg.com/1200x/66/5c/99/665c994bfceba76291b39ee1470cbde2.jpg' },
    { name: 'كهربائي', min: 600, max: 1700, img: 'https://i.pinimg.com/736x/98/31/41/9831416a51a6be8b893621cbb398d75d.jpg' },
    { name: 'مصممة أزياء', min: 800, max: 2200, img: 'https://i.pinimg.com/736x/0e/4a/d1/0e4ad16f6193ec5f1fc6b2e5048a2d4b.jpg' },
    { name: 'كوافيرة', min: 500, max: 1600, img: 'https://i.pinimg.com/736x/6a/6b/3d/6a6b3db1abc49492233f81ef497fd33e.jpg' },
    { name: 'طاهية', min: 500, max: 1500, img: 'https://i.pinimg.com/736x/39/58/cd/3958cdb4a2d7ed9d611d5a9a6b7951b2.jpg' },
    { name: 'مصوره', min: 700, max: 1900, img: 'https://i.pinimg.com/736x/d8/40/55/d8405535b2e2eb9575b2f20fc0de63fc.jpg' },
    { name: 'ممرضة', min: 700, max: 2000, img: 'https://i.pinimg.com/736x/d9/e7/67/d9e76746b3b83f4c838bb89bb52fde3d.jpg' },

];

/* ==========================================================
   🕒 المتغيرات المؤقتة
========================================================== */
const waitingForJob = {}; // { username: roomName }

/* ==========================================================
   🖼️ إرسال صورة
========================================================== */
function sendImage(ws, room, imageURL) {
    if (ws.readyState === WebSocket.OPEN) {
        const msg = {
            handler: 'room_message',
            id: 'IMG-' + Date.now(),
            type: 'image',
            room,
            url: imageURL,
            length: '',
            body: ''
        };
        ws.send(JSON.stringify(msg));
    }
}

/* ==========================================================
   🎯 الدالة الأساسية
========================================================== */
function handleSalaryCommand(ws, data) {
    try {
        if (!data || !data.body || !data.from || !data.room) return;

        const msg = data.body.trim();
        const username = data.from;
        const room = data.room;

        const users = loadUsers();
        let user = users.find(u => u.username === username);
        const cooldowns = loadCooldowns();

        if (!user) {
            user = { username, points: 0 };
            users.push(user);
        }

        const now = Date.now();
        const last = cooldowns[username] || 0;
const waitTime = 15 * 60 * 1000; // ربع ساعة

        // === لما يرسل "راتب" ===
        if (msg === 'راتب') {
            if (now - last < waitTime) {
                const remaining = Math.ceil((waitTime - (now - last)) / 60000);
                sendRoomMessage(ws, `⏳ يا ${username}، باقي ${remaining} دقيقة على راتبك الجاي 💰`);
                return;
            }

            waitingForJob[username] = room;

            const jobList = jobs.map(j => `👔 ${j.name}`).join('\n');
            sendRoomMessage(ws, `🇸🇦 يا ${username}، اختار وظيفتك من هالوظايف:\n\n${jobList}\n\n✍️ اكتب اسم الوظيفة فقط`);
            return;
        }

        // === لما يختار وظيفة ===
        if (waitingForJob[username]) {
            const selected = jobs.find(j => j.name === msg);
            if (!selected) return;

            const salary = Math.floor(Math.random() * (selected.max - selected.min + 1)) + selected.min;
            user.points += salary;

            saveUsers(users);
            cooldowns[username] = now;
            saveCooldowns(cooldowns);

            sendImage(ws, room, selected.img);
            sendRoomMessage(ws, `💼 وظيفتك: ${selected.name}\n💰 راتبك اليوم: ${salary} ريال\n📈 مجموع نقاطك: ${user.points} نقطة`);
            delete waitingForJob[username];
        }
    } catch (err) {
        console.error('[SALARY GAME] Error:', err);
    }
}

/* ==========================================================
   📤 تصدير
========================================================== */
module.exports = { handleSalaryCommand };
