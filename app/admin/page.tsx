"use client"

import React, { useState, useEffect } from "react"
import Link from "next/link"
import {
  ArrowLeft,
  Plus,
  BookOpen,
  FolderOpen,
  Search,
  BarChart3,
  Clock,
  RotateCw,
  Eye,
  FileUp,
  X,
  CheckCircle2,
  Trash2,
  Edit3,
  MoreVertical,
  Loader2,
  Brain,
  Layers
} from "lucide-react"
import { MobileNav } from "@/components/mobile-nav"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Progress } from "@/components/ui/progress"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useSearchParams } from "next/navigation"
import { Suspense } from "react"
import { useMaterials } from "@/hooks/use-materials"

interface QuestionOption {
  id: string
  text: string
  isCorrect: boolean
}

interface QuestionBank {
  id: string
  name: string
  subject: string
  questionCount: number
  createdAt: string
  status: "draft" | "published"
  themeId: string
}


// 移除硬编码列表，改用钩子动态注入

const questionTypes = [
  { value: "single", label: "单选题" },
  { value: "multiple", label: "多选题" },
  { value: "judge", label: "判断题" },
  { value: "fill", label: "填空题" },
  { value: "short", label: "简答题" },
  { value: "comprehensive", label: "综合题" },
]
const Loading = () => <div className="p-4 text-center">正在加载...</div>;

export function AdminPage() {
  const {
    questionBanks: banks,
    addQuestionBank,
    deleteQuestionBank,
    addQuestionToBank,
    renameQuestionBank,
    initialized,
    folders, // Legacy folders (documents)
    bankFolders,
    subjects,
    addBankFolder,
    renameBankFolder,
    deleteBankFolder
  } = useMaterials()

  const [searchQuery, setSearchQuery] = useState("")

  // Sheet states
  const [isNewBankOpen, setIsNewBankOpen] = useState(false)
  const [isAddQuestionOpen, setIsAddQuestionOpen] = useState(false)
  const [isImportOpen, setIsImportOpen] = useState(false)

  // New Bank Form
  const [newBankName, setNewBankName] = useState("")
  const [newBankSubject, setNewBankSubject] = useState("")
  const [isCustomSubject, setIsCustomSubject] = useState(false)

  // Rename Bank State
  const [renameBankDialogOpen, setRenameBankDialogOpen] = useState(false)
  const [renameNewName, setRenameNewName] = useState("")
  const [renameTargetId, setRenameTargetId] = useState("")

  // Question Form State
  const [selectedBankId, setSelectedBankId] = useState("")
  const [questionType, setQuestionType] = useState("single")
  const [questionContent, setQuestionContent] = useState("")
  const [options, setOptions] = useState<QuestionOption[]>([
    { id: "A", text: "", isCorrect: false },
    { id: "B", text: "", isCorrect: false },
    { id: "C", text: "", isCorrect: false },
    { id: "D", text: "", isCorrect: false },
  ])

  // 填空题动态检测下划线
  useEffect(() => {
    if (questionType === "fill") {
      const blanks = questionContent.match(/___/g) || []
      const blankCount = blanks.length || 1
      setFillAnswers(prev => {
        const next = [...prev]
        if (next.length < blankCount) {
          return [...next, ...new Array(blankCount - next.length).fill("")]
        }
        return next.slice(0, blankCount)
      })
    }
  }, [questionContent, questionType])
  const [answer, setAnswer] = useState("")
  const [explanation, setExplanation] = useState("")
  const [fillAnswers, setFillAnswers] = useState<string[]>([])

  // Import state
  const [importFile, setImportFile] = useState<File | null>(null)
  const [importSubject, setImportSubject] = useState("")
  const [importFolderId, setImportFolderId] = useState("")
  const [isImporting, setIsImporting] = useState(false)
  const [importProgress, setImportProgress] = useState(0)
  const [isCustomImportSubject, setIsCustomImportSubject] = useState(false)

  // Add Folder State
  const [addFolderDialogOpen, setAddFolderDialogOpen] = useState(false)
  const [newFolderName, setNewFolderName] = useState("")

  // New Bank with folder selection
  const [newBankFolderId, setNewBankFolderId] = useState("")

  const filteredBanks = banks.filter((b: QuestionBank) => {
    return b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.subject.toLowerCase().includes(searchQuery.toLowerCase())
  })

  const handleCreateBank = () => {
    if (!newBankName || !newBankSubject) return
    const newBank: any = {
      id: Date.now().toString(),
      name: newBankName,
      subject: newBankSubject,
      questionCount: 0,
      createdAt: new Date().toISOString().split('T')[0],
      status: "draft",
      themeId: "all",
      folderId: newBankFolderId || "all"
    }
    addQuestionBank(newBank)
    setIsNewBankOpen(false)
    setNewBankName("")
    setNewBankSubject("")
    setNewBankFolderId("")
  }

  const handleAddFolder = () => {
    if (!newFolderName.trim()) return
    addBankFolder(newFolderName.trim()) // Use addBankFolder explicitly
    setNewFolderName("")
    setAddFolderDialogOpen(false)
  }

  // Rename folder state
  const [renameFolderDialogOpen, setRenameFolderDialogOpen] = useState(false)
  const [renameFolderId, setRenameFolderId] = useState("")
  const [renameFolderName, setRenameFolderName] = useState("")

  const handleRenameFolderSubmit = () => {
    if (!renameFolderName.trim()) return
    renameBankFolder(renameFolderId, renameFolderName.trim())
    setRenameFolderDialogOpen(false)
  }

  // Delete folder state
  const [deleteFolderDialogOpen, setDeleteFolderDialogOpen] = useState(false)
  const [deleteFolderId, setDeleteFolderId] = useState("")

  const handleDeleteFolderSubmit = () => {
    deleteBankFolder(deleteFolderId)
    setDeleteFolderDialogOpen(false)
  }

  // 智能解析题目文件
  const parseQuestionFile = async (file: File): Promise<any[]> => {
    const text = await file.text()
    const lines = text.split('\n').map(l => l.trim()).filter(l => l)

    const questions: any[] = []
    let currentQuestion: any = null

    // 状态机状态: 'content' | 'answer' | 'analysis'
    let parseState: 'content' | 'answer' | 'analysis' = 'content'

    const typePatterns: Record<string, RegExp[]> = {
      'single': [/单选题?|单项选择|选择题/i],
      'multiple': [/多选题?|多项选择/i],
      'judge': [/判断题?|是非题/i],
      'fill': [/填空题?/i],
      'short': [/简答题?|问答题|论述题/i],
      'comprehensive': [/综合题?|应用题|计算题|案例分析/i]
    }

    // 默认题型
    let currentType = 'single'

    // 辅助函数：提交当前题目
    const commitQuestion = () => {
      if (currentQuestion) {
        // 后处理：清理内容
        currentQuestion.content = currentQuestion.content.trim()
        currentQuestion.answer = currentQuestion.answer.trim()
        currentQuestion.analysis = currentQuestion.analysis.trim()

        // 判断题答案标准化
        if (currentQuestion.type === 'judge') {
          if (currentQuestion.answer.includes('√') || currentQuestion.answer.includes('正确') || currentQuestion.answer.toLowerCase() === 't') {
            currentQuestion.answer = 'true'
          } else if (currentQuestion.answer.includes('×') || currentQuestion.answer.includes('错误') || currentQuestion.answer.toLowerCase() === 'f') {
            currentQuestion.answer = 'false'
          }
        }

        questions.push(currentQuestion)
        currentQuestion = null
      }
    }

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]

      // 1. 检测大标题（题型切换）
      // 匹配 "## 一、选择题" 或 "一、选择题" 或 "### 选择题"
      const typeMatch = line.match(/^(?:#+\s*)?([一二三四五六七八九十\d]+[\.、]\s*)?(.+)/)
      if (typeMatch) {
        let foundType = false
        for (const [type, patterns] of Object.entries(typePatterns)) {
          if (patterns.some(p => p.test(line))) {
            currentType = type
            foundType = true
            console.log("Switching type to:", currentType)
            break
          }
        }
        // 如果是明确的题型标题行（如 "## 一、选择题"），则不需要作为题目内容处理，直接跳过
        if (foundType) continue
      }

      // 2. 检测新题目开始 (数字开头 + . 或 、)
      // 排除掉可能是选项的情况 (虽然选项通常是字母，但防万一)
      const questionStartMatch = line.match(/^(\d+)[\.、\s]+(.+)/)
      if (questionStartMatch) {
        commitQuestion() // 提交上一题

        currentQuestion = {
          type: currentType,
          content: questionStartMatch[2],
          options: [],
          answer: '',
          analysis: ''
        }
        parseState = 'content'
        continue
      }

      // 如果还没有开始解析题目，跳过（可能是文件头部的介绍文字）
      if (!currentQuestion) continue

      // 3. 检测字段标记
      const answerMatch = line.match(/^(?:答案|正确答案|参考答案)[:：]\s*(.*)/i)
      if (answerMatch) {
        parseState = 'answer'
        currentQuestion.answer += answerMatch[1]
        continue
      }

      const analysisMatch = line.match(/^(?:解析|分析|说明)[:：]\s*(.*)/i)
      if (analysisMatch) {
        parseState = 'analysis'
        currentQuestion.analysis += analysisMatch[1]
        continue
      }

      // 额外字段也归入解析
      const extraMatch = line.match(/^(?:章节|文档原题|常考点)[:：]\s*(.*)/i)
      if (extraMatch) {
        parseState = 'analysis'
        // 换行添加额外信息
        if (currentQuestion.analysis) currentQuestion.analysis += '\n'
        currentQuestion.analysis += `${line}` // 保留原始标签，如 "章节：..."
        continue
      }

      // 4. 根据当前状态处理内容
      if (parseState === 'content') {
        // 检查是否是选项行 (仅针对选择题)
        if (currentQuestion.type === 'single' || currentQuestion.type === 'multiple') {
          // 尝试分割一行内的多个选项 A. x B. x
          // 正则逻辑：匹配 A. 或 A、 开头，后面跟内容，直到遇到下一个 字母. 或行尾
          // 这里简化处理：先看整行是否像选项
          const optionLineMatch = line.match(/([A-Ea-e])[\.、]\s*([^A-Ea-e]+)(?=$|\s+[A-Ea-e][\.、])/g)

          if (optionLineMatch) {
            // 这种简单的 split 很难完美处理内容中包含字母的情况。
            // 更稳健的方法：手动查找模式
            let tempLine = line
            const optionsFound = []
            const regex = /([A-Ea-e])[\.、]\s*/g
            let match
            let lastIndex = 0
            let lastLabel = ''

            // 把行拆解
            // 例子: "A. 选项A  B. 选项B"
            while ((match = regex.exec(line)) !== null) {
              if (lastLabel) {
                optionsFound.push(line.substring(lastIndex, match.index).trim())
              }
              lastLabel = match[1]
              lastIndex = regex.lastIndex
            }
            if (lastLabel) {
              optionsFound.push(line.substring(lastIndex).trim())
            }

            if (optionsFound.length > 0) {
              currentQuestion.options.push(...optionsFound)
              continue
            }
          }

          // 如果上面的复杂逻辑没匹配到，尝试简单的单行单选项
          const simpleOptionMatch = line.match(/^([A-Ea-e])[\.、]\s*(.+)/)
          if (simpleOptionMatch) {
            currentQuestion.options.push(simpleOptionMatch[2])
            continue
          }
        }

        // 如果不是选项，追加到题目内容
        currentQuestion.content += '\n' + line
      } else if (parseState === 'answer') {
        currentQuestion.answer += '\n' + line
      } else if (parseState === 'analysis') {
        currentQuestion.analysis += '\n' + line
      }
    }

    // 提交最后一题
    commitQuestion()

    return questions
  }

  const handleImport = async () => {
    if (!importFile || !importSubject) return
    setIsImporting(true)
    setImportProgress(10)

    try {
      // 解析文件
      setImportProgress(30)
      const questions = await parseQuestionFile(importFile)

      if (questions.length === 0) {
        alert("未能从文件中识别到有效题目。请检查文件格式。")
        setIsImporting(false)
        return
      }

      setImportProgress(60)

      // 统计题型
      const typeCounts: Record<string, number> = {}
      questions.forEach(q => {
        typeCounts[q.type] = (typeCounts[q.type] || 0) + 1
      })

      // 创建题库
      const newBankId = `bank_${Date.now()}`
      const newBank: any = {
        id: newBankId,
        name: importFile.name.replace(/\.[^/.]+$/, ""),
        subject: importSubject,
        questionCount: questions.length,
        createdAt: new Date().toISOString().split('T')[0],
        status: "draft",
        themeId: "all",
        folderId: importFolderId || "all_banks"
      }

      // 保存题目到 localStorage
      localStorage.setItem(`questions_${newBankId}`, JSON.stringify(questions))

      setImportProgress(90)

      addQuestionBank(newBank)

      setImportProgress(100)

      // 显示导入结果
      const typeNames: Record<string, string> = {
        'single': '单选题', 'multiple': '多选题', 'judge': '判断题',
        'fill': '填空题', 'short': '简答题', 'comprehensive': '综合题'
      }
      const summary = Object.entries(typeCounts)
        .map(([type, count]) => `${typeNames[type] || type} ${count} 道`)
        .join('、')

      alert(`导入成功！共识别到 ${questions.length} 道题目：${summary}`)

      setImportFile(null)
      setImportSubject("")
      setIsImportOpen(false)

    } catch (e: any) {
      console.error("Import failed:", e)
      alert(`导入失败: ${e.message}`)
    } finally {
      setIsImporting(false)
    }
  }

  const setCorrectAnswer = (id: string) => {
    if (questionType === "multiple") {
      setOptions(options.map(opt => opt.id === id ? { ...opt, isCorrect: !opt.isCorrect } : opt))
    } else {
      setOptions(options.map(opt => ({ ...opt, isCorrect: opt.id === id })))
    }
  }

  const updateOptionText = (id: string, text: string) => {
    setOptions(options.map(opt => opt.id === id ? { ...opt, text } : opt))
  }

  const handleAddQuestion = () => {
    if (!selectedBankId || !questionContent) return

    let finalAnswer = answer
    let finalOptions: any[] = []

    if (questionType === "single" || questionType === "multiple") {
      finalOptions = options.map(opt => opt.text)
      const correctOnes = options.filter(opt => opt.isCorrect).map(opt => opt.id)
      finalAnswer = correctOnes.join(",")
    } else if (questionType === "fill") {
      finalAnswer = fillAnswers.join("|")
    }

    const questionData = {
      type: questionType,
      content: questionContent,
      options: finalOptions,
      answer: finalAnswer,
      analysis: explanation || "暂无解析"
    }

    addQuestionToBank(selectedBankId, questionData)

    // Reset Form
    setQuestionContent("")
    setAnswer("")
    setExplanation("")
    setFillAnswers([])
    setOptions([
      { id: "A", text: "", isCorrect: false },
      { id: "B", text: "", isCorrect: false },
      { id: "C", text: "", isCorrect: false },
      { id: "D", text: "", isCorrect: false },
    ])
    setIsAddQuestionOpen(false)
  }

  const handleRenameBankSubmit = () => {
    if (!renameNewName.trim()) return
    renameQuestionBank(renameTargetId, renameNewName.trim())
    setRenameBankDialogOpen(false)
  }

  const openAddQuestion = (bankId: string) => {
    setSelectedBankId(bankId)
    setIsAddQuestionOpen(true)
  }

  // 抽离渲染卡片逻辑
  const renderBankCard = (bank: QuestionBank, index: number) => (
    <div
      key={`${bank.id}-${index}`}
      className="bg-card rounded-xl border border-border p-4 active:scale-[0.99] transition-transform"
    >
      <div className="flex items-start gap-3">
        <div className="w-11 h-11 bg-primary/10 rounded-xl flex items-center justify-center shrink-0">
          <BookOpen className="w-6 h-6 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-1">
            <div className="min-w-0 flex-1">
              <h3 className="font-medium text-foreground text-sm mb-0.5 truncate">{bank.name}</h3>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="bg-secondary px-1.5 py-0.5 rounded truncate max-w-[80px]">{bank.subject}</span>
                <span className="shrink-0">{bank.questionCount} 道题</span>
              </div>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0 -mt-1 ml-1" aria-label="题库选项">
                  <MoreVertical className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => openAddQuestion(bank.id)}>
                  <Plus className="w-4 h-4 mr-2" />
                  添加题目
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => {
                  setRenameTargetId(bank.id)
                  setRenameNewName(bank.name)
                  setRenameBankDialogOpen(true)
                }}>
                  <Edit3 className="w-4 h-4 mr-2" />
                  重命名
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="text-destructive focus:text-destructive"
                  onClick={() => deleteQuestionBank(bank.id)}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  删除题库
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <div className="flex items-center gap-2 mt-3">
            <Button
              size="sm"
              variant="outline"
              onClick={() => openAddQuestion(bank.id)}
              className="h-8 text-xs flex-1 bg-transparent"
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              添加
            </Button>
            <Link href={`/quiz?bankId=${bank.id}&from=admin`} className="flex-1 min-w-0">
              <Button size="sm" className="h-8 text-xs w-full bg-primary hover:bg-primary/90">
                <Eye className="w-3.5 h-3.5 mr-1" />
                预览
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  )


  return (
    <div className="min-h-screen bg-background flex flex-col h-screen overflow-hidden">
      {/* Header */}
      <header className="bg-card border-b border-border px-4 py-3 flex items-center gap-3 shrink-0 z-50">
        <Link href="/">
          <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0" aria-label="返回上一页">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-lg font-semibold text-foreground">题库管理</h1>
        </div>
        <Button
          size="sm"
          onClick={() => setAddFolderDialogOpen(true)}
          className="bg-primary hover:bg-primary/90 h-9"
        >
          <Plus className="w-4 h-4 mr-1.5" />
          新建文件夹
        </Button>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Center Content: Hierarchical View */}
        <main className="flex-1 overflow-y-auto">
          <div className="p-4 pb-24">
            {/* Search */}
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchQuery(e.target.value)}
                placeholder="搜索题库..."
                className="pl-10 h-11 rounded-xl bg-card"
                aria-label="搜索题库"
              />
            </div>

            {/* Quick Actions - Card Style */}
            <div className="grid grid-cols-2 gap-3 mb-6">
              <button
                onClick={() => setIsNewBankOpen(true)}
                className="bg-card border border-border rounded-xl p-4 text-left hover:border-primary/50 hover:bg-primary/5 transition-all active:scale-[0.98]"
              >
                <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center mb-3">
                  <Plus className="w-5 h-5 text-primary" />
                </div>
                <h3 className="font-medium text-foreground text-sm mb-1">手动创建</h3>
                <p className="text-xs text-muted-foreground">逐题录入题目内容</p>
              </button>
              <button
                onClick={() => setIsImportOpen(true)}
                className="bg-card border border-border rounded-xl p-4 text-left hover:border-primary/50 hover:bg-primary/5 transition-all active:scale-[0.98]"
              >
                <div className="w-10 h-10 bg-chart-2/10 rounded-lg flex items-center justify-center mb-3">
                  <FileUp className="w-5 h-5 text-chart-2" />
                </div>
                <h3 className="font-medium text-foreground text-sm mb-1">导入题库</h3>
                <p className="text-xs text-muted-foreground">从文件智能识别题目</p>
              </button>
            </div>

            {searchQuery ? (
              <div className="space-y-3">
                {filteredBanks.map((bank: QuestionBank, index) => renderBankCard(bank, index))}
              </div>
            ) : (
              <Accordion type="multiple" defaultValue={["all_banks"]} className="space-y-4">
                {bankFolders.map(folder => {
                  const folderBanks = banks.filter((b: any) => b.folderId === folder.id)
                  // For 'all_banks', include banks with no folder or 'all_banks'
                  const displayBanks = folder.id === "all_banks" ? banks.filter((b: any) => !b.folderId || b.folderId === "all_banks" || b.folderId === "all") : folderBanks

                  // Group banks by subject
                  const groupedBanks: Record<string, QuestionBank[]> = {}
                  displayBanks.forEach(bank => {
                    if (!groupedBanks[bank.subject]) groupedBanks[bank.subject] = []
                    groupedBanks[bank.subject].push(bank)
                  })

                  return (
                    <AccordionItem key={folder.id} value={folder.id} className="border-b-0">
                      <div className="flex items-center group">
                        <AccordionTrigger className="hover:no-underline py-2 px-1 flex-1">
                          <div className="flex items-center gap-2 flex-1 min-w-0 text-left">
                            <FolderOpen className="w-5 h-5 text-primary shrink-0" />
                            <span className="font-medium text-foreground text-base truncate">{folder.name}</span>
                            <span className="text-xs text-muted-foreground bg-secondary px-2 py-0.5 rounded-full shrink-0">
                              {displayBanks.length}
                            </span>
                          </div>
                        </AccordionTrigger>
                        {folder.id !== 'all_banks' && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8 mr-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <MoreVertical className="w-4 h-4 text-muted-foreground" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => {
                                setRenameFolderId(folder.id)
                                setRenameFolderName(folder.name)
                                setRenameFolderDialogOpen(true)
                              }}>
                                <Edit3 className="w-4 h-4 mr-2" />
                                重命名
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="text-destructive focus:text-destructive"
                                onClick={() => {
                                  setDeleteFolderId(folder.id)
                                  setDeleteFolderDialogOpen(true)
                                }}
                              >
                                <Trash2 className="w-4 h-4 mr-2" />
                                删除文件夹
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </div>
                      <AccordionContent className="pt-2 pb-1">
                        {displayBanks.length === 0 ? (
                          <div className="py-8 text-center text-muted-foreground text-sm">
                            此文件夹下暂无题库
                          </div>
                        ) : (
                          <div className="space-y-4 pl-2 border-l border-border/50 ml-3 mt-1">
                            {Object.keys(groupedBanks).map(subjectName => (
                              <div key={subjectName} className="space-y-3">
                                <div className="flex items-center gap-2 font-medium text-foreground/80 text-sm mb-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-primary/70" />
                                  {subjectName}
                                  <span className="text-xs text-muted-foreground">({groupedBanks[subjectName].length})</span>
                                </div>
                                <div className="grid grid-cols-1 gap-3">
                                  {groupedBanks[subjectName].map((bank, index) => renderBankCard(bank, index))}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </AccordionContent>
                    </AccordionItem>
                  )
                })}
              </Accordion>
            )}
          </div>
        </main>

      </div>

      {/* New Bank Sheet */}
      <Sheet open={isNewBankOpen} onOpenChange={setIsNewBankOpen}>
        <SheetContent side="bottom" className="h-auto rounded-t-3xl px-4 pb-8">
          <SheetHeader className="text-left pb-4">
            <SheetTitle>新建题库</SheetTitle>
            <SheetDescription>
              创建一个新的空白题库
            </SheetDescription>
          </SheetHeader>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">
                题库名称
              </label>
              <Input
                value={newBankName}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewBankName(e.target.value)}
                placeholder="例如：高数期末复习"
                className="h-12 rounded-xl"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">
                所属文件夹
              </label>
              <Select value={newBankFolderId} onValueChange={setNewBankFolderId}>
                <SelectTrigger className="h-12 rounded-xl">
                  <SelectValue placeholder="选择文件夹（可选）" />
                </SelectTrigger>
                <SelectContent>
                  {bankFolders.map(folder => (
                    <SelectItem key={folder.id} value={folder.id}>
                      {folder.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium text-foreground">
                  所属科目
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setIsCustomSubject(!isCustomSubject)
                    setNewBankSubject("")
                  }}
                  className="text-xs text-primary hover:underline"
                >
                  {isCustomSubject ? "从列表选择" : "自定义科目"}
                </button>
              </div>
              {isCustomSubject ? (
                <Input
                  value={newBankSubject}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewBankSubject(e.target.value)}
                  placeholder="输入自定义科目名称"
                  className="h-12 rounded-xl"
                />
              ) : (
                <Select value={newBankSubject} onValueChange={setNewBankSubject}>
                  <SelectTrigger className="h-12 rounded-xl">
                    <SelectValue placeholder="选择科目" />
                  </SelectTrigger>
                  <SelectContent>
                    {subjects.map(subject => (
                      <SelectItem key={subject} value={subject}>
                        {subject}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
            <Button
              onClick={handleCreateBank}
              disabled={!newBankName || !newBankSubject}
              className="w-full h-12 rounded-xl bg-primary hover:bg-primary/90 text-base"
            >
              创建题库
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      {/* Add Question Sheet */}
      <Sheet open={isAddQuestionOpen} onOpenChange={setIsAddQuestionOpen}>
        <SheetContent side="bottom" className="h-[90vh] rounded-t-3xl px-4 overflow-y-auto">
          <SheetHeader className="text-left pb-4">
            <SheetTitle>添加题目</SheetTitle>
            <SheetDescription>
              为题库录入新题目
            </SheetDescription>
          </SheetHeader>

          <div className="space-y-4 pb-8">
            {/* Question Type */}
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">
                题型
              </label>
              <div className="grid grid-cols-5 gap-2">
                {questionTypes.map(type => (
                  <button
                    key={type.value}
                    onClick={() => setQuestionType(type.value)}
                    className={`p-2.5 rounded-xl text-xs font-medium transition-all ${questionType === type.value
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-foreground"
                      }`}
                  >
                    {type.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Question Content */}
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">
                题目内容
              </label>
              <Textarea
                value={questionContent}
                onChange={(e) => setQuestionContent(e.target.value)}
                placeholder="输入题目内容..."
                className="min-h-[100px] rounded-xl resize-none"
              />
            </div>

            {/* Options (for choice questions) */}
            {(questionType === "single" || questionType === "multiple") && (
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">
                  选项 <span className="text-muted-foreground font-normal">(点击设为正确答案)</span>
                </label>
                <div className="space-y-2">
                  {options.map((option) => (
                    <div
                      key={option.id}
                      className="flex items-center gap-2"
                    >
                      <button
                        onClick={() => setCorrectAnswer(option.id)}
                        className={`w-9 h-9 rounded-lg text-sm font-medium shrink-0 transition-all ${option.isCorrect
                          ? "bg-chart-2 text-white"
                          : "bg-secondary text-foreground"
                          }`}
                      >
                        {option.id}
                      </button>
                      <Input
                        value={option.text}
                        onChange={(e) => updateOptionText(option.id, e.target.value)}
                        placeholder={`选项 ${option.id}`}
                        className="h-9 rounded-lg flex-1"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Judge question */}
            {questionType === "judge" && (
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">
                  正确答案
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setAnswer("true")}
                    className={`p-3 rounded-xl text-sm font-medium transition-all ${answer === "true"
                      ? "bg-chart-2 text-white"
                      : "bg-secondary text-foreground"
                      }`}
                  >
                    正确
                  </button>
                  <button
                    onClick={() => setAnswer("false")}
                    className={`p-3 rounded-xl text-sm font-medium transition-all ${answer === "false"
                      ? "bg-destructive text-white"
                      : "bg-secondary text-foreground"
                      }`}
                  >
                    错误
                  </button>
                </div>
              </div>
            )}

            {/* Fill/Short answer */}
            {questionType === "fill" && (
              <div className="space-y-3">
                <label className="text-sm font-medium text-foreground mb-1 block">
                  填空答案 <span className="text-muted-foreground font-normal">(请在题干中使用 ___ 表示空格)</span>
                </label>
                <div className="grid grid-cols-1 gap-2">
                  {fillAnswers.map((ans, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0">
                        {idx + 1}
                      </div>
                      <Input
                        value={ans}
                        onChange={(e) => {
                          const next = [...fillAnswers]
                          next[idx] = e.target.value
                          setFillAnswers(next)
                        }}
                        placeholder={`第 ${idx + 1} 个空的答案`}
                        className="h-10 rounded-xl"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(questionType === "short" || questionType === "comprehensive") && (
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">
                  参考答案
                </label>
                <Textarea
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="输入参考答案..."
                  className="min-h-[80px] rounded-xl resize-none"
                />
              </div>
            )}

            {/* Explanation Field */}
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">
                题目解析
              </label>
              <Textarea
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
                placeholder="输入题目解析、解题思路等（可选）..."
                className="min-h-[80px] rounded-xl resize-none"
              />
            </div>

            <Button
              onClick={handleAddQuestion}
              disabled={!questionContent || (questionType === 'fill' && fillAnswers.every(a => !a))}
              className="w-full h-12 rounded-xl bg-primary hover:bg-primary/90 text-base mt-2"
            >
              <CheckCircle2 className="w-4 h-4 mr-2" />
              保存题目
            </Button>
          </div>
        </SheetContent>
      </Sheet>


      {/* Import Sheet */}
      <Sheet open={isImportOpen} onOpenChange={setIsImportOpen}>
        <SheetContent side="bottom" className="h-[70vh] rounded-t-3xl px-4">
          <SheetHeader className="text-left pb-4">
            <SheetTitle className="flex items-center gap-2">
              <FileUp className="w-5 h-5 text-chart-2" />
              导入题库
            </SheetTitle>
            <SheetDescription>
              上传题库文件自动解析创建题库
            </SheetDescription>
          </SheetHeader>

          <div className="mb-4">
            <Accordion type="single" collapsible className="w-full">
              <AccordionItem value="format-guide" className="border rounded-xl px-0">
                <AccordionTrigger className="px-4 py-3 hover:no-underline hover:bg-muted/50 rounded-t-xl text-sm font-medium">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <BookOpen className="w-4 h-4" />
                    查看标准格式说明
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-4 pb-4 text-sm text-muted-foreground space-y-3 bg-muted/30 rounded-b-xl">
                  <div className="pt-2 space-y-4 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
                    {/* 通用规则 */}
                    <div className="space-y-2">
                      <h4 className="font-semibold text-foreground text-xs flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                        通用规则
                      </h4>
                      <ul className="list-disc list-inside space-y-1 text-xs pl-2">
                        <li>支持 <strong>txt, doc, docx, xlsx</strong> 格式</li>
                        <li>使用 <strong>## 题型名称</strong> (如 "## 一、选择题") 自动识别题型</li>
                        <li>题目以数字开头 (如 "1. " 或 "1、")</li>
                      </ul>
                    </div>

                    {/* 单选题示例 */}
                    <div className="space-y-2">
                      <h4 className="font-semibold text-foreground text-xs flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-chart-1" />
                        单选题 / 多选题
                      </h4>
                      <div className="bg-background border rounded-lg p-3 text-xs font-mono text-muted-foreground">
                        <p className="text-foreground">1. 下列属于人工智能学派的是？</p>
                        <p>A. 符号主义  B. 联结主义</p>
                        <p>C. 行为主义  D. 以上都是</p>
                        <p className="text-chart-2">答案：D</p>
                        <p>解析：人工智能三大主要学派...</p>
                      </div>
                    </div>

                    {/* 判断题示例 */}
                    <div className="space-y-2">
                      <h4 className="font-semibold text-foreground text-xs flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-chart-2" />
                        判断题
                      </h4>
                      <div className="bg-background border rounded-lg p-3 text-xs font-mono text-muted-foreground">
                        <p className="text-foreground">2. 深度学习属于机器学习的分支。</p>
                        <p className="text-chart-2">答案：正确 (或 √, T)</p>
                      </div>
                    </div>

                    {/* 填空题示例 */}
                    <div className="space-y-2">
                      <h4 className="font-semibold text-foreground text-xs flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-chart-3" />
                        填空题
                      </h4>
                      <div className="bg-background border rounded-lg p-3 text-xs font-mono text-muted-foreground">
                        <p className="text-foreground">3. 神经网络的基本单元是___。</p>
                        <p className="text-chart-2">答案：神经元</p>
                      </div>
                    </div>

                    {/* 简答/综合题示例 */}
                    <div className="space-y-2">
                      <h4 className="font-semibold text-foreground text-xs flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-chart-4" />
                        简答题 / 计算题
                      </h4>
                      <div className="bg-background border rounded-lg p-3 text-xs font-mono text-muted-foreground">
                        <p className="text-foreground">4. 简述BP算法的流程。</p>
                        <p className="text-chart-2">答案：</p>
                        <p>1. 初始化权重</p>
                        <p>2. 前向传播计算输出</p>
                        <p>3. 反向传播计算误差</p>
                        <p>4. 更新权重</p>
                        <p>解析：BP算法是误差反向传播算法...</p>
                      </div>
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>

          {!isImporting ? (
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-foreground">
                    所属科目
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setIsCustomImportSubject(!isCustomImportSubject)
                      setImportSubject("")
                    }}
                    className="text-xs text-primary hover:underline"
                  >
                    {isCustomImportSubject ? "从列表选择" : "自定义科目"}
                  </button>
                </div>
                {isCustomImportSubject ? (
                  <Input
                    value={importSubject}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setImportSubject(e.target.value)}
                    placeholder="输入自定义科目名称"
                    className="h-12 rounded-xl"
                  />
                ) : (
                  <Select value={importSubject} onValueChange={setImportSubject}>
                    <SelectTrigger className="h-12 rounded-xl">
                      <SelectValue placeholder="选择科目" />
                    </SelectTrigger>
                    <SelectContent>
                      {subjects.map(subject => (
                        <SelectItem key={subject} value={subject}>
                          {subject}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">
                  所属文件夹
                </label>
                <Select value={importFolderId} onValueChange={setImportFolderId}>
                  <SelectTrigger className="h-12 rounded-xl">
                    <SelectValue placeholder="选择文件夹（可选）" />
                  </SelectTrigger>
                  <SelectContent>
                    {bankFolders.map(folder => (
                      <SelectItem key={folder.id} value={folder.id}>
                        {folder.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="border-2 border-dashed border-border rounded-2xl p-6 text-center">
                {importFile ? (
                  <div className="flex items-center gap-3 p-3 bg-secondary rounded-xl">
                    <FileUp className="w-5 h-5 text-chart-2 shrink-0" />
                    <span className="text-sm font-medium text-foreground flex-1 text-left truncate">
                      {importFile.name}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 shrink-0"
                      onClick={() => setImportFile(null)}
                      aria-label="清除文件"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ) : (
                  <>
                    <FileUp className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                    <p className="text-foreground font-medium mb-1">
                      点击选择文件
                    </p>
                    <p className="text-sm text-muted-foreground mb-4">
                      支持 Excel、Word、TXT 格式
                    </p>
                    <label>
                      <input
                        type="file"
                        className="hidden"
                        accept=".xlsx,.xls,.doc,.docx,.txt"
                        onChange={(e) => {
                          if (e.target.files?.[0]) {
                            setImportFile(e.target.files[0])
                          }
                        }}
                      />
                      <Button variant="outline" className="cursor-pointer bg-transparent" asChild>
                        <span>选择文件</span>
                      </Button>
                    </label>
                  </>
                )}
              </div>

              <Button
                onClick={handleImport}
                disabled={!importFile || !importSubject}
                className="w-full h-12 rounded-xl bg-primary hover:bg-primary/90 text-base"
              >
                <FileUp className="w-4 h-4 mr-2" />
                开始导入
              </Button>
            </div>
          ) : (
            <div className="py-12 space-y-4">
              <div className="flex items-center justify-center">
                <div className="w-16 h-16 bg-chart-2/10 rounded-full flex items-center justify-center">
                  <FileUp className="w-8 h-8 text-chart-2 animate-pulse" />
                </div>
              </div>
              <div className="text-center">
                <p className="font-medium text-foreground mb-1">正在导入...</p>
                <p className="text-sm text-muted-foreground">
                  解析题库文件
                </p>
              </div>
              <Progress value={importProgress} className="h-2" />
              <p className="text-xs text-muted-foreground text-center">
                {importProgress}% 完成
              </p>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Rename Dialog */}
      <Dialog open={renameBankDialogOpen} onOpenChange={setRenameBankDialogOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>重命名题库</DialogTitle>
            <DialogDescription>
              请输入新的题库名称
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center space-x-2">
            <div className="grid flex-1 gap-2">
              <Input
                value={renameNewName}
                onChange={(e) => setRenameNewName(e.target.value)}
                placeholder="题库名称"
              />
            </div>
          </div>
          <DialogFooter className="sm:justify-end">
            <Button variant="outline" onClick={() => setRenameBankDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleRenameBankSubmit} disabled={!renameNewName.trim()}>
              确认
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Folder Dialog */}
      <Dialog open={addFolderDialogOpen} onOpenChange={setAddFolderDialogOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>新建题库文件夹</DialogTitle>
            <DialogDescription>
              创建一个新的文件夹来组织题库
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center space-x-2">
            <div className="grid flex-1 gap-2">
              <Input
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="输入文件夹名称"
              />
            </div>
          </div>
          <DialogFooter className="sm:justify-end">
            <Button variant="outline" onClick={() => setAddFolderDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleAddFolder} disabled={!newFolderName.trim()}>
              创建
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Rename Folder Dialog */}
      <Dialog open={renameFolderDialogOpen} onOpenChange={setRenameFolderDialogOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>重命名文件夹</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <Input
              value={renameFolderName}
              onChange={(e) => setRenameFolderName(e.target.value)}
              placeholder="文件夹名称"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenameFolderDialogOpen(false)}>取消</Button>
            <Button onClick={handleRenameFolderSubmit} disabled={!renameFolderName.trim()}>保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Folder Dialog */}
      <Dialog open={deleteFolderDialogOpen} onOpenChange={setDeleteFolderDialogOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>删除文件夹</DialogTitle>
            <DialogDescription>
              确定要删除此文件夹吗？其中的题库将移动到"全部题库"。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteFolderDialogOpen(false)}>取消</Button>
            <Button variant="destructive" onClick={handleDeleteFolderSubmit}>删除</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>


      {/* Bottom Navigation */}
      <MobileNav />
    </div>
  )
}

// export const dynamic = "force-dynamic";
// export const dynamicParams = true;
// export const revalidate = 0;

export default function AdminPageWrapper() {
  return (
    <Suspense fallback={<Loading />}>
      <AdminPage />
    </Suspense>
  )
}
