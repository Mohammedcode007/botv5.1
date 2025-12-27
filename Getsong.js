const { execFile } = require('child_process');
const path = require('path');
 async function getAudioUrl(query) {
    return new Promise((resolve, reject) => {
        const scriptPath = path.join(__dirname, 'get_song_url.py');
        execFile('python', [scriptPath, query], (error, stdout, stderr) => {
            if (error) return reject(error);

            try {
                const data = JSON.parse(stdout);
                if (data.error) return reject(new Error(data.error));
                resolve(data); // الآن يحتوي على { url, title }
            } catch (err) {
                reject(err);
            }
        });
    });
}

(async () => {
    const query = 'Amr Diab Tamally Maak'; // اسم الأغنية
    try {
        const data = await getAudioUrl(query);
        console.log('🎵 رابط الصوت المباشر:', data.url);
        console.log('🎶 عنوان الأغنية:', data.title);
    } catch (err) {
        console.error('❌ خطأ:', err.message);
    }
})();
module.exports = { getAudioUrl }; // ✅ التصدير الصحيح لـ CommonJS
