"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
    GraduationCap,
    FolderOpen,
    BookOpen,
    BarChart3
} from "lucide-react"

export function MobileNav() {
    const pathname = usePathname()

    const isActive = (path: string) => pathname === path

    return (
        <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border px-6 py-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] z-50">
            <div className="flex items-center justify-around max-w-md mx-auto">
                <Link
                    href="/"
                    className={`flex flex-col items-center gap-1 py-2 px-4 transition-colors ${isActive("/") ? "text-primary" : "text-muted-foreground hover:text-foreground"
                        }`}
                >
                    <GraduationCap className="w-6 h-6" />
                    <span className={`text-[10px] ${isActive("/") ? "font-medium" : ""}`}>首页</span>
                </Link>

                <Link
                    href="/library"
                    className={`flex flex-col items-center gap-1 py-2 px-4 transition-colors ${isActive("/library") ? "text-primary" : "text-muted-foreground hover:text-foreground"
                        }`}
                >
                    <FolderOpen className="w-6 h-6" />
                    <span className={`text-[10px] ${isActive("/library") ? "font-medium" : ""}`}>资料库</span>
                </Link>

                <Link
                    href="/admin"
                    className={`flex flex-col items-center gap-1 py-2 px-4 transition-colors ${isActive("/admin") ? "text-primary" : "text-muted-foreground hover:text-foreground"
                        }`}
                >
                    <BookOpen className="w-6 h-6" />
                    <span className={`text-[10px] ${isActive("/admin") ? "font-medium" : ""}`}>题库</span>
                </Link>

                <Link
                    href="/dashboard"
                    className={`flex flex-col items-center gap-1 py-2 px-4 transition-colors ${isActive("/dashboard") ? "text-primary" : "text-muted-foreground hover:text-foreground"
                        }`}
                >
                    <BarChart3 className="w-6 h-6" />
                    <span className={`text-[10px] ${isActive("/dashboard") ? "font-medium" : ""}`}>我的</span>
                </Link>
            </div>
        </nav>
    )
}
