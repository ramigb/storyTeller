import fetch from 'node-fetch';

const BASE_URL = 'http://localhost:8000';

async function test() {
    try {
        // Test Root
        const rootRes = await fetch(`${BASE_URL}/`);
        console.log('Root:', await rootRes.json());

        // Create Story
        const storyRes = await fetch(`${BASE_URL}/api/stories/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                title: 'Test Story',
                theme: 'Adventure',
                protagonist_name: 'Hero',
                setting: 'Fantasy World',
                visual_style: 'Anime',
            }),
        });
        const story = await storyRes.json();
        console.log('Created Story:', story);

        // Get Stories
        const storiesRes = await fetch(`${BASE_URL}/api/stories/`);
        const stories = await storiesRes.json();
        console.log('Stories:', stories);

    } catch (error) {
        console.error('Test failed:', error);
    }
}

test();
