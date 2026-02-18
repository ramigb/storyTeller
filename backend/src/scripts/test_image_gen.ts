import OpenAI from 'openai';
import dotenv from 'dotenv';
import path from 'path';

// Load env vars from backend root
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const apiKey = process.env.OPENROUTER_API_KEY;
if (!apiKey) {
    console.error('OPENROUTER_API_KEY is not set');
    process.exit(1);
}

const client = new OpenAI({
    baseURL: 'https://openrouter.ai/api/v1',
    apiKey: apiKey,
    defaultHeaders: {
        'HTTP-Referer': 'https://github.com/story-teller',
        'X-Title': 'Story Teller',
    },
});

async function testGen() {
    try {
        console.log('Testing image generation with google/gemini-3-pro-image-preview...');
        const completion = await client.chat.completions.create({
            model: 'google/gemini-3-pro-image-preview',
            messages: [
                { role: 'user', content: 'A cute blue dinosaur in a forest' }
            ],
            // @ts-ignore
            extra_body: {
                modalities: ["image"]
            }
        });

        const fs = require('fs');
        fs.writeFileSync('debug_output.json', JSON.stringify(completion, null, 2));
        console.log('Written response to debug_output.json');

        const message = completion.choices[0].message;
        let content = message.content;

        // @ts-ignore
        if ((!content || content === "") && message.images && message.images.length > 0) {
            console.log('Found images in message.images');
            // @ts-ignore
            const imgObj = message.images[0];
            if (imgObj.type === 'image_url' && imgObj.image_url && imgObj.image_url.url) {
                content = imgObj.image_url.url;
                console.log('Extracted URL from image_url');
            }
        }

        if (!content) throw new Error('No content received');

        if (content.startsWith('data:image/')) {
            console.log('SUCCESS: Content is a data URL');
            console.log('Length:', content.length);
        } else {
            console.log('Content is not a data URL:', content.substring(0, 50));
        }

    } catch (error) {
        console.error('Error:', error);
    }
}

testGen();
