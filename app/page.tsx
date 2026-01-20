"use client"

import Link from "next/link"
import {
  BookOpen,
  FolderOpen,
  GraduationCap,
  BarChart3,
  ChevronRight,
  Flame,
  Target,
  TrendingUp
} from "lucide-react"
import { MobileNav } from "@/components/mobile-nav"

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="bg-card border-b border-border px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <GraduationCap className="w-4 h-4 text-primary-foreground" />
          </div>
          <span className="text-base font-semibold">智学备考</span>
        </div>
      </header>

      <main className="flex-1 px-4 py-5 pb-24">
        {/* Stats Row */}
        <div className="flex gap-3 mb-5">
          <div className="flex-1 bg-card rounded-xl border border-border p-3">
            <div className="flex items-center gap-2 mb-1">
              <Target className="w-4 h-4 text-primary" />
              <span className="text-xs text-muted-foreground">今日刷题</span>
            </div>
            <p className="text-xl font-bold">32</p>
          </div>
          <div className="flex-1 bg-card rounded-xl border border-border p-3">
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp className="w-4 h-4 text-chart-2" />
              <span className="text-xs text-muted-foreground">正确率</span>
            </div>
            <p className="text-xl font-bold">78%</p>
          </div>
          <div className="flex-1 bg-card rounded-xl border border-border p-3">
            <div className="flex items-center gap-2 mb-1">
              <Flame className="w-4 h-4 text-chart-3" />
              <span className="text-xs text-muted-foreground">连续</span>
            </div>
            <p className="text-xl font-bold">7天</p>
          </div>
        </div>

        {/* Main Entry Cards */}
        <div className="space-y-3">
          <Link href="/library" className="block">
            <div className="bg-card rounded-2xl border border-border p-4 flex items-center gap-4 active:scale-[0.99] transition-transform">
              <div className="w-12 h-12 bg-chart-4/10 rounded-xl flex items-center justify-center shrink-0">
                <FolderOpen className="w-6 h-6 text-chart-4" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-foreground">资料库</h3>
                <p className="text-xs text-muted-foreground">按科目管理学习资料，AI生成题库</p>
              </div>
              <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0" />
            </div>
          </Link>

          <Link href="/admin" className="block">
            <div className="bg-card rounded-2xl border border-border p-4 flex items-center gap-4 active:scale-[0.99] transition-transform">
              <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center shrink-0">
                <BookOpen className="w-6 h-6 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-foreground">题库</h3>
                <p className="text-xs text-muted-foreground">手动创建、导入题库、分类管理</p>
              </div>
              <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0" />
            </div>
          </Link>

          <Link href="/quiz?from=home" className="block">
            <div className="bg-card rounded-2xl border border-border p-4 flex items-center gap-4 active:scale-[0.99] transition-transform">
              <div className="w-12 h-12 bg-chart-2/10 rounded-xl flex items-center justify-center shrink-0">
                <Target className="w-6 h-6 text-chart-2" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-foreground">刷题</h3>
                <p className="text-xs text-muted-foreground">选择题库开始练习</p>
              </div>
              <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0" />
            </div>
          </Link>

          <Link href="/dashboard" className="block">
            <div className="bg-card rounded-2xl border border-border p-4 flex items-center gap-4 active:scale-[0.99] transition-transform">
              <div className="w-12 h-12 bg-chart-3/10 rounded-xl flex items-center justify-center shrink-0">
                <BarChart3 className="w-6 h-6 text-chart-3" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-foreground">学习中心</h3>
                <p className="text-xs text-muted-foreground">统计、错题本、打卡记录</p>
              </div>
              <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0" />
            </div>
          </Link>
        </div>

        {/* Bottom Tips */}
        <p className="text-xs text-muted-foreground text-center mt-6">
          上传课程资料自动生成题库，或手动创建专属题库
        </p>
      </main>

      {/* Bottom Navigation */}
      {/* Bottom Navigation */}
      <MobileNav />
    </div>
  )
}
