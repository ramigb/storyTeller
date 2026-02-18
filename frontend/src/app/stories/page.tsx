"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

export default function StoriesList() {
    const [stories, setStories] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch("http://localhost:8000/api/stories/")
            .then((res) => res.json())
            .then((data) => {
                setStories(data);
                setLoading(false);
            })
            .catch((err) => {
                console.error("Failed to fetch stories:", err);
                setLoading(false);
            });
    }, []);

    if (loading) return <div className="flex min-h-screen items-center justify-center">Loading stories...</div>;

    return (
        <main className="flex min-h-screen flex-col items-center p-8 md:p-24">
            <h1 className="text-4xl font-bold mb-12 bg-clip-text text-transparent bg-gradient-to-r from-pink-500 to-purple-500">
                Your Stories
            </h1>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full max-w-6xl">
                {stories.map((story) => (
                    <Link href={`/view/${story.id}`} key={story.id} className="glass p-6 rounded-xl hover:scale-105 transition-transform cursor-pointer group">
                        <h2 className="text-xl font-bold mb-2 group-hover:text-purple-400 transition-colors">{story.title}</h2>
                        <div className="flex flex-col gap-2 text-sm opacity-70">
                            <p><span className="font-semibold">Theme:</span> {story.theme}</p>
                            <p><span className="font-semibold">Protagonist:</span> {story.protagonist_name}</p>
                            <p><span className="font-semibold">Created:</span> {new Date(story.createdAt).toLocaleDateString()}</p>
                        </div>
                    </Link>
                ))}
            </div>

            {stories.length === 0 && (
                <div className="text-center opacity-50">
                    <p>No stories found.</p>
                    <Link href="/create" className="text-purple-400 hover:underline mt-2 inline-block">Create your first story</Link>
                </div>
            )}
        </main>
    );
}
