import { Router } from 'express';
import OpenAI from 'openai';
import prisma from '../prisma';
import fs from 'fs';
import path from 'path';

const router = Router();

// Lazy initialization to ensure env vars are loaded
let openRouterClient: OpenAI | null = null;
const getOpenRouterClient = () => {
    if (!openRouterClient) {
        const apiKey = process.env.OPENROUTER_API_KEY;
        if (!apiKey) {
            throw new Error('OPENROUTER_API_KEY is not set in environment variables');
        }
        openRouterClient = new OpenAI({
            baseURL: 'https://openrouter.ai/api/v1',
            apiKey: apiKey,
            defaultHeaders: {
                'HTTP-Referer': 'https://github.com/story-teller',
                'X-Title': 'Story Teller',
            },
        });
    }
    return openRouterClient;
};

let openAiClient: OpenAI | null = null;
const getOpenAiClient = () => {
    if (!openAiClient) {
        const apiKey = process.env.OPENAI_API_KEY;
        if (!apiKey) {
            throw new Error('OPENAI_API_KEY is not set in environment variables');
        }
        openAiClient = new OpenAI({
            apiKey: apiKey,
        });
    }
    return openAiClient;
};

// Helper to ensure directory exists
const ensureDirectoryExists = (dirPath: string) => {
    if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
    }
};

// Helper to clean JSON string from markdown code blocks and other noise
const cleanJson = (text: string): string => {
    // Remove markdown code blocks
    let cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '');

    // Find the first '{' and the last '}'
    const firstOpen = cleaned.indexOf('{');
    const lastClose = cleaned.lastIndexOf('}');

    if (firstOpen !== -1 && lastClose !== -1 && lastClose > firstOpen) {
        cleaned = cleaned.substring(firstOpen, lastClose + 1);
    }

    // Trim whitespace
    cleaned = cleaned.trim();
    return cleaned;
};

// Extract Params
router.post('/generate/params', async (req, res) => {
    try {
        const { prompt } = req.body;

        const completion = await getOpenRouterClient().chat.completions.create({
            model: 'moonshotai/kimi-k2-thinking', // Using a known valid model
            messages: [
                {
                    role: 'system',
                    content: `You are a story parameter extractor. Extract the following parameters from the user's prompt:
                    - protagonist_name (string)
                    - protagonist_description (string, detailed visual description of the character's appearance)
                    - setting (string)
                    - protagonist_name (string)
                    - protagonist_description (string, detailed visual description of the character's appearance)
                    - characters (array of objects, each with 'name' and 'description')
                    - setting (string)
                    - visual_style (string)
                    
                    Return ONLY a JSON object with these keys. If a parameter is not explicitly stated, infer a suitable default based on the prompt.`
                },
                {
                    role: 'user',
                    content: prompt
                }
            ],
            response_format: { type: 'json_object' }
        });

        const content = completion.choices[0].message.content;
        if (!content) throw new Error('No content received from AI');

        const params = JSON.parse(cleanJson(content));
        res.json({ parameters: params });

    } catch (error) {
        console.error('Error extracting params:', error);
        res.status(500).json({ error: 'Failed to extract params' });
    }
});

// Generate Draft
router.post('/generate/draft', async (req, res) => {
    try {
        const { prompt, parameters, page_count = 5, model, text_length = "medium" } = req.body;

        const systemPrompt = `You are a professional children's book author. Create a ${page_count}-page story based on the following prompt and parameters:
        Prompt: ${prompt}
        Parameters: ${JSON.stringify(parameters)}
        Target Text Length per Page: ${text_length}

        Return a JSON object strictly adhering to this structure:
        {
          "title": "Story Title",
          "pages": [
            {
              "page_number": 1,
              "text_content": "Story text here...",
              "image_description": "Visual description...",
              "layout_type": "text_top"
            }
          ]
        }

        Each page object must have:
        - page_number (integer)
        - text_content (string, 2-3 sentences max)
        - image_description (string, detailed visual description for an AI image generator)
        - layout_type (string, one of: "text_top", "text_bottom", "image_left", "image_right")
        
        Ensure the story has a clear beginning, middle, and end. Include a creative title for the story.
        
        IMPORTANT: Return ONLY the JSON object. Do not include any commentary, thinking, or metadata outside the JSON structure. Do not wrap the JSON in markdown code blocks. The response must be a valid JSON object starting with '{' and ending with '}'.`;

        const completion = await getOpenRouterClient().chat.completions.create({
            model: model || 'moonshotai/kimi-k2-thinking', // Use provided model or default
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: 'Generate the story draft.' }
            ],
            response_format: { type: 'json_object' }
        });

        const content = completion.choices[0].message.content;
        console.log('Raw LLM response:', content); // Debug logging
        if (!content) throw new Error('No content received from AI');

        let draft = JSON.parse(cleanJson(content));

        // Validate/Normalize structure
        if (Array.isArray(draft)) {
            draft = { title: "Untitled Story", pages: draft };
        } else {
            if (!draft.pages || !Array.isArray(draft.pages)) {
                // Try to find an array property if pages is missing
                const arrayProp = Object.values(draft).find(val => Array.isArray(val));
                if (arrayProp) {
                    draft.pages = arrayProp;
                } else {
                    throw new Error('Invalid draft format: missing pages array');
                }
            }
            if (!draft.title) {
                draft.title = "Untitled Story";
            }
        }

        res.json(draft);

    } catch (error) {
        console.error('Error generating draft:', error);
        res.status(500).json({ error: 'Failed to generate draft' });
    }
});

// Asset Generation Helpers
async function generateImage(prompt: string, pageNumber: number, storyId: string, styleContext?: string) {
    try {
        console.log(`Generating image for story ${storyId} page ${pageNumber}...`);

        const fullPrompt = styleContext ? `${styleContext} Scene: ${prompt}` : prompt;
        console.log(`Full image prompt: ${fullPrompt}`);

        // OpenRouter google/gemini-3-pro-image-preview uses chat completions for images
        const completion = await getOpenRouterClient().chat.completions.create({
            model: 'google/gemini-3-pro-image-preview',
            messages: [
                { role: 'user', content: fullPrompt }
            ],
            // @ts-ignore - modalities is an OpenRouter specific extension
            extra_body: {
                modalities: ["image"]
            }
        });

        const message = completion.choices[0].message;
        let content = message.content;

        // Check for images in the message (OpenRouter/Gemini specific)
        // @ts-ignore - images is an OpenRouter specific extension
        if ((!content || content === "") && message.images && message.images.length > 0) {
            // @ts-ignore
            const imgObj = message.images[0];
            if (imgObj.type === 'image_url' && imgObj.image_url && imgObj.image_url.url) {
                content = imgObj.image_url.url;
            }
        }

        if (!content) throw new Error('No content received from image generation');

        // Content is expected to be a markdown image or data URL
        // Format: ![image](data:image/png;base64,...) or just the data URL
        let b64Data = '';
        const match = content.match(/data:image\/[^;]+;base64,([^")\s]+)/);

        if (match && match[1]) {
            b64Data = match[1];
        } else if (content.startsWith('data:image/')) {
            // It might be just the data URL without markdown wrapper
            const parts = content.split(',');
            if (parts.length > 1) {
                b64Data = parts[1];
            }
        }

        if (!b64Data) {
            // Try to see if the whole content is base64 (unlikely but possible)
            // or if it's a URL we need to fetch (not expected for this model per docs, but good fallback)
            console.log('Raw image generation content:', content.substring(0, 100) + '...');
            throw new Error('Could not extract base64 image data from response');
        }

        const outputDir = path.join(process.cwd(), 'public', 'stories', storyId, 'images');
        ensureDirectoryExists(outputDir);

        const filePath = path.join(outputDir, `page_${pageNumber}.png`);
        fs.writeFileSync(filePath, Buffer.from(b64Data, 'base64'));
        console.log(`Saved image to ${filePath}`);

    } catch (error) {
        console.error(`Failed to generate image for page ${pageNumber}:`, error);
    }
}

async function generateAudio(text: string, pageNumber: number, storyId: string, voice: any = "alloy", speed: number = 1.0) {
    try {
        console.log(`Generating audio for story ${storyId} page ${pageNumber} with voice ${voice} and speed ${speed}...`);

        const mp3 = await getOpenAiClient().audio.speech.create({
            model: "tts-1",
            voice: voice,
            input: text,
            speed: speed,
        });

        const buffer = Buffer.from(await mp3.arrayBuffer());

        const outputDir = path.join(process.cwd(), 'public', 'stories', storyId, 'audio');
        ensureDirectoryExists(outputDir);

        const filePath = path.join(outputDir, `page_${pageNumber}.mp3`);
        fs.writeFileSync(filePath, buffer);
        console.log(`Saved audio to ${filePath}`);

    } catch (error) {
        console.error(`Failed to generate audio for page ${pageNumber}:`, error);
    }
}

// Generate Assets
router.post('/generate/assets', async (req, res) => {
    const { story_id, pages } = req.body;

    if (!story_id || !pages || !Array.isArray(pages)) {
        return res.status(400).json({ error: 'Invalid request body' });
    }

    // Fetch story details for context
    let styleContext = "";
    let voice = "alloy";
    let speed = 1.0;

    try {
        const story = await prisma.story.findUnique({ where: { id: story_id } });
        if (story) {
            styleContext = `Style: ${story.visual_style}. Character: ${story.protagonist_name}`;
            if (story.protagonist_description) {
                styleContext += ` - ${story.protagonist_description}`;
            }
            styleContext = `Style: ${story.visual_style}. Character: ${story.protagonist_name}`;
            if (story.protagonist_description) {
                styleContext += ` - ${story.protagonist_description}`;
            }

            // @ts-ignore - Prisma client not updated yet
            const characters = await prisma.character.findMany({ where: { story_id: story_id } });
            if (characters && characters.length > 0) {
                styleContext += `. Other Characters: ` + characters.map((c: any) => `${c.name} (${c.description})`).join(", ");
            }

            styleContext += `. Setting: ${story.setting}.`;

            // @ts-ignore - Prisma client not updated yet
            if (story.tts_voice) voice = story.tts_voice;
            // @ts-ignore - Prisma client not updated yet
            if (story.tts_speed) speed = story.tts_speed;
        }
    } catch (error) {
        console.error("Error fetching story context:", error);
    }

    // Start background tasks
    // We don't await these so the response is immediate
    (async () => {
        for (const page of pages) {
            // Run in parallel or sequence? Sequence is safer for rate limits, parallel is faster.
            // Let's do parallel per page, but maybe limit concurrency if needed. 
            // For now, simple parallel execution.
            Promise.all([
                generateImage(page.image_description, page.page_number, story_id, styleContext),
                generateAudio(page.text_content, page.page_number, story_id, voice, speed)
            ]).catch(err => console.error(`Error processing page ${page.page_number}:`, err));
        }
    })();

    res.json({ message: "Asset generation started in background" });
});

// Regenerate single image
router.post('/generate/image', async (req, res) => {
    const { story_id, page_number, prompt } = req.body;

    if (!story_id || !page_number || !prompt) {
        return res.status(400).json({ error: 'Missing required fields: story_id, page_number, prompt' });
    }

    try {
        await generateImage(prompt, page_number, story_id);
        res.json({ message: "Image regenerated successfully" });
    } catch (error) {
        console.error("Error regenerating image:", error);
        res.status(500).json({ error: "Failed to regenerate image" });
    }
});

export default router;
