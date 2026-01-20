"use client"

import React, { useState, useEffect, Suspense } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import Link from "next/link"
import { useMaterials } from "@/hooks/use-materials"
import {
    Clock,
    ArrowLeft,
    CheckCircle2,
    X,
    RotateCcw,
    Lightbulb,
    Bookmark,
    ChevronLeft,
    ChevronRight as ChevronRightIcon,
    AlertCircle,
    Loader2,
    LayoutGrid,
    Trophy,
    Target,
    Zap,
    BookOpen,
    TrendingUp,
    Hourglass,
    History,
    Home,
    MoreVertical,
    Trash2,
    Edit3,
    Sparkles
} from "lucide-react"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"

interface QuizOption {
    id: string
    label: string
    text: string
}

interface Question {
    id: number
    type: string
    subject: string
    title: string
    content: string
    options: QuizOption[]
    correctAnswer: string
    explanation: string
}

// 将 AI 返回的题目格式转换为页面可用格式
function transformAIQuestions(aiQuestions: any[], subject: string): Question[] {
    return aiQuestions.map((q, index) => {
        // 处理选项
        let options: QuizOption[] = []
        if (q.options && Array.isArray(q.options) && q.options.length > 0) {
            options = q.options.map((opt: string, i: number) => {
                const label = String.fromCharCode(65 + i) // A, B, C, D...
                const text = typeof opt === 'string' ? opt.replace(/^[A-Z]\.\s*/, '') : String(opt)
                return { id: label, label, text }
            })
        } else if (q.type === 'judge' || q.type === '判断题') {
            options = [
                { id: "正确", label: "正确", text: "正确" },
                { id: "错误", label: "错误", text: "错误" }
            ]
        }

        const typeMap: Record<string, string> = {
            'single': '单选题',
            'multiple': '多选题',
            'judge': '判断题',
            'fill': '填空题',
            'short': '简答题',
            'comprehensive': '综合题'
        }

        return {
            id: index + 1,
            type: typeMap[q.type] || q.type || '未知',
            subject: subject,
            title: `第 ${index + 1} 题`,
            content: q.content || '',
            options: options,
            correctAnswer: q.answer || '',
            explanation: q.analysis || '暂无解析'
        }
    })
}

const AnalysisView = ({
    questions,
    answers,
    selfJudge,
    timesSpent,
    onRetry,
    onGoToQuestion,
    onBackToLibrary
}: {
    questions: Question[],
    answers: Record<number, string>,
    selfJudge: Record<number, 'correct' | 'wrong'>,
    timesSpent: Record<number, number>,
    onRetry: () => void,
    onGoToQuestion: (index: number) => void,
    onBackToLibrary: () => void
}) => {
    // 基础计算
    const totalQuestions = questions.length
    const answeredCount = Object.keys(answers).length

    // 判定正确与否的核心逻辑
    const correctIds: number[] = []
    const wrongIds: number[] = []

    questions.forEach(q => {
        const userAns = answers[q.id]
        if (!userAns) return

        const isAutoCorrect = userAns === q.correctAnswer
        const isSelfCorrect = selfJudge[q.id] === 'correct'
        const isSelfWrong = selfJudge[q.id] === 'wrong'

        if (isSelfCorrect || (isAutoCorrect && !isSelfWrong)) {
            correctIds.push(q.id)
        } else if (isSelfWrong || userAns !== q.correctAnswer) {
            wrongIds.push(q.id)
        }
    })

    const accuracy = totalQuestions > 0 ? Math.round((correctIds.length / totalQuestions) * 100) : 0
    const totalSeconds = Object.values(timesSpent).reduce((a, b) => a + b, 0)
    const avgSeconds = answeredCount > 0 ? Math.round(totalSeconds / answeredCount) : 0

    // 勋章等级配置
    const getRankInfo = () => {
        if (accuracy === 100) return { title: "学术之神", color: "text-amber-400 drop-shadow-[0_0_15px_rgba(251,191,36,0.5)]", Icon: Trophy }
        if (accuracy >= 95) return { title: "超凡宗师", color: "text-yellow-500", Icon: Trophy }
        if (accuracy >= 85) return { title: "知识巨匠", color: "text-purple-500", Icon: Zap }
        if (accuracy >= 70) return { title: "博学学者", color: "text-blue-500", Icon: TrendingUp }
        if (accuracy >= 60) return { title: "合格人才", color: "text-green-500", Icon: Target }
        return { title: "见习学徒", color: "text-muted-foreground", Icon: BookOpen }
    }
    const rank = getRankInfo()

    // 题型统计
    const typeStats: Record<string, { total: number, correct: number }> = {}
    questions.forEach(q => {
        if (!typeStats[q.type]) typeStats[q.type] = { total: 0, correct: 0 }
        typeStats[q.type].total++
        if (correctIds.includes(q.id)) typeStats[q.type].correct++
    })

    const formatTime = (s: number) => {
        const m = Math.floor(s / 60)
        const restS = s % 60
        return m > 0 ? `${m}分${restS}秒` : `${restS}秒`
    }

    return (
        <div className="min-h-screen bg-background relative overflow-hidden flex flex-col animate-in fade-in duration-500">
            {/* Mesh Gradient Background */}
            <div className="absolute inset-0 z-0 opacity-20 pointer-events-none">
                <div className="absolute top-0 -left-20 w-72 h-72 md:w-96 md:h-96 bg-primary rounded-full blur-[100px] md:blur-[120px] animate-pulse" />
                <div className="absolute bottom-0 -right-20 w-72 h-72 md:w-96 md:h-96 bg-chart-2 rounded-full blur-[100px] md:blur-[120px] animate-pulse" style={{ animationDelay: '1s' }} />
            </div>

            <main className="flex-1 relative z-10 px-4 md:px-6 py-4 md:py-8 max-w-4xl mx-auto w-full space-y-4 md:space-y-12 pb-40">
                {/* Hero & Score Row - Ultra Compact for Mobile */}
                <div className="bg-card/40 backdrop-blur-xl p-4 md:p-8 rounded-[2rem] border border-white/5 shadow-2xl animate-in slide-in-from-top duration-700">
                    <div className="flex items-center justify-between gap-4">
                        <div className="flex-1 space-y-1 md:space-y-3">
                            <div className="inline-flex items-center gap-2 px-2.5 py-1 md:p-4 rounded-lg md:rounded-3xl bg-secondary/80 backdrop-blur-xl border border-white/10 shadow-lg mb-1">
                                <rank.Icon className="w-4 h-4 md:w-10 md:h-10 text-primary" />
                                <span className="md:hidden text-[10px] font-bold text-primary uppercase tracking-tighter">{rank.title}</span>
                            </div>
                            <h1 className="text-lg md:text-4xl font-black tracking-tight text-foreground leading-tight">
                                {accuracy >= 60 ? "功成名就" : "练习结项"}
                            </h1>
                            <p className="text-[9px] md:text-sm text-muted-foreground font-black uppercase tracking-widest opacity-40">Academic Report</p>
                        </div>

                        <div className="relative w-20 h-20 md:w-48 md:h-48 flex items-center justify-center shrink-0">
                            <svg className="w-full h-full -rotate-90" viewBox="0 0 192 192">
                                <circle cx="96" cy="96" r="84" fill="transparent" stroke="currentColor" strokeWidth="16" className="text-white/5" />
                                <circle
                                    cx="96" cy="96" r="84" fill="transparent" stroke="currentColor" strokeWidth="16"
                                    strokeDasharray={527}
                                    strokeDashoffset={527 - (527 * (accuracy || 1) / 100)} // 即使0%也留一点引子
                                    className={`transition-all duration-1000 ease-out ${accuracy >= 80 ? 'text-chart-2' : accuracy >= 60 ? 'text-primary' : 'text-destructive'}`}
                                    strokeLinecap="round"
                                />
                            </svg>
                            <div className="absolute text-center">
                                <span className="text-xl md:text-5xl font-black block leading-none">{accuracy}%</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Compact Stats Row */}
                <div className="grid grid-cols-4 gap-2">
                    {[
                        { label: "称号", val: rank.title, icon: <Trophy className="w-3 h-3" />, color: rank.color, hideOnMobile: true },
                        { label: "总量", val: `${answeredCount}/${totalQuestions}`, icon: <BookOpen className="w-3 h-3" />, color: "text-blue-500" },
                        { label: "均时", val: `${avgSeconds}s`, icon: <Hourglass className="w-3 h-3" />, color: "text-orange-500" },
                        { label: "合计", val: formatTime(totalSeconds), icon: <Clock className="w-3 h-3" />, color: "text-emerald-500" },
                    ].map((item, i) => (
                        <div key={i} className={`p-2.5 rounded-xl bg-card/40 backdrop-blur-lg border border-white/5 space-y-1 text-center animate-in fade-in duration-500 delay-${i * 100} ${item.hideOnMobile ? 'hidden sm:block' : ''}`}>
                            <div className="flex items-center justify-center gap-1 text-muted-foreground opacity-50">
                                {item.icon}
                                <span className="text-[7px] font-bold uppercase tracking-tighter">{item.label}</span>
                            </div>
                            <div className={`text-[11px] md:text-base font-black truncate ${item.color}`}>{item.val}</div>
                        </div>
                    ))}
                    {/* 手机端补位 */}
                    <div className="sm:hidden p-2.5 rounded-xl bg-card/20 border border-white/5 flex flex-col items-center justify-center text-center">
                        <div className="text-[7px] font-bold text-muted-foreground uppercase opacity-50 mb-1">称号</div>
                        <div className={`text-[10px] font-black truncate ${rank.color}`}>{rank.title}</div>
                    </div>
                </div>

                {/* Ability Dimensions - Tightened */}
                <section className="space-y-3 animate-in fade-in duration-700 delay-300">
                    <div className="flex items-center gap-2">
                        <TrendingUp className="w-4 h-4 text-primary" />
                        <h2 className="text-sm md:text-xl font-bold">能力维度</h2>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-2">
                        {Object.entries(typeStats).map(([type, stats]) => {
                            const rate = Math.round((stats.correct / stats.total) * 100)
                            return (
                                <div key={type} className="px-3 py-2 rounded-lg bg-card/60 border border-white/5 flex items-center gap-3">
                                    <div className="w-14 text-[9px] font-bold text-muted-foreground truncate">{type}</div>
                                    <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
                                        <div
                                            className={`h-full transition-all duration-1000 ${rate >= 80 ? 'bg-chart-2' : rate >= 60 ? 'bg-primary' : 'bg-destructive'}`}
                                            style={{ width: `${rate}%` }}
                                        />
                                    </div>
                                    <div className="w-8 text-[10px] font-black text-right">{rate}%</div>
                                </div>
                            )
                        })}
                    </div>
                </section>

                {/* Review Grid - Minimalist */}
                <section className="space-y-3 animate-in fade-in duration-700 delay-500">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Zap className="w-4 h-4 text-orange-400" />
                            <h2 className="text-sm md:text-xl font-bold">薄弱复盘</h2>
                        </div>
                    </div>
                    <div className="p-3 rounded-xl bg-destructive/5 border border-destructive/10">
                        {wrongIds.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                                {wrongIds.map(id => (
                                    <button
                                        key={id}
                                        onClick={() => onGoToQuestion(questions.findIndex(q => q.id === id))}
                                        className="w-8 h-8 rounded-md bg-destructive/20 text-destructive text-[10px] font-bold hover:bg-destructive/30 transition-colors border border-destructive/20 active:scale-90"
                                    >
                                        {questions.findIndex(q => q.id === id) + 1}
                                    </button>
                                ))}
                            </div>
                        ) : (
                            <div className="text-[10px] text-muted-foreground text-center py-2">毫无破绽，继续保持！✨</div>
                        )}
                    </div>
                </section>
            </main>

            {/* Bottom Action Bar - Always Fixed & Visible */}
            <div className="fixed bottom-0 left-0 right-0 p-4 md:p-8 z-[100] bg-gradient-to-t from-background via-background/90 to-transparent">
                <div className="max-w-4xl mx-auto grid grid-cols-2 gap-3 pointer-events-auto">
                    <Button
                        variant="secondary"
                        size="lg"
                        onClick={onRetry}
                        className="h-12 md:h-16 rounded-xl md:rounded-2xl bg-secondary/80 backdrop-blur-xl border border-white/5 font-black shadow-xl active:scale-95 transition-all text-xs md:text-lg"
                    >
                        <RotateCcw className="w-4 h-4 md:w-6 md:h-6 mr-2" />
                        重新挑战
                    </Button>
                    <Button
                        size="lg"
                        onClick={onBackToLibrary}
                        className="h-12 md:h-16 rounded-xl md:rounded-2xl bg-primary shadow-2xl shadow-primary/40 font-black active:scale-95 transition-all text-white text-xs md:text-lg"
                    >
                        <Home className="w-4 h-4 md:w-6 md:h-6 mr-2" />
                        返回题库
                    </Button>
                </div>
                {/* 底部安全区填充 */}
                <div className="h-[env(safe-area-inset-bottom)]" />
            </div>
        </div>
    )
}

function QuizContent() {

    // State for View Mode
    const [view, setView] = useState<'hub' | 'quiz' | 'result'>('hub')
    const {
        questionBanks,
        userProgress,
        bankFolders,
        subjects: customSubjects,
        updateBankProgress,
        deleteQuestionFromBank,
        updateQuestionInBank
    } = useMaterials()

    // Params
    const searchParams = useSearchParams()
    const bankId = searchParams.get("bankId")
    const materialIdParam = searchParams.get("materialId") || searchParams.get("id")
    const subjectName = searchParams.get("subject") || "未分类"
    const fromParam = searchParams.get("from")

    const returnPath = fromParam === 'admin' ? '/admin' : fromParam === 'home' ? '/' : '/library'
    const router = useRouter()

    // Track internal navigation state to handle 'Back' button behavior
    const [internalNavigation, setInternalNavigation] = useState(false)

    const handleBack = () => {
        if (view === 'quiz' || view === 'result') {
            // A. If entered from Hub (marked by internal state), return to Hub
            if (internalNavigation) {
                setView('hub')
                setCurrentBank(null)
                setInternalNavigation(false) // Reset state

                // Clean up URL visually without reload
                const url = new URL(window.location.href)
                url.searchParams.delete('bankId')
                url.searchParams.delete('internal') // Cleanup legacy if exists
                window.history.pushState({}, '', url.toString())
                return
            }

            // B. If direct access with 'from' param, exit pages
            if (fromParam) {
                router.push(returnPath)
                return
            }

            // C. Fallback default
            setView('hub')
            setCurrentBank(null)
            const url = new URL(window.location.href)
            url.searchParams.delete('bankId')
            window.history.pushState({}, '', url.toString())
        } else {
            router.push(returnPath)
        }
    }

    // ... (keep state definitions)
    // Quiz States
    const [currentBank, setCurrentBank] = useState<any>(null)
    const [questions, setQuestions] = useState<Question[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    // ... (keep Edit/Delete/Collection/Hub states)
    // Edit/Delete Modal States (Restored)
    const [isEditModalOpen, setIsEditModalOpen] = useState(false)
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
    const [editContent, setEditContent] = useState("")
    const [editAnalysis, setEditAnalysis] = useState("")
    const [editAnswer, setEditAnswer] = useState("")
    const [editOptions, setEditOptions] = useState<string[]>([])

    // Content for Collection/Hub
    const [isCollectionSetupOpen, setIsCollectionSetupOpen] = useState(false)
    const [collectionConfig, setCollectionConfig] = useState({ subject: 'all', type: 'all' })

    const [currentIndex, setCurrentIndex] = useState(0)
    const [isFinished, setIsFinished] = useState(false)

    // ... (keep other quiz states like selectedAnswer, etc.)
    const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null)
    const [selectedMultiple, setSelectedMultiple] = useState<string[]>([])
    const [textAnswer, setTextAnswer] = useState('')
    const [isSubmitted, setIsSubmitted] = useState(false)
    const [timeLeft, setTimeLeft] = useState(30 * 60)
    const [answers, setAnswers] = useState<Record<number, string>>({})
    const [isBookmarked, setIsBookmarked] = useState(false)
    const [showExplanation, setShowExplanation] = useState(false)
    const [showQuestionNav, setShowQuestionNav] = useState(false)
    const [fillAnswers, setFillAnswers] = useState<string[]>([])
    const [selfJudge, setSelfJudge] = useState<Record<number, 'correct' | 'wrong'>>({})
    const [showGlobalNav, setShowGlobalNav] = useState(false)
    const [questionStartTime, setQuestionStartTime] = useState(Date.now())
    const [timesSpent, setTimesSpent] = useState<Record<number, number>>({})

    // Init: Check URL params to decide View
    useEffect(() => {
        const targetBank = bankId
            ? questionBanks.find(b => b.id === bankId)
            : materialIdParam
                ? questionBanks.find(b => b.materialId === materialIdParam)
                : null

        if (targetBank) {
            // Found a valid bank, enter quiz mode
            loadBankQuestions(targetBank.id)
            setCurrentBank(targetBank)
            setView('quiz')
        } else {
            // No direct target, stay in hub
            setView('hub')
        }
    }, [bankId, materialIdParam, questionBanks])

    // Helper: Load Questions for a Bank
    const loadBankQuestions = (bId: string) => {
        setLoading(true)
        // Try to find questions in localStorage 
        // Logic: The admin page saves questions to `questions_${bankId}` or `questions_${materialId}`?
        // Let's assume standardized key `questions_bank_${bId}` or fallback to search.

        let loaded: any[] = []
        // 1. Try modern key
        const key1 = `bank_questions_${bId}`
        const stored1 = localStorage.getItem(key1)

        if (stored1) {
            loaded = JSON.parse(stored1)
        } else {
            // 2. Fallback: Search all keys (inefficient but compatible)
            // Ideally we should enforce a key structure in AdminPage
            // For now, let's rely on finding it in the `questionBanks` metadata or `materials`
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i)
                if (key && (key.includes(bId) || key.startsWith('questions_'))) {
                    try {
                        const data = JSON.parse(localStorage.getItem(key) || '[]')
                        // Check if this data looks like it belongs to the bank (maybe match count?)
                        // Simple heuristic: if we clicked a bank, we expect data.
                        // For robustness, let's assume if we found exact ID match earlier it's good.
                        // Use a more specific search if needed.
                        if (key === `questions_${bId}` || key === `bank_questions_${bId}`) {
                            loaded = data
                            break
                        }
                    } catch (e) { }
                }
            }
        }

        // If still empty, maybe it's mock data or not found
        if (loaded.length === 0) {
            // Try to find by legacy material ID if possible, or just fail gracefully
            // Assuming we have real data link now.
            // If bank has materialId, try that
            const b = questionBanks.find(x => x.id === bId)
            if (b?.materialId) {
                const mKey = `questions_${b.materialId}`
                const mData = localStorage.getItem(mKey)
                if (mData) loaded = JSON.parse(mData)
            }
        }

        if (loaded.length > 0) {
            const transformed = transformAIQuestions(loaded, currentBank?.subject || "刷题")
            setQuestions(transformed)

            // Restore Progress
            const progress = userProgress[bId]
            if (progress && progress.lastIndex < transformed.length) {
                setCurrentIndex(progress.lastIndex)
            } else {
                setCurrentIndex(0)
            }
        } else {
            setError("未找到该题库的题目数据")
        }
        setLoading(false)
    }

    useEffect(() => {
        const timer = setInterval(() => {
            setTimeLeft((prev) => (prev <= 0 ? 0 : prev - 1))
        }, 1000)
        return () => clearInterval(timer)
    }, [])

    const currentQuestion = questions[currentIndex]
    const totalQuestions = questions.length
    const progress = totalQuestions > 0 ? ((currentIndex + 1) / totalQuestions) * 100 : 0

    // 题型判断
    const questionType = currentQuestion?.type || ''
    const isMultipleChoice = questionType === '多选题' || questionType === 'multiple'
    const isSingleChoice = questionType === '单选题' || questionType === 'single'
    const isJudge = questionType === '判断题' || questionType === 'judge'
    const isFillBlank = questionType === '填空题' || questionType === 'fill'
    const isShortAnswer = questionType === '简答题' || questionType === 'short'
    const isComprehensive = questionType === '综合题' || questionType === 'comprehensive'
    const isTextInput = isFillBlank || isShortAnswer || isComprehensive

    // 填空题空格处理
    useEffect(() => {
        if (currentQuestion && isFillBlank) {
            const blanks = currentQuestion.content.match(/___/g) || []
            const existingAnswer = answers[currentQuestion.id] || ""

            if (existingAnswer && existingAnswer.includes('|')) {
                setFillAnswers(existingAnswer.split('|'))
            } else if (blanks.length > 0) {
                const initial = new Array(blanks.length).fill("")
                // 如果之前存过单答案，填入第一个空
                if (existingAnswer && blanks.length === 1) initial[0] = existingAnswer
                setFillAnswers(initial)
            } else {
                setFillAnswers([""])
            }
        }
    }, [currentIndex, isFillBlank, currentQuestion, answers])


    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60)
        const secs = seconds % 60
        return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
    }

    // 处理选项点击
    const handleSelectAnswer = (optionId: string) => {
        if (isSubmitted) return
        if (isMultipleChoice) {
            setSelectedMultiple(prev =>
                prev.includes(optionId)
                    ? prev.filter(id => id !== optionId)
                    : [...prev, optionId].sort()
            )
        } else {
            setSelectedAnswer(optionId)
            // 延迟一点提交，让用户看到选中效果
            setTimeout(() => {
                if (currentQuestion) {
                    setIsSubmitted(true)
                    setAnswers(prev => ({ ...prev, [currentQuestion.id]: optionId }))
                    setShowExplanation(true)
                }
            }, 200)
        }
    }

    const handleDeleteQuestion = () => {
        setIsDeleteModalOpen(true)
    }

    const confirmDeleteQuestion = () => {
        if (!bankId) return
        deleteQuestionFromBank(bankId, currentIndex)
        setIsDeleteModalOpen(false)
        window.location.reload()
    }

    const openEditModal = () => {
        setEditContent(currentQuestion.content)
        setEditAnalysis(currentQuestion.explanation)
        setEditAnswer(currentQuestion.correctAnswer)
        setEditOptions(currentQuestion.options.map(o => o.text))
        setIsEditModalOpen(true)
    }

    const handleSaveEdit = () => {
        if (!bankId) return
        const updated = {
            ...currentQuestion,
            content: editContent,
            analysis: editAnalysis,
            answer: editAnswer,
            options: editOptions.length > 0 ? editOptions : []
        }
        updateQuestionInBank(bankId, currentIndex, updated)
        setIsEditModalOpen(false)
        window.location.reload()
    }

    // 多选题提交
    const handleSubmitMultiple = () => {
        if (selectedMultiple.length > 0 && currentQuestion) {
            const answer = selectedMultiple.join(',')
            setSelectedAnswer(answer)
            setIsSubmitted(true)
            setAnswers(prev => ({ ...prev, [currentQuestion.id]: answer }))
            setShowExplanation(true)
        }
    }

    const handleNext = () => {
        if (currentIndex < totalQuestions - 1) {
            goToQuestion(currentIndex + 1)
        } else {
            handleFinish()
        }
    }

    const handleFinish = () => {
        // 记录离开最后一题时的用时
        if (questions[currentIndex]) {
            const now = Date.now()
            const diff = Math.floor((now - questionStartTime) / 1000)
            const qId = questions[currentIndex].id
            setTimesSpent(prev => ({
                ...prev,
                [qId]: (prev[qId] || 0) + diff
            }))
        }
        setIsFinished(true)
    }

    const handlePrev = () => {
        if (currentIndex > 0) {
            goToQuestion(currentIndex - 1)
        }
    }

    const handleRetry = () => {
        setSelectedAnswer(null)
        setSelectedMultiple([])
        setTextAnswer('')
        setIsSubmitted(false)
        setShowExplanation(false)
        if (currentQuestion) {
            const newAnswers = { ...answers }
            delete newAnswers[currentQuestion.id]
            setAnswers(newAnswers)
        }
    }

    const goToQuestion = (index: number) => {
        // 记录离开当前题目时的用时
        if (questions[currentIndex]) {
            const now = Date.now()
            const diff = Math.floor((now - questionStartTime) / 1000)
            const qId = questions[currentIndex].id
            setTimesSpent(prev => ({
                ...prev,
                [qId]: (prev[qId] || 0) + diff
            }))
        }

        setCurrentIndex(index)
        setQuestionStartTime(Date.now()) // 重置下一题开始时间
        setSelectedAnswer(answers[questions[index]?.id] || null)
        setSelectedMultiple([])
        setTextAnswer('')
        setIsSubmitted(!!answers[questions[index]?.id])
        setShowExplanation(false)
        setShowQuestionNav(false)
    }

    // 文本题（填空/简答/综合）提交
    const handleSubmitText = () => {
        if (currentQuestion) {
            let finalAnswer = textAnswer.trim()

            // 如果是填空题且有多个空，合并答案
            if (isFillBlank && fillAnswers.length > 0) {
                if (fillAnswers.some(a => a.trim())) {
                    finalAnswer = fillAnswers.map(a => a.trim() || "_").join('|')
                } else if (!finalAnswer) {
                    return // 全部空白不提交
                }
            } else if (!finalAnswer) {
                return // 空白不提交
            }

            setSelectedAnswer(finalAnswer)
            setIsSubmitted(true)
            setAnswers(prev => ({ ...prev, [currentQuestion.id]: finalAnswer }))
            setShowExplanation(true)
        }
    }

    // 判断答案是否正确（支持多种格式）
    const checkAnswer = () => {
        if (!currentQuestion || !selectedAnswer) return false
        const userAns = selectedAnswer.toLowerCase().trim()
        const correctAns = currentQuestion.correctAnswer.toLowerCase().trim()

        // 对于文本题，支持多空匹配或宽泛匹配
        if (isTextInput) {
            if (isFillBlank && correctAns.includes('|')) {
                // 多空对比：要求用户输入包含所有正确关键词（不分顺序或严格顺序？）
                // 这里采用简单策略：如果用户输入的每一部分都包含在正确答案的对应部分中
                const userParts = userAns.split('|')
                const correctParts = correctAns.split('|')
                return correctParts.every((part, i) => {
                    const upart = userParts[i] || ""
                    return upart.includes(part) || part.includes(upart)
                })
            }
            return userAns.includes(correctAns) || correctAns.includes(userAns)
        }

        return userAns === correctAns
    }

    const isCorrect = checkAnswer()


    // --- Hub Logic ---
    const handleStartBank = (bId: string) => {
        setInternalNavigation(true) // Mark as internal nav

        const url = new URL(window.location.href)
        url.searchParams.set('bankId', bId)
        window.history.pushState({}, '', url.toString())

        loadBankQuestions(bId)
        const bank = questionBanks.find(b => b.id === bId)
        setCurrentBank(bank)
        setView('quiz')
    }

    const handleStartCollection = () => {
        setIsCollectionSetupOpen(false)
        setLoading(true)

        // Mock loading collection (Mixed Mode)
        setTimeout(() => {
            let pool: any[] = []
            questionBanks.forEach(b => {
                if (collectionConfig.subject !== 'all' && b.subject !== collectionConfig.subject) return;
                const key = `bank_questions_${b.id}`
                const stored = localStorage.getItem(key)
                if (stored) {
                    pool.push(...JSON.parse(stored))
                } else if (b.materialId) {
                    const storedOld = localStorage.getItem(`questions_${b.materialId}`)
                    if (storedOld) pool.push(...JSON.parse(storedOld))
                }
            })

            if (collectionConfig.type !== 'all') {
                pool = pool.filter(q => q.type === collectionConfig.type)
            }

            if (pool.length > 0) {
                // Shuffle
                pool.sort(() => Math.random() - 0.5)
                const transformed = transformAIQuestions(pool.slice(0, 50), "专项练习")
                setQuestions(transformed)
                setCurrentBank({ name: "专项智能练习" })
                setView('quiz')
            } else {
                alert("未找到符合条件的题目")
                setLoading(false) // Reset loading if failed
                return
            }
            setLoading(false)
        }, 500)
    }

    // Render Hub
    if (view === 'hub') {
        const mySubjects = Array.from(new Set(questionBanks.map(b => b.subject)))

        return (
            <div className="min-h-screen bg-background flex flex-col pb-20">
                <header className="bg-card border-b border-border px-4 py-3 flex items-center justify-between sticky top-0 z-50">
                    <Button variant="ghost" size="icon" className="h-9 w-9" onClick={handleBack}>
                        <ArrowLeft className="w-5 h-5" />
                    </Button>
                    <h1 className="font-bold text-lg">刷题中心</h1>
                    <div className="w-9" />
                </header>

                <main className="flex-1 p-4 space-y-6">
                    {/* Welcome / Stats Banner */}
                    <div className="bg-gradient-to-br from-primary/10 to-primary/5 rounded-2xl p-5 border border-primary/10">
                        <h2 className="text-lg font-bold mb-1">开始今天的练习</h2>
                        <p className="text-sm text-muted-foreground mb-4">"温故而知新，可以为师矣"</p>
                        <div className="flex gap-2">
                            <Button
                                onClick={() => setIsCollectionSetupOpen(true)}
                                className="flex-1 bg-primary text-primary-foreground shadow-lg shadow-primary/20 hover:scale-105 transition-transform"
                            >
                                <Sparkles className="w-4 h-4 mr-2" />
                                专项智能练习
                            </Button>
                        </div>
                    </div>

                    {/* Question Banks List */}
                    <div>
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="font-bold text-foreground">所有题库</h3>
                            <span className="text-xs text-muted-foreground">{questionBanks.length} 个题库</span>
                        </div>

                        {questionBanks.length === 0 ? (
                            <div className="text-center py-10 text-muted-foreground text-sm border-2 border-dashed rounded-xl">
                                暂无题库，请去资料库生成
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-3">
                                {questionBanks.map((bank, index) => {
                                    const progress = userProgress[bank.id]
                                    const percent = progress && bank.questionCount > 0
                                        ? Math.round((progress.totalAnswered / bank.questionCount) * 100)
                                        : 0

                                    return (
                                        <button
                                            key={`${bank.id}-${index}`}
                                            onClick={() => handleStartBank(bank.id)}
                                            className="flex flex-col text-left bg-card border border-border rounded-xl p-4 active:scale-[0.98] transition-all hover:border-primary/50 relative overflow-hidden"
                                        >
                                            <div className="flex justify-between items-start mb-2 relative z-10 w-full">
                                                <div>
                                                    <Badge variant="outline" className="mb-1 text-[10px] h-5">{bank.subject}</Badge>
                                                    <h4 className="font-bold text-base line-clamp-1">{bank.name}</h4>
                                                </div>
                                                {progress?.lastPlayedAt && (
                                                    <span className="text-[10px] text-muted-foreground flex items-center bg-secondary px-1.5 py-0.5 rounded">
                                                        <History className="w-3 h-3 mr-1" />
                                                        继续
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-3 text-xs text-muted-foreground relative z-10">
                                                <Badge variant="secondary" className="font-normal text-[10px] h-5">
                                                    {bank.questionCount} 题
                                                </Badge>
                                                {progress ? (
                                                    <span>已做 {progress.totalAnswered} / 错 {progress.wrongQuestions?.length || 0}</span>
                                                ) : <span>未开始</span>}
                                            </div>
                                            <div
                                                className="absolute bottom-0 left-0 h-1 bg-primary/20"
                                                style={{ width: `${percent}%` }}
                                            />
                                        </button>
                                    )
                                })}
                            </div>
                        )}
                    </div>
                </main>

                <Dialog open={isCollectionSetupOpen} onOpenChange={setIsCollectionSetupOpen}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>创建专项练习</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4 py-2">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">选择科目</label>
                                <Select
                                    value={collectionConfig.subject}
                                    onValueChange={(v) => setCollectionConfig(prev => ({ ...prev, subject: v }))}
                                >
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">全部科目</SelectItem>
                                        {mySubjects.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">选择题型</label>
                                <Select
                                    value={collectionConfig.type}
                                    onValueChange={(v) => setCollectionConfig(prev => ({ ...prev, type: v }))}
                                >
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">全部题型</SelectItem>
                                        <SelectItem value="single">单选题</SelectItem>
                                        <SelectItem value="judge">判断题</SelectItem>
                                        <SelectItem value="fill">填空题</SelectItem>
                                        <SelectItem value="short">简答题</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <DialogFooter>
                            <Button onClick={handleStartCollection} className="w-full">开始练习</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>
        )
    }

    if (loading) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <div className="text-center">
                    <Loader2 className="w-8 h-8 text-primary animate-spin mx-auto mb-4" />
                    <p className="text-muted-foreground">加载题目中...</p>
                </div>
            </div>
        )
    }

    if (error || !currentQuestion) {
        return (
            <div className="min-h-screen bg-background flex flex-col">
                <header className="bg-card border-b border-border px-4 py-3 flex items-center">
                    <Button variant="ghost" size="icon" className="h-9 w-9" onClick={handleBack}>
                        <ArrowLeft className="w-5 h-5" />
                    </Button>
                    <h1 className="text-lg font-semibold ml-2">刷题</h1>
                </header>
                <div className="flex-1 flex items-center justify-center p-4">
                    <div className="text-center max-w-md">
                        <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                        <h2 className="text-lg font-semibold mb-2">暂无题目</h2>
                        <p className="text-muted-foreground mb-6">{error || "请先在资料库中上传资料并生成题库。"}</p>
                        <Link href={returnPath}>
                            <Button>{fromParam === 'admin' ? "前往题库管理" : "前往资料库"}</Button>
                        </Link>
                    </div>
                </div>
            </div>
        )
    }

    if (isFinished) {
        return (
            <AnalysisView
                questions={questions}
                answers={answers}
                selfJudge={selfJudge}
                timesSpent={timesSpent}
                onRetry={() => {
                    setAnswers({})
                    setSelfJudge({})
                    setTimesSpent({})
                    setIsFinished(false)
                    setCurrentIndex(0)
                    setTimeLeft(30 * 60)
                    setQuestionStartTime(Date.now())
                }}
                onGoToQuestion={(idx) => {
                    setIsFinished(false)
                    goToQuestion(idx)
                }}
                onBackToLibrary={handleBack}
            />
        )
    }

    return (
        <div className="min-h-screen bg-background flex flex-col">
            <header className="bg-card border-b border-border px-4 py-3 flex items-center justify-between sticky top-0 z-50">
                <Button variant="ghost" size="icon" className="h-9 w-9" onClick={handleBack}>
                    <ArrowLeft className="w-5 h-5" />
                </Button>
                <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">{currentQuestion.subject}</Badge>
                    <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-sm font-medium ${timeLeft < 60 ? "bg-destructive/10 text-destructive" : "bg-accent text-primary"
                        }`}>
                        <Clock className={`w-3.5 h-3.5 ${timeLeft < 60 ? "animate-pulse" : ""}`} />
                        {formatTime(timeLeft)}
                    </div>
                </div>
                <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => setIsBookmarked(!isBookmarked)}>
                        <Bookmark className={`w-5 h-5 ${isBookmarked ? "fill-chart-3 text-chart-3" : ""}`} />
                    </Button>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-9 w-9">
                                <MoreVertical className="w-5 h-5" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuItem onSelect={(e) => { e.preventDefault(); openEditModal() }}>
                                <Edit3 className="w-4 h-4 mr-2" />
                                编辑题目
                            </DropdownMenuItem>
                            <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={(e) => { e.preventDefault(); handleDeleteQuestion() }}>
                                <Trash2 className="w-4 h-4 mr-2" />
                                删除题目
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </header>

            <div className="bg-card px-4 py-2 border-b border-border">
                <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
                    <span>答题进度</span>
                    <button onClick={() => setShowQuestionNav(!showQuestionNav)} className="text-primary font-medium">
                        {currentIndex + 1} / {totalQuestions}
                    </button>
                </div>
                <Progress value={progress} className="h-1.5" />
            </div>

            {showQuestionNav && (
                <div className="absolute inset-x-0 top-[100px] bottom-0 bg-background/95 backdrop-blur-sm z-40 px-6 py-8 animate-in fade-in slide-in-from-top-4 duration-200">
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-2">
                            <div className="w-1 h-5 bg-primary rounded-full" />
                            <h3 className="font-bold text-foreground">题目导航</h3>
                        </div>
                        <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full bg-secondary" onClick={() => setShowQuestionNav(false)}>
                            <X className="w-5 h-5" />
                        </Button>
                    </div>
                    <div className="grid grid-cols-8 gap-1.5">
                        {questions.map((q: Question, index: number) => (
                            <button
                                key={q.id}
                                onClick={() => {
                                    goToQuestion(index)
                                    setShowQuestionNav(false)
                                }}
                                className={`h-9 flex items-center justify-center rounded-lg text-[10px] font-bold transition-all active:scale-90 border ${index === currentIndex
                                    ? "bg-primary text-primary-foreground border-primary shadow-md shadow-primary/20"
                                    : answers[q.id]
                                        ? answers[q.id] === q.correctAnswer
                                            ? "bg-chart-2/10 text-chart-2 border-chart-2/30"
                                            : "bg-destructive/10 text-destructive border-destructive/30"
                                        : "bg-card border-border text-muted-foreground"
                                    }`}
                            >
                                {index + 1}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            <main className="flex-1 px-4 py-5 pb-32 overflow-y-auto">
                <div className="flex items-center gap-2 mb-4">
                    <Badge className="bg-primary/10 text-primary border-0">{currentQuestion.type}</Badge>
                    <span className="text-xs text-muted-foreground">{currentQuestion.title}</span>
                </div>

                <div className="mb-6">
                    {isFillBlank && currentQuestion.content.includes('___') ? (
                        <div className="text-base font-medium text-foreground leading-relaxed flex flex-wrap items-center gap-y-2">
                            {currentQuestion.content.split('___').map((part, i, arr) => (
                                <React.Fragment key={i}>
                                    <span>{part}</span>
                                    {i < arr.length - 1 && (
                                        <input
                                            type="text"
                                            value={fillAnswers[i] || ""}
                                            onChange={(e) => {
                                                const newAns = [...fillAnswers]
                                                newAns[i] = e.target.value
                                                setFillAnswers(newAns)
                                            }}
                                            disabled={isSubmitted}
                                            className={`mx-1 px-2 py-0.5 border-b-2 bg-transparent focus:outline-none transition-colors min-w-[80px] max-w-[150px] text-center ${isSubmitted
                                                ? (isCorrect ? "border-chart-2 text-chart-2" : "border-destructive text-destructive")
                                                : "border-primary/50 focus:border-primary"
                                                }`}
                                            placeholder={`(${i + 1})`}
                                        />
                                    )}
                                </React.Fragment>
                            ))}
                        </div>
                    ) : (
                        <p className="text-base font-medium text-foreground leading-relaxed">{currentQuestion.content}</p>
                    )}
                </div>

                {/* 选择题（单选/多选）显示选项 */}
                {(isSingleChoice || isMultipleChoice) && currentQuestion.options.length > 0 && (
                    <div className="space-y-3 mb-6">
                        {currentQuestion.options.map((option: QuizOption) => {
                            const isSelected = isMultipleChoice
                                ? selectedMultiple.includes(option.id)
                                : selectedAnswer === option.id

                            const correctAnswers = currentQuestion.correctAnswer.split(',').map((s: string) => s.trim())
                            const isCorrectOption = correctAnswers.includes(option.id)

                            let optionStyle = "bg-card border-border active:scale-[0.98]"
                            if (isSubmitted) {
                                if (isCorrectOption) optionStyle = "bg-chart-2/10 border-chart-2"
                                else if (isSelected && !isCorrectOption) optionStyle = "bg-destructive/10 border-destructive"
                                else optionStyle = "bg-card border-border opacity-50"
                            } else if (isSelected) {
                                optionStyle = "bg-primary border-primary"
                            }

                            return (
                                <button
                                    key={option.id}
                                    onClick={() => handleSelectAnswer(option.id)}
                                    disabled={isSubmitted}
                                    className={`w-full p-4 rounded-xl border-2 text-left transition-all ${optionStyle}`}
                                >
                                    <div className="flex items-start gap-3">
                                        <span className={`w-8 h-8 rounded-lg flex items-center justify-center font-semibold text-sm shrink-0 ${isSubmitted
                                            ? isCorrectOption ? "bg-chart-2 text-white" : isSelected ? "bg-destructive text-white" : "bg-secondary text-muted-foreground"
                                            : isSelected ? "bg-primary-foreground text-primary" : "bg-secondary text-muted-foreground"
                                            }`}>
                                            {option.label}
                                        </span>
                                        <span className={`pt-1 text-sm ${isSubmitted
                                            ? isCorrectOption ? "text-chart-2 font-medium" : isSelected ? "text-destructive" : "text-muted-foreground"
                                            : isSelected ? "text-primary-foreground font-medium" : "text-foreground"
                                            }`}>
                                            {option.text}
                                        </span>
                                    </div>
                                </button>
                            )
                        })}
                    </div>
                )}

                {/* 判断题：显示 对/错 按钮 */}
                {isJudge && (
                    <div className="grid grid-cols-2 gap-4 mb-6">
                        {['true', 'false'].map((val) => {
                            const choiceLabel = val === 'true' ? '对' : '错'
                            const isSelected = selectedAnswer === val
                            // 兼容中文 '对'/'错' 和英文 'true'/'false'
                            let isCorrectChoice = currentQuestion.correctAnswer === val
                            if (currentQuestion.correctAnswer === '对' && val === 'true') isCorrectChoice = true
                            if (currentQuestion.correctAnswer === '错' && val === 'false') isCorrectChoice = true

                            let btnStyle = "bg-card border-border"
                            if (isSubmitted) {
                                if (isCorrectChoice) btnStyle = "bg-chart-2/10 border-chart-2"
                                else if (isSelected && !isCorrectChoice) btnStyle = "bg-destructive/10 border-destructive"
                            } else if (isSelected) {
                                btnStyle = "bg-primary border-primary"
                            }

                            return (
                                <button
                                    key={val}
                                    onClick={() => handleSelectAnswer(val)}
                                    disabled={isSubmitted}
                                    className={`p-6 rounded-xl border-2 text-center transition-all ${btnStyle}`}
                                >
                                    <span className={`text-2xl font-bold ${isSubmitted
                                        ? isCorrectChoice ? "text-chart-2" : isSelected ? "text-destructive" : "text-muted-foreground"
                                        : isSelected ? "text-primary-foreground" : "text-foreground"
                                        }`}>
                                        {val === 'true' ? '✓ 正确' : '✗ 错误'}
                                    </span>
                                </button>
                            )
                        })}
                    </div>
                )}

                {/* 填空题：底部的备用输入框（仅当题目中没有下划线时显示） */}
                {isFillBlank && !currentQuestion.content.includes('___') && (
                    <div className="mb-6">
                        <div className="p-4 bg-secondary/30 rounded-xl border border-border">
                            <label className="text-sm text-muted-foreground mb-2 block">请填写答案：</label>
                            <input
                                type="text"
                                value={isSubmitted ? (selectedAnswer || '') : textAnswer}
                                onChange={(e) => setTextAnswer(e.target.value)}
                                disabled={isSubmitted}
                                placeholder="在此输入你的答案..."
                                className="w-full p-3 rounded-lg bg-background border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                            />
                        </div>
                        {isSubmitted && (
                            <div className="mt-3 p-4 rounded-xl bg-secondary/50 border border-border">
                                <div className="text-sm font-medium text-primary mb-2">正确答案：</div>
                                <p className="text-sm text-foreground">{currentQuestion.correctAnswer.replace(/\|/g, ' / ')}</p>

                                {/* 自评按钮 */}
                                {!selfJudge[currentQuestion.id] && (
                                    <div className="flex gap-3 mt-4 pt-4 border-t border-border">
                                        <span className="text-sm text-muted-foreground flex items-center">请自评：</span>
                                        <Button
                                            size="sm"
                                            onClick={() => setSelfJudge(prev => ({ ...prev, [currentQuestion.id]: 'correct' }))}
                                            className="flex-1 bg-chart-2 hover:bg-chart-2/90"
                                        >
                                            <CheckCircle2 className="w-4 h-4 mr-1" /> 我答对了
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="destructive"
                                            onClick={() => setSelfJudge(prev => ({ ...prev, [currentQuestion.id]: 'wrong' }))}
                                            className="flex-1"
                                        >
                                            <X className="w-4 h-4 mr-1" /> 我答错了
                                        </Button>
                                    </div>
                                )}
                                {selfJudge[currentQuestion.id] && (
                                    <div className={`mt-4 pt-4 border-t border-border text-sm font-medium ${selfJudge[currentQuestion.id] === 'correct' ? 'text-chart-2' : 'text-destructive'}`}>
                                        {selfJudge[currentQuestion.id] === 'correct' ? '✓ 已标记为正确' : '✗ 已标记为错误'}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {/* 简答题/综合题：显示文本域 */}
                {(isShortAnswer || isComprehensive) && (
                    <div className="mb-6">
                        <div className="p-4 bg-secondary/30 rounded-xl border border-border">
                            <label className="text-sm text-muted-foreground mb-2 block">
                                {isShortAnswer ? '请简要作答：' : '请详细分析：'}
                            </label>
                            <textarea
                                value={isSubmitted ? (selectedAnswer || '') : textAnswer}
                                onChange={(e) => setTextAnswer(e.target.value)}
                                disabled={isSubmitted}
                                placeholder={isShortAnswer ? "简要回答本题..." : "请写出你的详细分析..."}
                                rows={isShortAnswer ? 4 : 8}
                                className="w-full p-3 rounded-lg bg-background border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                            />
                        </div>
                        {isSubmitted && (
                            <div className="mt-3 p-4 rounded-xl bg-secondary/50 border border-border">
                                <div className="text-sm font-medium text-primary mb-2">参考答案：</div>
                                <p className="text-sm text-foreground whitespace-pre-wrap">{currentQuestion.correctAnswer}</p>

                                {/* 自评按钮 */}
                                {!selfJudge[currentQuestion.id] && (
                                    <div className="flex gap-3 mt-4 pt-4 border-t border-border">
                                        <span className="text-sm text-muted-foreground flex items-center">请自评：</span>
                                        <Button
                                            size="sm"
                                            onClick={() => setSelfJudge(prev => ({ ...prev, [currentQuestion.id]: 'correct' }))}
                                            className="flex-1 bg-chart-2 hover:bg-chart-2/90"
                                        >
                                            <CheckCircle2 className="w-4 h-4 mr-1" /> 我答对了
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="destructive"
                                            onClick={() => setSelfJudge(prev => ({ ...prev, [currentQuestion.id]: 'wrong' }))}
                                            className="flex-1"
                                        >
                                            <X className="w-4 h-4 mr-1" /> 我答错了
                                        </Button>
                                    </div>
                                )}
                                {selfJudge[currentQuestion.id] && (
                                    <div className={`mt-4 pt-4 border-t border-border text-sm font-medium ${selfJudge[currentQuestion.id] === 'correct' ? 'text-chart-2' : 'text-destructive'}`}>
                                        {selfJudge[currentQuestion.id] === 'correct' ? '✓ 已标记为正确' : '✗ 已标记为错误'}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}



                {isSubmitted && showExplanation && (
                    <div className={`p-4 rounded-xl mb-6 ${isCorrect ? "bg-chart-2/10 border border-chart-2/30" : "bg-destructive/10 border border-destructive/30"}`}>
                        <div className="flex items-center gap-2 mb-2">
                            {isCorrect ? (
                                <>
                                    <CheckCircle2 className="w-5 h-5 text-chart-2" />
                                    <span className="font-semibold text-chart-2">回答正确!</span>
                                </>
                            ) : (
                                <>
                                    <X className="w-5 h-5 text-destructive" />
                                    <span className="font-semibold text-destructive">答案是 {currentQuestion.correctAnswer}</span>
                                </>
                            )}
                        </div>
                        <div className="flex items-start gap-2">
                            <Lightbulb className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
                            <p className="text-sm text-muted-foreground leading-relaxed">{currentQuestion.explanation}</p>
                        </div>
                    </div>
                )}
            </main>

            <div className="fixed bottom-0 left-0 right-0 bg-card border-t border-border p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
                <div className="flex items-center gap-3">
                    <Button variant="outline" size="icon" onClick={handlePrev} disabled={currentIndex === 0} className="h-12 w-12 rounded-xl shrink-0 bg-transparent">
                        <ChevronLeft className="w-5 h-5" />
                    </Button>

                    {isSubmitted ? (
                        <>
                            <Button variant="outline" onClick={handleRetry} className="h-12 rounded-xl bg-transparent">
                                <RotateCcw className="w-4 h-4 mr-1.5" />重做
                            </Button>
                            <Button onClick={handleNext} className="flex-1 h-12 rounded-xl bg-primary hover:bg-primary/90 text-base">
                                {currentIndex === totalQuestions - 1 ? "完成" : "下一题"}
                                <ChevronRightIcon className="w-5 h-5 ml-1" />
                            </Button>
                        </>
                    ) : isMultipleChoice ? (
                        // 多选题：显示提交按钮
                        <Button
                            onClick={handleSubmitMultiple}
                            disabled={selectedMultiple.length === 0}
                            className="flex-1 h-12 rounded-xl bg-primary hover:bg-primary/90 text-base"
                        >
                            <CheckCircle2 className="w-4 h-4 mr-2" />
                            提交 ({selectedMultiple.length}个已选)
                        </Button>
                    ) : isTextInput ? (
                        // 填空题/简答题/综合题：显示提交按钮
                        <Button
                            onClick={handleSubmitText}
                            disabled={isFillBlank && currentQuestion.content.includes('___')
                                ? fillAnswers.every(a => !a.trim())
                                : !textAnswer.trim()
                            }
                            className="flex-1 h-12 rounded-xl bg-primary hover:bg-primary/90 text-base"
                        >
                            <CheckCircle2 className="w-4 h-4 mr-2" />
                            提交答案
                        </Button>
                    ) : (
                        // 单选题/判断题：提示选择即可
                        <div className="flex-1 h-12 rounded-xl bg-secondary/50 flex items-center justify-center text-muted-foreground text-sm">
                            点击选项即可作答
                        </div>
                    )}


                    {/* 右侧切题按钮 - 解除提交限制 */}
                    <Button variant="outline" size="icon" onClick={handleNext} className="h-12 w-12 rounded-xl shrink-0 bg-transparent">
                        <ChevronRightIcon className="w-5 h-5" />
                    </Button>
                </div>
            </div>

            {/* 全局题目导航浮动按钮 */}
            <button
                onClick={() => setShowGlobalNav(true)}
                className="fixed right-6 bottom-28 group flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-primary/90 text-primary-foreground shadow-xl backdrop-blur-md z-40 hover:bg-primary hover:scale-105 active:scale-95 transition-all"
            >
                <LayoutGrid className="w-4 h-4" />
                <span className="text-sm font-medium">题目列表</span>
            </button>

            {/* 全局题目导航面板 */}
            {showGlobalNav && (
                <div className="fixed inset-0 bg-background/98 z-50 flex flex-col animate-in fade-in slide-in-from-bottom duration-300">
                    <div className="sticky top-0 bg-background/80 backdrop-blur-md border-b border-border px-6 py-4 flex items-center justify-between">
                        <div>
                            <h2 className="text-lg font-bold">题目列表</h2>
                            <p className="text-xs text-muted-foreground mt-0.5">共 {totalQuestions} 道题目</p>
                        </div>
                        <Button variant="secondary" size="icon" className="rounded-full h-10 w-10" onClick={() => setShowGlobalNav(false)}>
                            <X className="w-5 h-5" />
                        </Button>
                    </div>
                    <div className="flex-1 p-6 space-y-8 overflow-y-auto">
                        {(() => {
                            const grouped: Record<string, Question[]> = {}
                            questions.forEach(q => {
                                if (!grouped[q.type]) grouped[q.type] = []
                                grouped[q.type].push(q)
                            })
                            const typeOrder = ['单选题', '多选题', '判断题', '填空题', '简答题', '综合题']
                            return typeOrder.filter(t => grouped[t]).map(typeName => (
                                <div key={typeName} className="space-y-4">
                                    <div className="flex items-center gap-2">
                                        <div className="h-4 w-1 bg-primary rounded-full" />
                                        <h3 className="text-sm font-semibold text-foreground">{typeName}</h3>
                                        <Badge variant="outline" className="text-[10px] py-0 h-4 border-muted-foreground/30 text-muted-foreground">{grouped[typeName].length}</Badge>
                                    </div>
                                    <div className="grid grid-cols-8 sm:grid-cols-10 md:grid-cols-12 gap-1.5">
                                        {grouped[typeName].map(q => {
                                            const idx = questions.findIndex(qq => qq.id === q.id)
                                            const hasAnswer = !!answers[q.id]
                                            const isSelfCorrect = selfJudge[q.id] === 'correct'
                                            const isSelfWrong = selfJudge[q.id] === 'wrong'
                                            const isAutoCorrect = hasAnswer && answers[q.id] === q.correctAnswer
                                            const isAutoWrong = hasAnswer && answers[q.id] !== q.correctAnswer && !selfJudge[q.id]

                                            let appearance = 'bg-card border-border hover:border-primary/50'
                                            if (idx === currentIndex) appearance = 'bg-primary text-primary-foreground border-primary shadow-sm shadow-primary/20 scale-110 z-10'
                                            else if (isSelfCorrect || isAutoCorrect) appearance = 'bg-chart-2/10 border-chart-2/30 text-chart-2'
                                            else if (isSelfWrong || isAutoWrong) appearance = 'bg-destructive/10 border-destructive/30 text-destructive'
                                            else if (hasAnswer) appearance = 'bg-secondary/50 border-secondary text-foreground'

                                            return (
                                                <button
                                                    key={q.id}
                                                    onClick={() => {
                                                        goToQuestion(idx)
                                                        setShowGlobalNav(false)
                                                    }}
                                                    className={`w-8 h-8 flex items-center justify-center rounded-lg border text-[10px] font-bold transition-all active:scale-90 ${appearance}`}
                                                >
                                                    {q.id}
                                                </button>
                                            )
                                        })}
                                    </div>
                                </div>
                            ))
                        })()}
                    </div>
                    <div className="p-6 border-t border-border bg-card/50">
                        <Button className="w-full h-12 rounded-2xl text-base font-medium" onClick={() => setShowGlobalNav(false)}>
                            返回当前题目
                        </Button>
                    </div>
                </div>
            )}

            {/* 编辑题目弹窗 - 与添加题目表单保持一致的交互 */}
            <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
                <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl">
                    <DialogHeader>
                        <DialogTitle>编辑题目</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        {/* 题目内容 */}
                        <div>
                            <label className="text-sm font-medium text-foreground mb-2 block">
                                题目内容
                            </label>
                            <Textarea
                                value={editContent}
                                onChange={(e) => setEditContent(e.target.value)}
                                placeholder="输入题目内容..."
                                className="min-h-[100px] rounded-xl resize-none"
                            />
                        </div>

                        {/* 选择题选项 - 点击设为正确答案 */}
                        {(isSingleChoice || isMultipleChoice) && editOptions.length > 0 && (
                            <div>
                                <label className="text-sm font-medium text-foreground mb-2 block">
                                    选项 <span className="text-muted-foreground font-normal">(点击设为正确答案)</span>
                                </label>
                                <div className="space-y-2">
                                    {editOptions.map((opt, idx) => {
                                        const optionId = String.fromCharCode(65 + idx)
                                        const isCorrectOption = editAnswer.toUpperCase().includes(optionId)
                                        return (
                                            <div key={idx} className="flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        if (isMultipleChoice) {
                                                            // 多选：切换选中状态
                                                            const current = editAnswer.split(',').filter(Boolean)
                                                            if (current.includes(optionId)) {
                                                                setEditAnswer(current.filter(x => x !== optionId).join(','))
                                                            } else {
                                                                setEditAnswer([...current, optionId].sort().join(','))
                                                            }
                                                        } else {
                                                            // 单选：直接设置
                                                            setEditAnswer(optionId)
                                                        }
                                                    }}
                                                    className={`w-9 h-9 rounded-lg text-sm font-medium shrink-0 transition-all ${isCorrectOption
                                                        ? "bg-chart-2 text-white"
                                                        : "bg-secondary text-foreground"
                                                        }`}
                                                >
                                                    {optionId}
                                                </button>
                                                <Input
                                                    value={opt}
                                                    onChange={(e) => {
                                                        const next = [...editOptions]
                                                        next[idx] = e.target.value
                                                        setEditOptions(next)
                                                    }}
                                                    placeholder={`选项 ${optionId}`}
                                                    className="h-9 rounded-lg flex-1"
                                                />
                                            </div>
                                        )
                                    })}
                                </div>
                            </div>
                        )}

                        {/* 判断题 - 正确/错误按钮 */}
                        {isJudge && (
                            <div>
                                <label className="text-sm font-medium text-foreground mb-2 block">
                                    正确答案
                                </label>
                                <div className="grid grid-cols-2 gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setEditAnswer("对")}
                                        className={`p-3 rounded-xl text-sm font-medium transition-all ${editAnswer === "对" || editAnswer === "正确" || editAnswer === "true"
                                            ? "bg-chart-2 text-white"
                                            : "bg-secondary text-foreground"
                                            }`}
                                    >
                                        正确
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setEditAnswer("错")}
                                        className={`p-3 rounded-xl text-sm font-medium transition-all ${editAnswer === "错" || editAnswer === "错误" || editAnswer === "false"
                                            ? "bg-destructive text-white"
                                            : "bg-secondary text-foreground"
                                            }`}
                                    >
                                        错误
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* 填空题 - 动态多空输入 */}
                        {isFillBlank && (
                            <div className="space-y-3">
                                <label className="text-sm font-medium text-foreground mb-1 block">
                                    填空答案 <span className="text-muted-foreground font-normal">(请在题干中使用 ___ 表示空格)</span>
                                </label>
                                <div className="grid grid-cols-1 gap-2">
                                    {(() => {
                                        const blanks = editContent.match(/___/g) || ['']
                                        const currentAnswers = editAnswer.split('|')
                                        return blanks.map((_, idx) => (
                                            <div key={idx} className="flex items-center gap-2">
                                                <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0">
                                                    {idx + 1}
                                                </div>
                                                <Input
                                                    value={currentAnswers[idx] || ''}
                                                    onChange={(e) => {
                                                        const next = [...currentAnswers]
                                                        next[idx] = e.target.value
                                                        setEditAnswer(next.join('|'))
                                                    }}
                                                    placeholder={`第 ${idx + 1} 个空的答案`}
                                                    className="h-10 rounded-xl"
                                                />
                                            </div>
                                        ))
                                    })()}
                                </div>
                            </div>
                        )}

                        {/* 简答题/综合题 - 文本框 */}
                        {(isShortAnswer || isComprehensive) && (
                            <div>
                                <label className="text-sm font-medium text-foreground mb-2 block">
                                    参考答案
                                </label>
                                <Textarea
                                    value={editAnswer}
                                    onChange={(e) => setEditAnswer(e.target.value)}
                                    placeholder="输入参考答案..."
                                    className="min-h-[80px] rounded-xl resize-none"
                                />
                            </div>
                        )}

                        {/* 题目解析 */}
                        <div>
                            <label className="text-sm font-medium text-foreground mb-2 block">
                                题目解析
                            </label>
                            <Textarea
                                value={editAnalysis}
                                onChange={(e) => setEditAnalysis(e.target.value)}
                                placeholder="输入解析说明..."
                                className="min-h-[80px] rounded-xl resize-none"
                            />
                        </div>
                    </div>
                    <DialogFooter className="gap-2">
                        <Button variant="ghost" onClick={() => setIsEditModalOpen(false)}>取消</Button>
                        <Button onClick={handleSaveEdit}>保存修改</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* 删除确认弹窗 */}
            <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
                <DialogContent className="max-w-sm rounded-2xl">
                    <DialogHeader>
                        <DialogTitle className="text-center">确认删除</DialogTitle>
                    </DialogHeader>
                    <div className="py-4 text-center">
                        <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-4">
                            <Trash2 className="w-8 h-8 text-destructive" />
                        </div>
                        <p className="text-foreground font-medium mb-1">确定要删除这道题目吗？</p>
                        <p className="text-sm text-muted-foreground">删除后不可撤销</p>
                    </div>
                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button variant="ghost" onClick={() => setIsDeleteModalOpen(false)} className="flex-1">取消</Button>
                        <Button variant="destructive" onClick={confirmDeleteQuestion} className="flex-1">确认删除</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

        </div>
    )
}


export default function QuizPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen bg-background flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-primary animate-spin" />
            </div>
        }>
            <QuizContent />
        </Suspense>
    )
}
