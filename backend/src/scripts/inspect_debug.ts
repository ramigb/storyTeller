const fs = require('fs');

try {
    const data = fs.readFileSync('debug_output.json', 'utf8');
    const json = JSON.parse(data);

    if (json.choices.length > 0) {
        const choice = json.choices[0];
        if (choice.message.images) {
            console.log('Images array found.');
            const img = choice.message.images[0];
            console.log('Image is type:', typeof img);
            console.log('Image value:', JSON.stringify(img).substring(0, 200));
        }
    }
} catch (err) {
    console.error(err);
}
