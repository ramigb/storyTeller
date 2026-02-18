"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Navbar() {
    const pathname = usePathname();

    const isActive = (path: string) => pathname === path;

    return (
        <nav className="w-full border-b border-white/10 bg-black/20 backdrop-blur-md sticky top-0 z-50">
            <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
                <Link href="/" className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-pink-500 to-purple-500 hover:opacity-80 transition-opacity">
                    StoryTeller
                </Link>

                <div className="flex gap-6">
                    <Link
                        href="/create"
                        className={`text-sm font-medium transition-colors hover:text-white ${isActive('/create') ? 'text-white' : 'text-white/60'}`}
                    >
                        Create
                    </Link>
                    <Link
                        href="/stories"
                        className={`text-sm font-medium transition-colors hover:text-white ${isActive('/stories') ? 'text-white' : 'text-white/60'}`}
                    >
                        Browse Stories
                    </Link>
                </div>
            </div>
        </nav>
    );
}
