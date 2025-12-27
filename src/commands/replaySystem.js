
const OpenAI = require("openai");
const { sendRoomMessage } = require('../utils/fileUtils'); 
require('dotenv').config();

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

async function handleReplay(ws, data) {

    if (!data || !data.from || !data.body || !data.room) return;

    const body = data.body.trim();
    if (!body.startsWith('ai@') && !body.startsWith('Ai@')) return;

    const userMessage = body.slice(7).trim();
    if (!userMessage) {
        sendRoomMessage(ws, `❌ ${data.from}, الرجاء كتابة رسالة بعد ai@`);
        return;
    }

    // رسالة انتظار مختصرة جدًا
    sendRoomMessage(ws, `⏳ @${data.from}, waiting...`);

    try {
        const response = await openai.chat.completions.create({
            model: "gpt-3.5-turbo",
            messages: [
        
                { role: "system", content: "أنت مساعد ذكي للرد على الرسائل." },
                { role: "user", content: userMessage }
            ],
            max_tokens: 200
        });

        const reply = response.choices[0].message.content;

        sendRoomMessage(ws, `${reply}`);

    } catch (err) {
        console.error("❌ حدث خطأ أثناء التواصل مع ChatGPT:", err.message);
        sendRoomMessage(ws, `❌ حدث خطأ أثناء الرد على الرسالة.`);
    }
}

module.exports = { handleReplay };
