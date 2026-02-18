import { Router } from 'express';
import prisma from '../prisma';

const router = Router();

// Create Story
// Create Story
router.post('/stories/', async (req, res) => {
    try {
        const { title, theme, style_preset, protagonist_name, setting, visual_style, pages, llm_model, page_count, tts_voice, tts_speed, text_length, characters } = req.body;

        const storyData: any = {
            title: title || "Untitled Story",
            theme: theme || "General",
            style_preset: style_preset || "layout_dynamic",
            protagonist_name: protagonist_name || "Unknown",
            protagonist_description: req.body.protagonist_description || null,
            setting: setting || "Unknown",
            visual_style: visual_style || "Default",
            llm_model: llm_model || null,
            page_count: page_count || 5,
            tts_voice: tts_voice || "alloy",
            tts_speed: tts_speed || 1.0,
            text_length: text_length || "medium",
        };

        if (pages && Array.isArray(pages)) {
            storyData.pages = {
                create: pages.map((page: any) => ({
                    page_number: page.page_number,
                    text_content: page.text_content,
                    image_prompt: page.image_description, // Mapping image_description to image_prompt
                    layout_type: page.layout_type || "text_top"
                }))
            };
        }

        if (characters && Array.isArray(characters)) {
            storyData.characters = {
                create: characters.map((char: any) => ({
                    name: char.name,
                    description: char.description
                }))
            };
        }

        const story = await prisma.story.create({
            data: storyData,
            include: { pages: true }
        });
        res.json(story);
    } catch (error) {
        console.error("Error creating story:", error);
        res.status(500).json({ error: 'Failed to create story' });
    }
});

// Read Stories
router.get('/stories/', async (req, res) => {
    try {
        const offset = parseInt(req.query.offset as string) || 0;
        const limit = parseInt(req.query.limit as string) || 100;
        const stories = await prisma.story.findMany({
            skip: offset,
            take: limit,
        });
        res.json(stories);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch stories' });
    }
});

// Read Story
router.get('/stories/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const story = await prisma.story.findUnique({
            where: { id },
            include: { pages: true },
        });
        if (!story) {
            return res.status(404).json({ detail: 'Story not found' });
        }
        res.json(story);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch story' });
    }
});

// Update Story
router.put('/stories/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { title, pages } = req.body;

        // Update Story Title
        if (title) {
            await prisma.story.update({
                where: { id },
                data: { title }
            });
        }

        // Update Pages
        if (pages && Array.isArray(pages)) {
            // We use a transaction or just parallel promises to update pages
            // Since these are independent updates, Promise.all is fine
            await Promise.all(pages.map((page: any) =>
                prisma.page.update({
                    where: { id: page.id },
                    data: { text_content: page.text_content }
                })
            ));
        }

        // Fetch updated story to return
        const updatedStory = await prisma.story.findUnique({
            where: { id },
            include: { pages: true }
        });

        res.json(updatedStory);
    } catch (error) {
        console.error("Error updating story:", error);
        res.status(500).json({ error: 'Failed to update story' });
    }
});

export default router;
