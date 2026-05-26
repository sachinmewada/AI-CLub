const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const https = require('https');

const API_KEY = process.env.GEMINI_API_KEY;
const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${API_KEY}`;

https.get(url, (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
        try {
            const models = JSON.parse(data).models;
            console.log('Available models:');
            if (models) {
                models.forEach(m => console.log(`- ${m.name} (methods: ${m.supportedGenerationMethods.join(', ')})`));
            } else {
                console.log(data);
            }
        } catch (e) {
            console.log(data);
        }
    });
}).on('error', err => console.error(err));
