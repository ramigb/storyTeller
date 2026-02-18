"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";

export default function DraftEditor() {
    const router = useRouter();
    const params = useParams();
    const [story, setStory] = useState<any>(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        // Load draft from localStorage for now
        const savedDraft = localStorage.getItem("currentDraft");
        if (savedDraft) {
            setStory(JSON.parse(savedDraft));
        }
    }, []);

    const handleGenerateAssets = async () => {
        setLoading(true);
        try {
            // 1. Create Story in DB
            const createRes = await fetch("http://localhost:8000/api/stories", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    ...story.parameters, // theme, etc.
                    title: story.title,
                    pages: story.pages,
                    // Pass advanced parameters
                    llm_model: story.advanced?.llm_model,
                    page_count: story.advanced?.page_count,
                    tts_voice: story.advanced?.tts_voice,
                    tts_speed: story.advanced?.tts_speed,
                    text_length: story.advanced?.text_length
                }),
            });
            const createdStory = await createRes.json();

            if (!createdStory.id) throw new Error("Failed to create story");

            // 2. Trigger Asset Generation
            const assetRes = await fetch("http://localhost:8000/api/generate/assets", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    story_id: createdStory.id,
                    pages: story.pages
                }),
            });

            console.log("Assets generation started:", await assetRes.json());

            // 3. Redirect to View Page
            router.push(`/view/${createdStory.id}`);
        } catch (error) {
            console.error("Error generating assets:", error);
            alert("Failed to generate assets. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const updatePage = (index: number, field: string, value: string) => {
        const newPages = [...story.pages];
        newPages[index] = { ...newPages[index], [field]: value };
        setStory({ ...story, pages: newPages });
    };

    if (!story) return <div className="flex min-h-screen items-center justify-center">Loading...</div>;

    return (
        <main className="flex min-h-screen flex-col items-center p-8 md:p-24">
            <div className="w-full max-w-6xl flex justify-between items-center mb-8">
                <div className="flex-1 mr-8">
                    <label className="text-sm font-medium opacity-70 block mb-1">Story Title</label>
                    <input
                        type="text"
                        value={story.title || ""}
                        onChange={(e) => setStory({ ...story, title: e.target.value })}
                        className="text-3xl font-bold bg-transparent border-b border-white/20 focus:border-purple-500 outline-none w-full bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent placeholder-white/30"
                        placeholder="Enter Story Title..."
                    />
                </div>
                <button
                    onClick={handleGenerateAssets}
                    disabled={loading}
                    className="px-6 py-3 rounded-full bg-gradient-to-r from-green-500 to-emerald-600 font-bold hover:shadow-lg disabled:opacity-50 transition-all"
                >
                    {loading ? "Starting Generation..." : "Approve & Generate Assets"}
                </button>
            </div>

            <div className="grid grid-cols-1 gap-8 w-full max-w-6xl">
                {story.pages && Array.isArray(story.pages) ? (
                    story.pages.map((page: any, index: number) => (
                        <div key={index} className="glass p-6 rounded-xl flex flex-col md:flex-row gap-6">
                            <div className="flex-1 flex flex-col gap-2">
                                <label className="text-sm font-medium opacity-70">Page {page.page_number} Text</label>
                                <textarea
                                    className="w-full h-48 p-4 rounded-lg bg-black/20 border border-white/10 focus:border-purple-500 outline-none resize-none"
                                    value={page.text_content}
                                    onChange={(e) => updatePage(index, "text_content", e.target.value)}
                                />
                            </div>
                            <div className="flex-1 flex flex-col gap-2">
                                <label className="text-sm font-medium opacity-70">Image Description</label>
                                <textarea
                                    className="w-full h-48 p-4 rounded-lg bg-black/20 border border-white/10 focus:border-blue-500 outline-none resize-none font-mono text-sm"
                                    value={page.image_description}
                                    onChange={(e) => updatePage(index, "image_description", e.target.value)}
                                />
                                <div className="h-32 bg-black/40 rounded-lg flex items-center justify-center border border-dashed border-white/20">
                                    <span className="text-xs opacity-50">Image Placeholder</span>
                                </div>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="text-center text-red-500">
                        Error: Invalid story format. Please try generating again.
                        <pre className="text-xs text-left mt-4 bg-black/50 p-4 rounded overflow-auto max-w-full">
                            {JSON.stringify(story, null, 2)}
                        </pre>
                    </div>
                )}
            </div>
        </main>
    );
}
