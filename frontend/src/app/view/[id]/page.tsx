"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Toaster, toast } from "react-hot-toast";

export default function ViewStory() {
    const params = useParams();
    const [story, setStory] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [exporting, setExporting] = useState(false);
    const [isEditing, setIsEditing] = useState(false);

    useEffect(() => {
        const fetchStory = async () => {
            try {
                const res = await fetch(`http://localhost:8000/api/stories/${params.id}`);
                if (!res.ok) throw new Error("Failed to fetch story");
                const data = await res.json();
                setStory(data);
            } catch (error) {
                console.error("Error fetching story:", error);
            } finally {
                setLoading(false);
            }
        };

        if (params.id) {
            fetchStory();
        }
    }, [params.id]);

    const handleExportPDF = async () => {
        setExporting(true);
        try {
            const res = await fetch(`http://localhost:8000/api/export/pdf/${params.id}`, {
                method: "POST"
            });
            const data = await res.json();
            toast.success("PDF export started! Check the server console/output folder.");
        } catch (error) {
            console.error("Error exporting PDF:", error);
            toast.error("Failed to start PDF export.");
        } finally {
            setExporting(false);
        }
    };

    const handleExportVideo = async () => {
        setExporting(true);
        try {
            const res = await fetch(`http://localhost:8000/api/export/video/${params.id}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ pages: story.pages }) // Send pages just in case, though backend should fetch
            });
            const data = await res.json();
            toast.success("Video export started! Check the server console/output folder.");
        } catch (error) {
            console.error("Error exporting Video:", error);
            toast.error("Failed to start Video export.");
        } finally {
            setExporting(false);
        }
    };

    const handleSave = async () => {
        try {
            const res = await fetch(`http://localhost:8000/api/stories/${params.id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    title: story.title,
                    pages: story.pages.map((p: any) => ({
                        id: p.id,
                        text_content: p.text_content
                    }))
                })
            });

            if (!res.ok) throw new Error("Failed to save story");

            const updatedStory = await res.json();
            setStory(updatedStory);
            setIsEditing(false);
            toast.success("Story saved successfully!");
        } catch (error) {
            console.error("Error saving story:", error);
            toast.error("Failed to save story.");
        }
    };

    const [imageVersions, setImageVersions] = useState<Record<number, number>>({});
    const [regenerating, setRegenerating] = useState<Record<number, boolean>>({});

    const handleRegenerateImage = async (page: any) => {
        if (regenerating[page.page_number]) return;

        setRegenerating(prev => ({ ...prev, [page.page_number]: true }));
        try {
            const res = await fetch("http://localhost:8000/api/generate/image", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    story_id: story.id,
                    page_number: page.page_number,
                    prompt: page.image_prompt || page.image_description // Handle both naming conventions
                })
            });

            if (!res.ok) throw new Error("Failed to regenerate image");

            // Force image refresh
            setImageVersions(prev => ({ ...prev, [page.page_number]: (prev[page.page_number] || 0) + 1 }));
            toast.success("Image regenerated successfully!");
        } catch (error) {
            console.error("Error regenerating image:", error);
            toast.error("Failed to regenerate image.");
        } finally {
            setRegenerating(prev => ({ ...prev, [page.page_number]: false }));
        }
    };

    if (loading) return <div className="flex min-h-screen items-center justify-center">Loading Story...</div>;
    if (!story) return <div className="flex min-h-screen items-center justify-center">Story not found</div>;

    return (
        <main className="flex min-h-screen flex-col items-center p-8 md:p-24">
            <Toaster position="bottom-right" />
            <div className="w-full max-w-6xl flex justify-between items-center mb-8">
                {isEditing ? (
                    <input
                        type="text"
                        value={story.title}
                        onChange={(e) => setStory({ ...story, title: e.target.value })}
                        className="text-3xl font-bold bg-transparent border-b border-white/20 focus:border-purple-500 outline-none w-full max-w-xl"
                    />
                ) : (
                    <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-pink-500 to-purple-500">
                        {story.title}
                    </h1>
                )}
                <div className="flex gap-4">
                    <Link href={`/print/${params.id}`}>
                        <button className="px-6 py-3 rounded-full border border-white/20 hover:bg-white/10 transition-all">
                            Print View
                        </button>
                    </Link>
                    <Link href={`/play/${params.id}`}>
                        <button className="px-6 py-3 rounded-full bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 font-bold transition-all shadow-lg hover:shadow-pink-500/25">
                            Play Story
                        </button>
                    </Link>
                    <button
                        onClick={() => isEditing ? handleSave() : setIsEditing(true)}
                        className={`px-6 py-3 rounded-full font-bold transition-all ${isEditing
                            ? "bg-green-600 hover:bg-green-700"
                            : "bg-white/10 hover:bg-white/20"
                            }`}
                    >
                        {isEditing ? "Save Changes" : "Edit Story"}
                    </button>
                    <button
                        onClick={handleExportPDF}
                        disabled={exporting}
                        className="px-6 py-3 rounded-full bg-blue-600 hover:bg-blue-700 font-bold transition-all disabled:opacity-50"
                    >
                        Export PDF
                    </button>
                    <button
                        onClick={handleExportVideo}
                        disabled={exporting}
                        className="px-6 py-3 rounded-full bg-purple-600 hover:bg-purple-700 font-bold transition-all disabled:opacity-50"
                    >
                        Export Video
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-16 w-full max-w-4xl">
                {story.pages.map((page: any, index: number) => (
                    <div key={index} className="flex flex-col items-center gap-8">
                        <div className="w-full aspect-square md:aspect-video relative rounded-xl overflow-hidden shadow-2xl group">
                            {/* Use real image URL */}
                            <img
                                src={`http://localhost:8000/stories/${story.id}/images/page_${page.page_number}.png?v=${imageVersions[page.page_number] || 0}`}
                                alt={`Page ${page.page_number}`}
                                className="object-cover w-full h-full"
                                onError={(e) => {
                                    const img = e.target as HTMLImageElement;
                                    img.src = "/placeholder.svg";
                                    // Poll for image availability
                                    if (!regenerating[page.page_number]) {
                                        const intervalId = setInterval(() => {
                                            const testImg = new Image();
                                            testImg.onload = () => {
                                                clearInterval(intervalId);
                                                setImageVersions(prev => ({ ...prev, [page.page_number]: (prev[page.page_number] || 0) + 1 }));
                                            };
                                            testImg.src = `http://localhost:8000/stories/${story.id}/images/page_${page.page_number}.png?t=${Date.now()}`;
                                        }, 3000); // Check every 3 seconds
                                    }
                                }}
                            />
                            <button
                                onClick={() => handleRegenerateImage(page)}
                                disabled={regenerating[page.page_number]}
                                className="absolute top-4 right-4 bg-black/60 hover:bg-black/80 text-white px-4 py-2 rounded-full text-sm font-medium backdrop-blur-sm transition-all opacity-0 group-hover:opacity-100 disabled:opacity-50"
                            >
                                {regenerating[page.page_number] ? "Regenerating..." : "Regenerate Image"}
                            </button>
                        </div>
                        <div className="w-full max-w-2xl">
                            {isEditing ? (
                                <textarea
                                    value={page.text_content}
                                    onChange={(e) => {
                                        const newPages = [...story.pages];
                                        newPages[index] = { ...newPages[index], text_content: e.target.value };
                                        setStory({ ...story, pages: newPages });
                                    }}
                                    className="w-full h-48 p-4 rounded-lg bg-black/20 border border-white/10 focus:border-purple-500 outline-none resize-none text-xl font-serif leading-relaxed"
                                />
                            ) : (
                                <p className="text-xl md:text-2xl font-serif leading-relaxed text-center">
                                    {page.text_content}
                                </p>
                            )}
                        </div>
                        <div className="w-full h-px bg-white/10" />
                    </div>
                ))}
            </div>
        </main>
    );
}
