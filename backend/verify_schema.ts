import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    try {
        console.log('Verifying Character table...');
        // Try to create a dummy story with a character
        const story = await prisma.story.create({
            data: {
                title: 'Schema Test Story',
                theme: 'Test',
                protagonist_name: 'Test Protagonist',
                setting: 'Test Setting',
                visual_style: 'Test Style',
                characters: {
                    create: [
                        { name: 'Test Char', description: 'Test Desc' }
                    ]
                }
            },
            include: { characters: true }
        });

        console.log('Story created with characters:', JSON.stringify(story, null, 2));

        // Clean up
        await prisma.character.deleteMany({ where: { story_id: story.id } });
        await prisma.story.delete({ where: { id: story.id } });
        console.log('Cleanup successful');

    } catch (e) {
        console.error('Verification failed:', e);
        process.exit(1);
    } finally {
        await prisma.$disconnect();
    }
}

main();
