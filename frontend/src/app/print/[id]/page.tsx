"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";

export default function PrintView() {
    const params = useParams();
    const [story, setStory] = useState<any>(null);
    const [loading, setLoading] = useState(true);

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

    if (loading) return <div>Loading...</div>;
    if (!story) return <div>Story not found</div>;

    return (
        <div className="print-container bg-white text-black p-8 min-h-screen">
            <style jsx global>{`
        @media print {
          @page {
            margin: 0;
          }
          body {
            background: white;
            color: black;
          }
          .print-break {
            page-break-after: always;
          }
        }
      `}</style>

            <div className="text-center mb-16 print-break flex flex-col items-center justify-center h-screen">
                <h1 className="text-6xl font-bold mb-4">{story.title || "My Story"}</h1>
                <p className="text-2xl opacity-60">By Story Teller AI</p>
            </div>

            {story.pages.map((page: any, index: number) => (
                <div key={index} className="page-content print-break flex flex-col items-center justify-center h-screen p-16">
                    <div className="w-full max-w-2xl aspect-video bg-gray-200 mb-8 flex items-center justify-center border border-gray-300 overflow-hidden">
                        <img
                            src={`http://localhost:8000/stories/${story.id}/images/page_${page.page_number}.png`}
                            alt={`Page ${page.page_number}`}
                            className="object-cover w-full h-full"
                            onError={(e) => {
                                (e.target as HTMLImageElement).style.display = 'none';
                            }}
                        />
                    </div>
                    <p className="text-2xl font-serif leading-relaxed max-w-2xl text-center">
                        {page.text_content}
                    </p>
                    <div className="mt-8 text-sm opacity-30">Page {page.page_number}</div>
                </div>
            ))}
        </div>
    );
}
