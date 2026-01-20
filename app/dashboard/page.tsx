"use client"

import Link from "next/link"
import {
  BookOpen,
  Target,
  Flame,
  TrendingUp,
  ArrowRight,
  RotateCcw,
  Calendar,
  Trophy,
  GraduationCap,
  FolderOpen,
  Edit3,
  Clock,
  ChevronRight,
  BarChart3,
  User
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { MobileNav } from "@/components/mobile-nav"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { useMaterials } from "@/hooks/use-materials"

const recentMistakes = [
  { id: 1, title: "极限的定义", subject: "高等数学", time: "2 小时前" },
  { id: 2, title: "定积分的计算", subject: "高等数学", time: "5 小时前" },
  { id: 3, title: "四级词汇 abandon", subject: "大学英语", time: "1 天前" },
]


const getHeatmapColor = (count: number) => {
  if (count === 0) return "bg-secondary"
  if (count === 1) return "bg-primary/20"
  if (count === 2) return "bg-primary/40"
  if (count === 3) return "bg-primary/60"
  return "bg-primary"
}

export default function DashboardPage() {
  const { materials, questionBanks: realBanks, stats, isDemoMode, initialized } = useMaterials()

  if (!initialized) return null

  // Calculate stats
  // For demo mode, match the user's screenshot: Today 32, Accuracy 78%, Streak 7
  const accuracy = isDemoMode ? 78 : (stats.totalCount > 0 ? Math.round((stats.correctCount / stats.totalCount) * 100) : 0)
  const streak = isDemoMode ? 7 : stats.streak
  const displayTotalQuestions = isDemoMode ? 1240 : stats.totalCount // Random high number for demo total
  const todayGoal = 50
  const todayCompleted = isDemoMode ? 32 : stats.todayCount

  // Heatmap Data
  const heatmapData = []
  const today = new Date()
  for (let i = 27; i >= 0; i--) {
    const date = new Date(today)
    date.setDate(date.getDate() - i)
    const dateStr = date.toISOString().split('T')[0]
    // For demo, generate some fake pattern if needed, but for now just 0 or random if demo
    let count = stats.heatmap[dateStr] || 0
    if (isDemoMode) {
      // Simple consistent demo pattern based on date
      count = (date.getDate() % 5) + 1
    }
    heatmapData.push({
      date: dateStr,
      count: count,
    })
  }

  // Question banks derived from Real Question Banks (and maybe completed materials if needed, but let's prioritize Banks)
  // If no banks, maybe we show materials as fallback? The user said "Question Banks" (Materials database).
  // Current logic in AdminPage uses "QuestionBank". Library uses "Material".
  // Dashboard "My Question Banks" should likely show QuestionBanks.

  const questionBanks = realBanks.map((b) => ({
    id: b.id,
    name: b.name,
    subject: b.subject,
    count: b.questionCount,
    progress: 0 // No progress tracking for banks yet
  }))

  // If we want to show materials too, we could concat or having separate sections. 
  // Given the previous code showed materials as banks, maybe I should preserve that behavior if banks are empty?
  // But strictly "Question Bank" is variable `questionBanks`.

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Mobile Header */}
      <header className="bg-card border-b border-border px-4 py-3 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 bg-primary rounded-xl flex items-center justify-center">
            <GraduationCap className="w-5 h-5 text-primary-foreground" />
          </div>
          <span className="text-lg font-semibold text-foreground">学习中心</span>
        </div>
        <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="用户资料">
          <User className="w-5 h-5" />
        </Button>
      </header>

      <main className="flex-1 px-4 py-4 pb-24 overflow-y-auto">
        {/* Demo Mode Alert */}
        {isDemoMode && (
          <div className="mb-4 bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-3 flex items-center gap-2 text-yellow-600">
            <Clock className="w-4 h-4" />
            <span className="text-xs font-medium">演示模式：当前显示示例学习数据</span>
          </div>
        )}

        {/* Welcome Banner */}
        <div className="bg-gradient-to-br from-primary to-primary/80 rounded-2xl p-5 mb-5 text-primary-foreground relative overflow-hidden">
          <div className="absolute right-0 top-0 w-24 h-24 bg-primary-foreground/10 rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="relative">
            <div className="flex items-center gap-1.5 mb-1">
              <Flame className="w-4 h-4" />
              <span className="text-sm font-medium">连续打卡 {streak} 天</span>
            </div>
            <h1 className="text-xl font-bold mb-3">早安，同学!</h1>
            <div className="bg-primary-foreground/20 rounded-xl p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm">今日目标</span>
                <span className="text-sm font-semibold">{todayCompleted}/{todayGoal} 题</span>
              </div>
              <Progress value={(todayCompleted / todayGoal) * 100} className="h-2 bg-primary-foreground/20" />
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-3 gap-3 mb-5">
          <div className="bg-card rounded-xl border border-border p-3 text-center">
            <div className="w-9 h-9 bg-accent rounded-lg flex items-center justify-center mx-auto mb-2">
              <BookOpen className="w-4 h-4 text-primary" />
            </div>
            <p className="text-lg font-bold text-foreground">{displayTotalQuestions}</p>
            <p className="text-xs text-muted-foreground">刷题数</p>
          </div>
          <div className="bg-card rounded-xl border border-border p-3 text-center">
            <div className="w-9 h-9 bg-chart-2/10 rounded-lg flex items-center justify-center mx-auto mb-2">
              <Target className="w-4 h-4 text-chart-2" />
            </div>
            <p className="text-lg font-bold text-foreground">{accuracy}%</p>
            <p className="text-xs text-muted-foreground">正确率</p>
          </div>
          <div className="bg-card rounded-xl border border-border p-3 text-center">
            <div className="w-9 h-9 bg-chart-3/10 rounded-lg flex items-center justify-center mx-auto mb-2">
              <Flame className="w-4 h-4 text-chart-3" />
            </div>
            <p className="text-lg font-bold text-foreground">{streak}</p>
            <p className="text-xs text-muted-foreground">连续天数</p>
          </div>
        </div>

        {/* Learning Heatmap */}
        <div className="bg-card rounded-xl border border-border p-4 mb-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-primary" />
              <span className="font-medium text-foreground text-sm">学习热力图</span>
            </div>
            <span className="text-xs text-muted-foreground">近4周</span>
          </div>
          <div className="grid grid-cols-7 gap-1.5 mb-2">
            {heatmapData.map((day, index) => (
              <div
                key={index}
                className={`aspect-square rounded-sm ${getHeatmapColor(day.count)}`}
                title={`${day.date}: ${day.count} 道题`}
              />
            ))}
          </div>
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>少</span>
            <div className="flex items-center gap-1">
              <div className="w-2.5 h-2.5 rounded-sm bg-secondary" />
              <div className="w-2.5 h-2.5 rounded-sm bg-primary/20" />
              <div className="w-2.5 h-2.5 rounded-sm bg-primary/40" />
              <div className="w-2.5 h-2.5 rounded-sm bg-primary/60" />
              <div className="w-2.5 h-2.5 rounded-sm bg-primary" />
            </div>
            <span>多</span>
          </div>
        </div>

        {/* Question Banks */}
        <div className="bg-card rounded-xl border border-border mb-5">
          <div className="p-4 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-primary" />
              <span className="font-medium text-foreground text-sm">我的题库</span>
            </div>
            <Link href="/admin" className="text-xs text-primary font-medium">
              查看全部
            </Link>
          </div>
          <div className="divide-y divide-border">
            {questionBanks.length > 0 ? (
              questionBanks.map((bank, index) => (
                <Link
                  key={`${bank.id}-${index}`}
                  href={`/quiz?subject=${encodeURIComponent(bank.subject)}`}
                  className="flex items-center gap-3 p-4 active:bg-secondary/50"
                >
                  <div className="w-10 h-10 bg-accent rounded-xl flex items-center justify-center shrink-0">
                    <GraduationCap className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-foreground text-sm truncate">{bank.name}</h3>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-xs text-muted-foreground">{bank.count}题</span>
                      <div className="flex items-center gap-1.5 flex-1">
                        <Progress value={bank.progress} className="h-1 flex-1 max-w-[80px]" />
                        <span className="text-xs text-muted-foreground">{bank.progress}%</span>
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0" />
                </Link>
              ))
            ) : (
              <div className="p-8 text-center">
                <BookOpen className="w-10 h-10 text-muted-foreground mx-auto mb-2 opacity-50" />
                <p className="text-sm text-muted-foreground mb-4">暂无题库，请先上传资料生成</p>
                <Link href="/library">
                  <Button size="sm" variant="outline">去上传</Button>
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Recent Mistakes */}
        {recentMistakes.length > 0 && (
          <div className="bg-card rounded-xl border border-border">
            <div className="p-4 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <RotateCcw className="w-4 h-4 text-destructive" />
                <span className="font-medium text-foreground text-sm">错题回顾</span>
              </div>
              <button className="text-xs text-primary font-medium" aria-label="查看全部错题">
                查看全部
              </button>
            </div>
            <div className="divide-y divide-border">
              {recentMistakes.map((mistake) => (
                <div
                  key={mistake.id}
                  className="flex items-center justify-between p-4"
                >
                  <div className="flex-1 min-w-0 pr-3">
                    <h3 className="font-medium text-foreground text-sm truncate">{mistake.title}</h3>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="secondary" className="text-xs h-5 px-1.5 shrink-0">
                        {mistake.subject}
                      </Badge>
                      <span className="text-xs text-muted-foreground flex items-center gap-1 truncate">
                        <Clock className="w-3 h-3 shrink-0" />
                        {mistake.time}
                      </span>
                    </div>
                  </div>
                  <Button size="sm" variant="outline" className="h-8 text-xs bg-transparent shrink-0">
                    复习
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Floating Action Button */}
      <Link
        href="/quiz"
        className="fixed bottom-24 right-4 w-14 h-14 bg-primary rounded-full flex items-center justify-center shadow-lg active:scale-95 transition-transform"
        aria-label="开始做题"
      >
        <BookOpen className="w-6 h-6 text-primary-foreground" />
      </Link>

      {/* Bottom Navigation */}
      <MobileNav />
    </div>
  )
}
