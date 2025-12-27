// const { connectControlBot } = require('./bot/controlBot');
// const { loadSilentRooms } = require('./utils/fileUtils');
// const { connectRoom } = require('./bot/roomManager');

// function joinSilentRooms() {
//     const silentRooms = loadSilentRooms();
//     connectControlBot();
//     silentRooms.forEach(room => connectRoom(room));
// }

// module.exports = { joinSilentRooms };

const { connectControlBot } = require('./bot/controlBot');
const { loadSilentRooms, loadOtherBots } = require('./utils/fileUtils');
const { connectRoom } = require('./bot/roomManager');

function joinAllRooms() {
    // تشغيل البوتات
    connectControlBot();

    // الغرف القديمة
    const silentRooms = loadSilentRooms();
    silentRooms.forEach(room => connectRoom(room, 'silent'));

    // الغرف الجديدة للبوت الجديد
    const otherRooms = loadOtherBots();
    otherRooms.forEach(room => connectRoom(room, 'other'));
}

module.exports = { joinAllRooms };
