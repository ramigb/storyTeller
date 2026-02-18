import path from 'path';
import dotenv from 'dotenv';

const envPath = path.resolve(process.cwd(), '.env');
console.log("Current Working Directory:", process.cwd());
console.log("Loading .env from:", envPath);

const result = dotenv.config({ path: envPath, debug: true });
if (result.error) {
    console.error("Error loading .env:", result.error);
}

console.log("Loaded Env Keys:", Object.keys(process.env).filter(k => k.includes('KEY') || k.includes('URL')));

import express from 'express';
import cors from 'cors';
import storyRouter from './routes/story';
import generationRouter from './routes/generation';
import exportRouter from './routes/export';

const app = express();
const PORT = process.env.PORT || 8000;

app.use(cors({
    origin: ['http://localhost:3000', 'http://localhost:8000'],
    credentials: true
}));
app.use(express.json());

app.use('/api', storyRouter);
app.use('/api', generationRouter);
app.use('/api', exportRouter);
app.use(express.static('public'));

app.get('/', (req, res) => {
    res.json({ message: 'Story Teller API is running' });
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
