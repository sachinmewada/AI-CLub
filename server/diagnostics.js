const { GoogleGenerativeAI } = require("@google/generative-ai");
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function testChat() {
    const models = ["gemini-flash-latest", "gemini-2.0-flash-lite", "gemini-pro-latest"];
    for (const m of models) {
        console.log(`\nTesting Chat (${m})...`);
        const model = genAI.getGenerativeModel({ model: m });
        try {
            const result = await model.generateContent("Hi");
            console.log(`Chat Success (${m}):`, result.response.text());
        } catch (err) {
            console.error(`Chat Error (${m}):`, err.message);
        }
    }
}

async function testResume() {
    console.log("\nTesting Resume Analysis...");
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" }, { apiVersion: 'v1' });
    try {
        const result = await model.generateContent([
            { text: "Analyze this: Name: John" }
        ]);
        console.log("Resume Success:", result.response.text());
    } catch (err) {
        console.error("Resume Error:", err.message);
    }
}

async function run() {
    await testChat();
    await testResume();
}

run();
