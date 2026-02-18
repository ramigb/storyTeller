"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CreateStory() {
    const router = useRouter();
    const [prompt, setPrompt] = useState("");
    const [loading, setLoading] = useState(false);
    const [params, setParams] = useState<any>(null);
    const [showAdvanced, setShowAdvanced] = useState(false);

    // Advanced Options State
    const [model, setModel] = useState("moonshotai/kimi-k2-thinking");
    const [pageCount, setPageCount] = useState(5);
    const [textLength, setTextLength] = useState("medium");
    const [ttsVoice, setTtsVoice] = useState("alloy");
    const [ttsSpeed, setTtsSpeed] = useState(1.0);

    const models = [
        { id: "moonshotai/kimi-k2-thinking", name: "Kimi K2 Thinking" },
        { id: "google/gemini-2.0-flash-thinking-exp:free", name: "Gemini 2.0 Flash Thinking" },
        { id: "deepseek/deepseek-r1", name: "DeepSeek R1" },
        { id: "anthropic/claude-3.5-sonnet", name: "Claude 3.5 Sonnet" },
    ];

    const voices = ["alloy", "echo", "fable", "onyx", "nova", "shimmer"];
    const lengths = ["short", "medium", "long"];

    const handleAnalyze = async () => {
        setLoading(true);
        try {
            const res = await fetch("http://localhost:8000/api/generate/params", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ prompt }),
            });
            const data = await res.json();
            setParams(data.parameters);
        } catch (error) {
            console.error("Error analyzing prompt:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleGenerateDraft = async () => {
        setLoading(true);
        try {
            const res = await fetch("http://localhost:8000/api/generate/draft", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    prompt,
                    parameters: params,
                    page_count: pageCount,
                    model,
                    text_length: textLength
                }),
            });
            const data = await res.json();
            // TODO: Save draft to state/DB and redirect
            console.log("Draft generated:", data);
            // For now, just log it. We need a way to pass this to the next page.
            // Maybe save to localStorage or use a context.
            localStorage.setItem("currentDraft", JSON.stringify({
                ...data,
                parameters: params,
                advanced: {
                    llm_model: model,
                    page_count: pageCount,
                    tts_voice: ttsVoice,
                    tts_speed: ttsSpeed,
                    text_length: textLength
                }
            }));
            router.push("/draft/new");
        } catch (error) {
            console.error("Error generating draft:", error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="flex min-h-screen flex-col items-center p-24">
            <h1 className="text-4xl font-bold mb-8 bg-clip-text text-transparent bg-gradient-to-r from-pink-500 to-purple-500">
                Start Your Story
            </h1>

            <div className="w-full max-w-2xl glass p-8 rounded-2xl">
                {!params ? (
                    <div className="flex flex-col gap-4">
                        <label className="text-lg font-medium">What is your story about?</label>
                        <textarea
                            className="w-full h-32 p-4 rounded-lg bg-black/20 border border-white/10 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 outline-none transition-all"
                            placeholder="A brave knight who fights a dragon made of candy..."
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                        />
                        <button
                            onClick={handleAnalyze}
                            disabled={loading || !prompt}
                            className="mt-4 px-6 py-3 rounded-full bg-gradient-to-r from-indigo-600 to-purple-600 font-bold hover:shadow-lg disabled:opacity-50 transition-all"
                        >
                            {loading ? "Analyzing..." : "Analyze Story Idea"}
                        </button>

                        {/* Advanced Options Toggle */}
                        <div className="mt-4">
                            <button
                                onClick={() => setShowAdvanced(!showAdvanced)}
                                className="text-sm text-white/50 hover:text-white flex items-center gap-2 transition-colors"
                            >
                                {showAdvanced ? "Hide Advanced Options" : "Show Advanced Options"}
                                <span>{showAdvanced ? "▲" : "▼"}</span>
                            </button>

                            {showAdvanced && (
                                <div className="mt-4 p-4 rounded-xl bg-black/20 border border-white/5 grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-2">
                                    <div className="flex flex-col gap-2">
                                        <label className="text-xs font-medium opacity-70">AI Model</label>
                                        <select
                                            value={model}
                                            onChange={(e) => setModel(e.target.value)}
                                            className="p-2 rounded-lg bg-black/40 border border-white/10 text-sm outline-none focus:border-purple-500"
                                        >
                                            {models.map(m => (
                                                <option key={m.id} value={m.id}>{m.name}</option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="flex flex-col gap-2">
                                        <label className="text-xs font-medium opacity-70">Page Count: {pageCount}</label>
                                        <input
                                            type="range"
                                            min="3"
                                            max="10"
                                            value={pageCount}
                                            onChange={(e) => setPageCount(parseInt(e.target.value))}
                                            className="accent-purple-500"
                                        />
                                    </div>

                                    <div className="flex flex-col gap-2">
                                        <label className="text-xs font-medium opacity-70">Text Length</label>
                                        <div className="flex gap-2">
                                            {lengths.map(l => (
                                                <button
                                                    key={l}
                                                    onClick={() => setTextLength(l)}
                                                    className={`px-3 py-1 rounded-full text-xs border ${textLength === l ? 'bg-purple-500/20 border-purple-500 text-purple-200' : 'border-white/10 hover:bg-white/5'}`}
                                                >
                                                    {l.charAt(0).toUpperCase() + l.slice(1)}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-2">
                                        <label className="text-xs font-medium opacity-70">TTS Voice</label>
                                        <select
                                            value={ttsVoice}
                                            onChange={(e) => setTtsVoice(e.target.value)}
                                            className="p-2 rounded-lg bg-black/40 border border-white/10 text-sm outline-none focus:border-purple-500"
                                        >
                                            {voices.map(v => (
                                                <option key={v} value={v}>{v.charAt(0).toUpperCase() + v.slice(1)}</option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="flex flex-col gap-2">
                                        <label className="text-xs font-medium opacity-70">TTS Speed: {ttsSpeed}x</label>
                                        <input
                                            type="range"
                                            min="0.25"
                                            max="4.0"
                                            step="0.25"
                                            value={ttsSpeed}
                                            onChange={(e) => setTtsSpeed(parseFloat(e.target.value))}
                                            className="accent-purple-500"
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="flex flex-col gap-6">
                        <h2 className="text-2xl font-semibold">Story Parameters</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {Object.entries(params).map(([key, value]) => (
                                <div key={key} className="flex flex-col gap-2">
                                    <label className="text-sm font-medium opacity-70 capitalize">
                                        {key.replace(/_/g, " ")}
                                    </label>
                                    {key === 'characters' ? (
                                        <div className="flex flex-col gap-2">
                                            {(value as any[]).map((char: any, index: number) => (
                                                <div key={index} className="flex flex-col gap-1 p-2 bg-white/5 rounded">
                                                    <input
                                                        type="text"
                                                        value={char.name || ""}
                                                        onChange={(e) => {
                                                            const newChars = [...(value as any[])];
                                                            newChars[index].name = e.target.value;
                                                            setParams({ ...params, characters: newChars });
                                                        }}
                                                        className="bg-transparent border-b border-white/10 outline-none text-sm font-bold"
                                                        placeholder="Name"
                                                    />
                                                    <textarea
                                                        value={char.description || ""}
                                                        onChange={(e) => {
                                                            const newChars = [...(value as any[])];
                                                            newChars[index].description = e.target.value;
                                                            setParams({ ...params, characters: newChars });
                                                        }}
                                                        className="bg-transparent border-b border-white/10 outline-none text-xs h-16 resize-none"
                                                        placeholder="Description"
                                                    />
                                                </div>
                                            ))}
                                            <button
                                                onClick={() => {
                                                    const newChars = [...(value as any[] || []), { name: "", description: "" }];
                                                    setParams({ ...params, characters: newChars });
                                                }}
                                                className="text-xs text-purple-400 hover:text-purple-300 text-left"
                                            >
                                                + Add Character
                                            </button>
                                        </div>
                                    ) : (
                                        <input
                                            type="text"
                                            value={(value as string) || ""}
                                            onChange={(e) =>
                                                setParams({ ...params, [key]: e.target.value })
                                            }
                                            className="w-full p-3 rounded-lg bg-black/20 border border-white/10 focus:border-purple-500 outline-none"
                                        />
                                    )}
                                </div>
                            ))}
                        </div>
                        <div className="flex gap-4 mt-4">
                            <button
                                onClick={() => setParams(null)}
                                className="px-6 py-3 rounded-full border border-white/20 hover:bg-white/10 transition-all"
                            >
                                Back
                            </button>
                            <button
                                onClick={handleGenerateDraft}
                                disabled={loading}
                                className="flex-1 px-6 py-3 rounded-full bg-gradient-to-r from-pink-600 to-purple-600 font-bold hover:shadow-lg disabled:opacity-50 transition-all"
                            >
                                {loading ? "Generating Draft..." : "Generate Story Draft"}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </main>
    );
}
