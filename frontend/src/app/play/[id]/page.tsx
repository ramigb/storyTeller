"use client";

import { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Home, Volume2, VolumeX } from "lucide-react";

export default function StoryPlayer() {
    const params = useParams();
    const router = useRouter();
    const [story, setStory] = useState<any>(null);
    const [currentPageIndex, setCurrentPageIndex] = useState(0);
    const [isPlaying, setIsPlaying] = useState(true);
    const [audioError, setAudioError] = useState(false);
    const audioRef = useRef<HTMLAudioElement | null>(null);

    useEffect(() => {
        const fetchStory = async () => {
            try {
                const res = await fetch(`http://localhost:8000/api/stories/${params.id}`);
                if (!res.ok) throw new Error("Failed to fetch story");
                const data = await res.json();
                setStory(data);
            } catch (error) {
                console.error("Error fetching story:", error);
            }
        };

        if (params.id) {
            fetchStory();
        }
    }, [params.id]);

    useEffect(() => {
        if (story && story.pages[currentPageIndex]) {
            const page = story.pages[currentPageIndex];
            const audioUrl = `http://localhost:8000/stories/${story.id}/audio/page_${page.page_number}.mp3`;

            if (audioRef.current) {
                audioRef.current.src = audioUrl;
                if (isPlaying) {
                    audioRef.current.play().catch(e => {
                        console.error("Audio play failed:", e);
                        setAudioError(true);
                    });
                }
            }
        }
    }, [story, currentPageIndex]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "ArrowRight") handleNext();
            if (e.key === "ArrowLeft") handlePrev();
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [story, currentPageIndex]);

    const handleNext = () => {
        if (!story) return;
        if (currentPageIndex < story.pages.length - 1) {
            setCurrentPageIndex(prev => prev + 1);
        }
    };

    const handlePrev = () => {
        if (currentPageIndex > 0) {
            setCurrentPageIndex(prev => prev - 1);
        }
    };

    const toggleAudio = () => {
        if (audioRef.current) {
            if (isPlaying) {
                audioRef.current.pause();
            } else {
                audioRef.current.play().catch(console.error);
            }
            setIsPlaying(!isPlaying);
        }
    };

    if (!story) return <div className="flex min-h-screen items-center justify-center bg-black text-white">Loading Story...</div>;

    const currentPage = story.pages[currentPageIndex];

    return (
        <main className="flex min-h-screen flex-col items-center justify-center bg-black text-white overflow-hidden relative">
            {/* Audio Element */}
            <audio
                ref={audioRef}
                onEnded={() => {
                    // Optional: Auto-advance
                    // handleNext();
                }}
                onError={() => setAudioError(true)}
            />

            {/* Controls Overlay */}
            <div className="absolute top-0 left-0 w-full p-6 flex justify-between items-center z-50 bg-gradient-to-b from-black/80 to-transparent">
                <Link href={`/view/${params.id}`}>
                    <button className="flex items-center gap-2 text-white/80 hover:text-white transition-colors">
                        <Home size={24} />
                        <span className="font-medium">Back to Overview</span>
                    </button>
                </Link>
                <div className="flex items-center gap-4">
                    <button onClick={toggleAudio} className="text-white/80 hover:text-white transition-colors">
                        {isPlaying ? <Volume2 size={24} /> : <VolumeX size={24} />}
                    </button>
                    <div className="bg-white/10 px-4 py-1 rounded-full text-sm font-medium">
                        Page {currentPage.page_number} / {story.pages.length}
                    </div>
                </div>
            </div>

            {/* Main Content Area */}
            <div className="w-full h-full flex items-center justify-center p-4 md:p-12">
                <AnimatePresence mode="wait">
                    <motion.div
                        key={currentPageIndex}
                        initial={{ opacity: 0, x: 50 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -50 }}
                        transition={{ duration: 0.5, ease: "easeInOut" }}
                        className="w-full max-w-6xl grid grid-cols-1 md:grid-cols-2 gap-8 items-center"
                    >
                        {/* Image */}
                        <div className="relative aspect-square md:aspect-[4/3] rounded-2xl overflow-hidden shadow-2xl border border-white/10">
                            <img
                                src={`http://localhost:8000/stories/${story.id}/images/page_${currentPage.page_number}.png`}
                                alt={`Page ${currentPage.page_number}`}
                                className="object-cover w-full h-full"
                            />
                        </div>

                        {/* Text */}
                        <div className="flex flex-col gap-6 p-6 md:p-12 bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 shadow-xl">
                            <p className="text-xl md:text-3xl font-serif leading-relaxed text-white/90">
                                {currentPage.text_content}
                            </p>
                        </div>
                    </motion.div>
                </AnimatePresence>
            </div>

            {/* Navigation Buttons */}
            <button
                onClick={handlePrev}
                disabled={currentPageIndex === 0}
                className="absolute left-4 top-1/2 -translate-y-1/2 p-4 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30 disabled:cursor-not-allowed transition-all z-40 backdrop-blur-md"
            >
                <ChevronLeft size={32} />
            </button>

            <button
                onClick={handleNext}
                disabled={currentPageIndex === story.pages.length - 1}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-4 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30 disabled:cursor-not-allowed transition-all z-40 backdrop-blur-md"
            >
                <ChevronRight size={32} />
            </button>
        </main>
    );
}
