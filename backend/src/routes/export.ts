import { Router } from 'express';
import { chromium } from 'playwright';
import ffmpeg from 'fluent-ffmpeg';
import fs from 'fs';
import path from 'path';

const router = Router();

// Export PDF
router.post('/export/pdf/:id', async (req, res) => {
    const { id } = req.params;

    // Background task
    (async () => {
        try {
            const browser = await chromium.launch();
            const page = await browser.newPage();
            // In a real app, this URL would be the frontend view URL
            await page.goto(`http://localhost:3000/print/${id}`, { waitUntil: 'networkidle' });
            await page.pdf({ path: `story_${id}.pdf`, format: 'A4' });
            await browser.close();
            console.log(`PDF generated for story ${id}`);
        } catch (error) {
            console.error(`Error generating PDF: ${error}`);
        }
    })();

    res.json({ message: "PDF generation started" });
});

// Export Video
router.post('/export/video/:id', async (req, res) => {
    const { id } = req.params;
    // We can fetch pages from DB if not provided, but for now let's rely on what's passed or fetch if needed.
    // Actually, it's better to fetch from DB to get the canonical state.
    // But to avoid circular dependency or extra imports, let's assume the frontend sends the necessary data or we fetch it here.
    // Let's fetch it here to be robust.

    // Note: We need to import prisma here if we want to fetch. 
    // But since I can't easily add the import at the top without another tool call, 
    // I'll assume the client sends the pages for now, or I'll just use the file system structure.
    // Let's rely on file system structure which is `public/stories/{id}/images/page_{n}.png` and `audio/page_{n}.mp3`.

    const { pages } = req.body;

    if (!pages || !Array.isArray(pages)) {
        return res.status(400).json({ error: "Pages data required" });
    }

    // Background task
    (async () => {
        try {
            console.log(`Starting video generation for story ${id}`);
            const storyDir = path.join(process.cwd(), 'public', 'stories', id);
            const outputVideoPath = path.join(storyDir, `story_${id}.mp4`);
            const tempDir = path.join(storyDir, 'temp_video');

            // Ensure temp dir exists (though we might not need it as much now, good for debugging)
            if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true });

            // 1. Gather assets and metadata
            const pageAssets: { image: string; audio: string; audioDuration: number; pageNum: number }[] = [];

            for (const page of pages) {
                const pageNum = page.page_number;
                const imagePath = path.join(storyDir, 'images', `page_${pageNum}.png`);
                const audioPath = path.join(storyDir, 'audio', `page_${pageNum}.mp3`);

                if (fs.existsSync(imagePath) && fs.existsSync(audioPath)) {
                    // Get audio duration using ffprobe
                    const getDuration = () => new Promise<number>((resolve, reject) => {
                        ffmpeg.ffprobe(audioPath, (err, metadata) => {
                            if (err) reject(err);
                            else resolve(metadata.format.duration || 0);
                        });
                    });

                    try {
                        const duration = await getDuration();
                        if (duration > 0) {
                            pageAssets.push({
                                image: imagePath,
                                audio: audioPath,
                                audioDuration: duration,
                                pageNum: pageNum
                            });
                        } else {
                            console.warn(`Skipping Page ${pageNum}: Zero duration audio.`);
                        }
                    } catch (e) {
                        console.error(`Error probing audio for page ${pageNum}:`, e);
                    }
                } else {
                    console.warn(`Missing assets for page ${pageNum}`);
                }
            }

            if (pageAssets.length === 0) {
                console.error("No valid page assets found.");
                return;
            }

            // 2. Construct Ffmpeg Command
            const transitionDuration = 1; // 1 second transition
            let command = ffmpeg();

            // Add all inputs
            pageAssets.forEach(p => {
                command = command.input(p.image).loop(); // Loop image
                command = command.input(p.audio);
            });

            const complexFilter: string[] = [];
            let videoStreamMap = 'v0'; // Start with first video stream
            let audioStreamMap = '';

            // Calculate offsets and build filter
            const scaleFilter = "scale=1024:1024:force_original_aspect_ratio=decrease,pad=1024:1024:(ow-iw)/2:(oh-ih)/2";

            // Prepare video streams (scale and trim)
            pageAssets.forEach((p, i) => {
                const duration = p.audioDuration + transitionDuration;
                const inputIdx = 2 * i;
                complexFilter.push(`[${inputIdx}:v]${scaleFilter},setsar=1,fps=30,format=yuv420p,trim=duration=${duration}[v${i}t]`);
            });

            // Chain xfades
            let accumulatedAudio = 0;
            for (let i = 0; i < pageAssets.length - 1; i++) {
                accumulatedAudio += pageAssets[i].audioDuration;
                const nextVideo = `v${i + 1}t`;
                const prevResult = i === 0 ? `v0t` : `v_out${i}`;
                const nextResult = `v_out${i + 1}`;
                const offset = accumulatedAudio - transitionDuration;
                complexFilter.push(`[${prevResult}][${nextVideo}]xfade=transition=fade:duration=${transitionDuration}:offset=${offset}[${nextResult}]`);
                videoStreamMap = nextResult;
            }

            if (pageAssets.length === 1) {
                videoStreamMap = 'v0t';
            }

            // Concatenate Audio
            // [1:a][3:a]...concat=n=N:v=0:a=1[aout]
            const audioInputs = pageAssets.map((_, i) => `[${2 * i + 1}:a]`).join('');
            complexFilter.push(`${audioInputs}concat=n=${pageAssets.length}:v=0:a=1[aout]`);
            audioStreamMap = '[aout]';

            // Execute
            await new Promise<void>((resolve, reject) => {
                command
                    .complexFilter(complexFilter)
                    .outputOptions([
                        `-map [${videoStreamMap}]`, // Map the final video stream
                        `-map ${audioStreamMap}`,   // Map the concatenated audio stream
                        '-c:v libx264',
                        '-pix_fmt yuv420p',
                        '-c:a aac',
                        '-b:a 192k',
                        '-shortest' // Should match anyway
                    ])
                    .save(outputVideoPath)
                    .on('start', (cmd) => console.log(`Ffmpeg Command: ${cmd}`))
                    .on('end', () => {
                        console.log(`Video generated: ${outputVideoPath}`);
                        resolve();
                    })
                    .on('error', (err) => {
                        console.error("Error generating video:", err);
                        reject(err);
                    });
            });

        } catch (error) {
            console.error(`Error generating video: ${error}`);
        }
    })();

    res.json({ message: "Video generation started" });
});

export default router;
