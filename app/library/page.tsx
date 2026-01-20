"use client"

import React, { useRef, useCallback, useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import {
  ArrowLeft,
  Upload,
  FolderOpen,
  FileText,
  Sparkles,
  Trash2,
  MoreVertical,
  Search,
  Clock,
  BookOpen,
  CheckCircle2,
  Loader2,
  Brain,
  X,
  AlertCircle,
  ChevronDown,
  Edit2,
  Plus,
  RotateCw,
  Minus
} from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { MobileNav } from "@/components/mobile-nav"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useMaterials, type Material, type Folder } from "@/hooks/use-materials"
// @ts-ignore
import * as pdfjsLib from 'pdfjs-dist'
// @ts-ignore
import mammoth from 'mammoth'

// Initialize PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.js`

async function extractText(file: File): Promise<string> {
  try {
    if (file.type === 'application/pdf') {
      const arrayBuffer = await file.arrayBuffer()
      const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer })
      const pdf = await loadingTask.promise
      let fullText = ''
      // Limit to first 20 pages to avoid performance kill
      const maxPages = Math.min(pdf.numPages, 20)
      for (let i = 1; i <= maxPages; i++) {
        const page = await pdf.getPage(i)
        const textContent = await page.getTextContent()
        const pageText = textContent.items.map((item: any) => item.str).join(' ')
        fullText += pageText + '\n'
      }
      return fullText
    } else if (file.name.endsWith('.docx')) { // Check extension as connection type varies
      const arrayBuffer = await file.arrayBuffer()
      const result = await mammoth.extractRawText({ arrayBuffer })
      return result.value
    } else if (file.type === 'text/plain' || file.name.endsWith('.txt')) {
      const text = await file.text()
      return text
    }
  } catch (e) {
    console.error("Text extraction failed", e)
  }
  return ""
}

const getFileIcon = (type: string) => {
  switch (type) {
    case "pdf":
      return <FileText className="w-5 h-5 text-red-500" />
    case "word":
      return <FileText className="w-5 h-5 text-blue-500" />
    case "ppt":
      return <FileText className="w-5 h-5 text-orange-500" />
    case "txt":
      return <FileText className="w-5 h-5 text-gray-500" />
    default:
      return <FileText className="w-5 h-5 text-muted-foreground" />
  }
}

// 智能格式化文件大小
const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) {
    return `${bytes} B`
  } else if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`
  } else {
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`
  }
}

export default function LibraryPage() {
  const router = useRouter()
  const {
    materials,
    folders,
    subjects,
    questionBanks,    // Added
    bankFolders,      // Added
    userProgress,     // Added
    isDemoMode,
    addMaterial,
    deleteMaterial,
    updateMaterialStatus,
    renameFolder,
    renameSubject,
    addFolder,
    deleteFolder,
    deleteSubject,
    renameMaterial,
    addQuestionBank,
    initialized
  } = useMaterials()

  const [searchQuery, setSearchQuery] = useState("")

  // Upload State
  const [isUploadOpen, setIsUploadOpen] = useState(false)
  const [uploadSubject, setUploadSubject] = useState("")
  const [uploadFolderId, setUploadFolderId] = useState("")
  const [isCustomSubject, setIsCustomSubject] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])

  // Generation State
  const [isGenerating, setIsGenerating] = useState(false)
  const [generateProgress, setGenerateProgress] = useState(0)
  const [generateStatus, setGenerateStatus] = useState("")
  const [displayProgress, setDisplayProgress] = useState(0)
  const [targetProgress, setTargetProgress] = useState(0)
  const [abortController, setAbortController] = useState<AbortController | null>(null)

  const [selectedMaterial, setSelectedMaterial] = useState<Material | null>(null)
  const [isAIGenerateOpen, setIsAIGenerateOpen] = useState(false)
  const [questionCounts, setQuestionCounts] = useState({
    single: 0,
    multiple: 0,
    judge: 0,
    fill: 0,
    short: 0,
    comprehensive: 0
  })

  // Rename State
  const [renameDialogOpen, setRenameDialogOpen] = useState(false)
  const [renameType, setRenameType] = useState<"folder" | "subject" | "material" | null>(null)
  const [renameTargetId, setRenameTargetId] = useState("") // ID for folder/material, or current name for subject
  const [renameNewName, setRenameNewName] = useState("")

  // Delete Confirmation State
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [deleteType, setDeleteType] = useState<"folder" | "subject" | null>(null)
  const [deleteTargetId, setDeleteTargetId] = useState("") // Folder ID or Folder ID for subject deletion
  const [deleteTargetName, setDeleteTargetName] = useState("") // Name of folder or subject

  // Add Folder State
  const [addFolderDialogOpen, setAddFolderDialogOpen] = useState(false)
  const [newFolderName, setNewFolderName] = useState("")

  // Material Preview State
  const [previewMaterial, setPreviewMaterial] = useState<Material | null>(null)
  const [previewContent, setPreviewContent] = useState("")
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)

  // Filter materials for search
  const searchResults = materials.filter((m: Material) => {
    return m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.subject.toLowerCase().includes(searchQuery.toLowerCase())
  })

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = () => {
    setIsDragging(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const files = Array.from(e.dataTransfer.files)
    setSelectedFiles(files)
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setSelectedFiles(Array.from(e.target.files))
    }
  }

  const handleUpload = async () => {
    if (selectedFiles.length === 0 || !uploadSubject || !uploadFolderId) return

    setIsGenerating(true)
    setGenerateProgress(0)

    try {
      let combinedText = ""
      const fileCount = selectedFiles.length

      for (let i = 0; i < fileCount; i++) {
        setGenerateStatus(`正在提取文件内容 (${i + 1}/${fileCount})...`)
        const text = await extractText(selectedFiles[i])
        if (text) {
          combinedText += `\n--- 文件: ${selectedFiles[i].name} ---\n${text}\n`
        }
        setGenerateProgress(Math.floor(((i + 1) / fileCount) * 100))
      }

      if (!combinedText.trim()) {
        throw new Error("无法从选定文件中提取到任何有效文本。")
      }

      setIsUploadOpen(false)

      const firstFileName = selectedFiles[0].name
      const newMaterialId = Date.now().toString()
      const newMaterial: Material = {
        id: newMaterialId,
        name: fileCount > 1 ? `${firstFileName} 等 ${fileCount} 个文件` : firstFileName,
        subject: uploadSubject,
        type: (firstFileName.split('.').pop() || "txt") as any,
        size: formatFileSize(selectedFiles.reduce((acc, f) => acc + f.size, 0)),
        uploadTime: new Date().toISOString().split('T')[0],
        questionsGenerated: 0,
        status: "pending",
        folderId: uploadFolderId
      }

      // 存储合并后的内容
      try {
        localStorage.setItem(`material_content_${newMaterial.id}`, combinedText)
      } catch (e) {
        console.error("Storage quota exceeded", e)
        alert("资料内容过多，本地缓存受限。建议分批上传或缩减文件大小。")
      }

      addMaterial(newMaterial)
      setSelectedFiles([])
      setUploadSubject("")
      setUploadFolderId("")
      setIsCustomSubject(false)

    } catch (e: any) {
      console.error("Upload failed:", e)
      alert(`上传失败: ${e.message}`)
    } finally {
      setIsGenerating(false)
    }
  }

  // 平滑进度条动画
  useEffect(() => {
    if (isGenerating) {
      const timer = setInterval(() => {
        setDisplayProgress(prev => {
          if (prev < targetProgress) {
            const diff = targetProgress - prev
            const step = Math.max(0.1, diff * 0.1)
            return Math.min(targetProgress, prev + step)
          }
          return prev
        })
      }, 50)
      return () => clearInterval(timer)
    } else {
      // 停止生成后，保持 displayProgress 直到重置
    }
  }, [isGenerating, targetProgress])

  const handleAIGenerate = async () => {
    if (!selectedMaterial) return

    setIsGenerating(true)
    setGenerateProgress(0)
    setTargetProgress(0)
    setDisplayProgress(0)
    setGenerateStatus("正在连接 AI 服务...")

    try {
      const totalRequested = Object.values(questionCounts).reduce((a, b) => a + b, 0)
      if (totalRequested === 0) {
        throw new Error("请至少选择一个题目类型")
      }

      const fileContent = localStorage.getItem(`material_content_${selectedMaterial.id}`) || ""

      if (!fileContent || fileContent.length < 10) {
        throw new Error("找不到该资料的文本内容，或者内容过少。请尝试重新上传资料。")
      }

      setTargetProgress(5)
      setGenerateStatus("正在初始化命题任务...")

      const controller = new AbortController()
      setAbortController(controller)

      let allQuestions: any[] = []
      let currentCounts = { ...questionCounts }
      const totalNeeded = Object.values(questionCounts).reduce((a, b) => a + Number(b), 0)
      let retryCount = 0
      const MAX_RETRIES = 5 // 增加重试次数上限
      let noProgressRetries = 0 // 记录没有任何新题目产出的重试次数

      while (retryCount < MAX_RETRIES) {
        const currentBatchNeeded = Object.values(currentCounts).reduce((a: number, b: any) => a + Number(b), 0)
        if (currentBatchNeeded <= 0) break

        if (retryCount > 0) {
          setGenerateStatus(`正在进行第 ${retryCount} 次补全 (还差 ${currentBatchNeeded} 题)...`)
          // 给一点冷却时间，并允许用户打断
          await new Promise(resolve => setTimeout(resolve, 1000))
        }

        if (controller.signal.aborted) break

        const response = await fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            subject: selectedMaterial.subject,
            materialName: selectedMaterial.name,
            counts: currentCounts,
            fileContent: fileContent,
            startOffset: allQuestions.length,
            totalCount: totalNeeded
          }),
          signal: controller.signal
        })


        if (!response.ok) {
          const errData = await response.json().catch(() => ({}))
          throw new Error(errData.error || `服务器错误: ${response.status}`)
        }

        const reader = response.body?.getReader()
        if (!reader) throw new Error("无法读取生成流")

        const decoder = new TextDecoder()
        let accumulatedText = ""
        let done = false
        let buffer = ""

        while (!done) {
          // 加入单次任务超时保护 (120秒)
          const streamTimeout = setTimeout(() => {
            if (!done) {
              console.error("Stream reading timed out after 120s");
              done = true;
            }
          }, 120000);

          let value, readerDone;
          try {
            const result = await reader.read()
            value = result.value
            readerDone = result.done
          } catch (e) {
            console.error("Stream read error:", e);
            done = true;
            break;
          } finally {
            clearTimeout(streamTimeout);
          }

          done = readerDone
          if (value) {
            buffer += decoder.decode(value, { stream: true })
            const lines = buffer.split('\n')

            // 重要：保留最后一行，除非流已结束
            if (!done) {
              buffer = lines.pop() || ""
            } else {
              buffer = "" // 流结束了，lines包含了所有行
            }

            for (const line of lines) {
              const trimmed = line.trim()
              if (!trimmed || !trimmed.startsWith('data:')) continue
              const jsonStr = trimmed.substring(5).trim()
              if (jsonStr === '[DONE]') continue

              try {
                const data = JSON.parse(jsonStr)

                // 处理后端回传的显式错误
                if (data.error) {
                  throw new Error(data.error)
                }

                const delta = data.choices?.[0]?.delta?.content || ""
                if (delta) {
                  accumulatedText += delta
                  // 进度匹配增加对“题型”的支持
                  const progressMatch = accumulatedText.match(/\[?\s*(\d+)\s*[\/／]\s*(\d+)\s*\]?/g)
                  if (progressMatch) {
                    const lastMatch = progressMatch[progressMatch.length - 1]
                    const nums = lastMatch.match(/\d+/g)
                    if (nums && nums.length >= 2) {
                      const currentNum = parseInt(nums[0])
                      setGenerateStatus(`正在生成第 ${currentNum}/${totalNeeded} 题...`)
                      setTargetProgress(Math.floor((currentNum / totalNeeded) * 95))
                    }
                  }
                }
              } catch (e) { }
            }
          }
        }

        // 兜底处理：如果流结束了 buffer 里还有东西（通常是 JSON 解析失败或者 SSE 格式异常）
        if (buffer.trim().startsWith('data:')) {
          const jsonStr = buffer.trim().substring(5).trim();
          try {
            const data = JSON.parse(jsonStr);
            const delta = data.choices?.[0]?.delta?.content || "";
            if (delta) accumulatedText += delta;
          } catch (e) { }
        }

        // 等待一小会儿确保解析完整
        await new Promise(resolve => setTimeout(resolve, 500))

        const newQuestions = parseAIQuestions(accumulatedText)
        console.log(`[AI Loop ${retryCount}] Processed length: ${accumulatedText.length}, Parsed questions: ${newQuestions.length}`)

        if (newQuestions.length > 0) {
          // 更新剩余需求并精准添加
          let addedInThisBatch = 0
          for (const q of newQuestions) {
            const typeKey = q.type as keyof typeof currentCounts
            if (currentCounts[typeKey] !== undefined && currentCounts[typeKey] > 0) {
              allQuestions.push(q)
              currentCounts[typeKey]--
              addedInThisBatch++
            }
          }

          // 如果这次虽然有题但是对于我们需求的题型没有贡献，也算作无进展
          if (addedInThisBatch === 0) {
            console.warn(`[AI Loop ${retryCount}] Got questions but none matched needed types or quota full.`)
            noProgressRetries++
          } else {
            console.log(`[AI Loop ${retryCount}] Added ${addedInThisBatch} questions. Remaining:`, currentCounts)
            noProgressRetries = 0 // 重置计数
          }
        } else {
          console.warn(`[AI Loop ${retryCount}] No questions parsed. Raw sample:`, accumulatedText.substring(0, 500))
          noProgressRetries++
        }

        // 如果连续三次没有实质进展，强行停止，避免死循环浪费额度
        if (noProgressRetries >= 3) {
          console.error(`[AI Loop] Too many no-progress attempts (${noProgressRetries}). Breaking loop.`)
          break
        }

        retryCount++
      }

      setAbortController(null)


      setGenerateStatus("正在整理全部题目...")
      setTargetProgress(98)
      await new Promise(resolve => setTimeout(resolve, 500))

      if (allQuestions.length > 0) {
        // 如果最终还是不够，可能需要提示用户
        if (allQuestions.length < totalNeeded) {
          alert(`生成完成，但由于AI限制，仅生成了 ${allQuestions.length}/${totalNeeded} 道题目。`)
        }

        // 按题型顺序排序，确保同类型题目聚集在一起
        const typeOrder = ['single', 'multiple', 'judge', 'fill', 'short', 'comprehensive']
        allQuestions.sort((a, b) => {
          const orderA = typeOrder.indexOf(a.type)
          const orderB = typeOrder.indexOf(b.type)
          // 如果类型不在列表中，放到最后
          return (orderA === -1 ? 999 : orderA) - (orderB === -1 ? 999 : orderB)
        })

        console.log(`[Questions] Sorted ${allQuestions.length} questions by type:`,
          allQuestions.reduce((acc: any, q) => {
            acc[q.type] = (acc[q.type] || 0) + 1
            return acc
          }, {})
        )

        localStorage.setItem(`questions_${selectedMaterial.id}`, JSON.stringify(allQuestions))

        updateMaterialStatus(selectedMaterial.id, {
          status: "completed",
          questionsGenerated: allQuestions.length
        })

        // --- 核心改动：同步生成统一题库条目 ---
        const newBank: any = {
          id: `bank_${selectedMaterial.id}`, // 使用关联ID确保一致性
          name: selectedMaterial.name.replace(/\.[^/.]+$/, "") + " (AI生成)",
          subject: selectedMaterial.subject,
          questionCount: allQuestions.length,
          createdAt: new Date().toISOString().split('T')[0],
          status: "published",
          themeId: "all", // 兼容旧字段
          materialId: selectedMaterial.id,
          folderId: selectedMaterial.folderId
        }
        addQuestionBank(newBank)
        // ------------------------------------

        setTargetProgress(100)
        setGenerateStatus("生成成功！已同步至题库...")

        await new Promise(resolve => setTimeout(resolve, 800))
        setIsAIGenerateOpen(false)
        setSelectedMaterial(null)
      } else {
        throw new Error("未能成功解析出任何题目。")
      }

    } catch (error: any) {
      console.error("[AI Generate] Failed:", error)
      alert(`生成出错: ${error.message}`)
    } finally {
      setIsGenerating(false)
      setAbortController(null)
    }
  }

  // 停止生成
  const handleStopGeneration = () => {
    if (abortController) {
      abortController.abort()
      setAbortController(null)
      setIsGenerating(false)
      setGenerateStatus("用户已中止生成任务")
    }
  }

  // 前端辅助解析函数 (逻辑尽量与后端保持一致)
  const parseAIQuestions = (raw: string) => {
    const questions: any[] = []

    // 1. 预处理：更宽容的分割逻辑
    // 匹配题目开始标记，支持：类型、题型、以及中括号包裹的进度
    const markedRaw = raw.replace(/([\*_]*\s*(?:\[?\s*\d+[\/／.]\d+\s*\]?|\d+\s*[\.:])?\s*[\*_]*\s*(?:类型|题型)[：:])/g, '###SPLIT###$1')
    const blocks = markedRaw.split('###SPLIT###')

    console.log(`[Parse Debug] Total split blocks: ${blocks.length}`)

    for (let i = 0; i < blocks.length; i++) {
      const block = blocks[i]
      if (block.trim().length < 10) continue

      // 提取类型 - 增加对“题型”的支持，并增强容错性
      const typeMatch = block.match(/(?:类型|题型)[：:]\s*[\*_]*\s*(单选题|多选题|判断题|填空题|简答题|综合题)/)
      if (!typeMatch) {
        // console.log(`[Parse Debug] Block ${i} skipped: No type match. Text start: ${block.substring(0, 50)}`)
        continue
      }

      const typeMap: any = {
        '单选题': 'single', '多选题': 'multiple', '判断题': 'judge',
        '填空题': 'fill', '简答题': 'short', '综合题': 'comprehensive'
      }
      const type = typeMap[typeMatch[1].trim()] || 'single'

      // 提取题目内容
      // 策略：从“题目：”后面开始，直到遇到“A.”或“答案：”或“解析：”
      let content = ""
      const contentMatch = block.match(/题目[：:]\s*([\s\S]+?)(?=\s*[A-F][\.。、\s：:]|答案[：:]|解析[：:]|$)/)

      if (contentMatch) {
        content = contentMatch[1].trim()
      } else {
        // 兜底：如果没写“题目：”，尝试取类型行之后的第一段
        const lines = block.split('\n')
        // 第一行通常是类型，第二行可能是题目
        const potentialContent = lines.slice(1).join('\n')
        content = potentialContent.split(/答案[：:]|A[\.。、]/)[0]
      }

      content = content.replace(/^题目[：:]\s*/, '').trim()
        .replace(/\n/g, ' ')
        .replace(/\s+/g, ' ')

      if (content.length < 3) {
        console.log(`[Parse Debug] Block ${i} skipped: Content len ${content.length}`)
        continue
      }

      // 提取选项
      const options: any[] = []
      const optRegex = /([A-F])[\.。、\s：:]\s*([\s\S]+?)(?=\s*[A-F][\.。、\s：:]|答案[：:]|解析[：:]|$)/g
      let optMatch
      while ((optMatch = optRegex.exec(block)) !== null) {
        const char = optMatch[1].toUpperCase()
        const val = optMatch[2].trim().replace(/\n/g, ' ')
        // 防御：防止把解析内容当作选项
        if (val.startsWith('解析') || val.startsWith('根据')) continue
        options.push(`${char}. ${val}`)
      }

      // 提取答案 - 根据题型使用不同的解析策略
      let answer = ''

      if (type === 'single' || type === 'multiple') {
        // 选择题：提取字母答案
        const ansMatch = block.match(/答案[：:]\s*([A-Fa-f\s,，|]+)/)
        if (ansMatch) {
          const letters = ansMatch[1].match(/[A-F]/gi)
          answer = letters ? letters.join(',').toUpperCase() : ''
        }
      } else if (type === 'judge') {
        // 判断题：提取对/错
        const judgeMatch = block.match(/答案[：:]\s*(对|错|正确|错误|√|×|true|false)/i)
        if (judgeMatch) {
          const val = judgeMatch[1].toLowerCase()
          if (val === 'true' || val === '正确' || val === '√') {
            answer = '对'
          } else if (val === 'false' || val === '错误' || val === '×') {
            answer = '错'
          } else {
            answer = judgeMatch[1]
          }
        }
      } else {
        // 填空题/简答题/综合题：提取完整文本答案（不只是字母）
        const textMatch = block.match(/答案[：:]\s*([\s\S]+?)(?=解析[：:]|$)/)
        if (textMatch) {
          answer = textMatch[1].trim()
            .replace(/\n/g, ' ')
            .replace(/\s+/g, ' ')
            .substring(0, 2000) // 限制长度
        }
      }

      // 提取解析
      let analysis = ''
      const anaMatch = block.match(/解析[：:]\s*([\s\S]+?)(?=$|\[?\d+[\/.]\d+\]?\s*类型[：:])/)
      if (anaMatch) {
        analysis = anaMatch[1].trim().replace(/\n/g, ' ').substring(0, 1000)
      } else {
        // 尝试从最后提取
        const parts = block.split(/解析[：:]/)
        if (parts.length > 1) {
          analysis = parts[parts.length - 1].trim().replace(/\n/g, ' ').substring(0, 1000)
        }
      }

      questions.push({
        type,
        content,
        options,
        answer: answer || (type === 'judge' ? '对' : '未提供'),
        analysis: analysis || '暂无解析'
      })

    }
    return questions
  }

  const openAIGenerate = (material: Material) => {
    setSelectedMaterial(material)
    setIsAIGenerateOpen(true)
  }

  const openRename = (type: "folder" | "subject" | "material", idOrName: string) => {
    setRenameType(type)
    setRenameTargetId(idOrName)
    if (type === 'folder') {
      const folder = folders.find(f => f.id === idOrName)
      setRenameNewName(folder ? folder.name : "")
    } else if (type === 'material') {
      const material = materials.find(m => m.id === idOrName)
      setRenameNewName(material ? material.name : "")
    } else {
      setRenameNewName(idOrName)
    }
    setRenameDialogOpen(true)
  }

  const handleRenameSubmit = () => {
    if (!renameNewName.trim()) return

    if (renameType === "folder") {
      renameFolder(renameTargetId, renameNewName.trim())
    } else if (renameType === "subject") {
      renameSubject(renameTargetId, renameNewName.trim())
    } else if (renameType === "material") {
      renameMaterial(renameTargetId, renameNewName.trim())
    }
    setRenameDialogOpen(false)
  }

  const handleAddFolder = () => {
    if (!newFolderName.trim()) return
    addFolder(newFolderName.trim())
    setNewFolderName("")
    setAddFolderDialogOpen(false)
  }

  const openDeleteConfirm = (type: "folder" | "subject", id: string, name?: string) => {
    setDeleteType(type)
    setDeleteTargetId(id)
    setDeleteTargetName(name || "")
    setDeleteConfirmOpen(true)
  }

  const handleDeleteConfirm = () => {
    if (deleteType === 'folder') {
      deleteFolder(deleteTargetId)
    } else if (deleteType === 'subject') {
      // For subject deletion, deleteTargetId is folderId, deleteTargetName is subjectName
      deleteSubject(deleteTargetId, deleteTargetName)
    }
    setDeleteConfirmOpen(false)
  }

  // 打开资料预览
  const openMaterialPreview = (material: Material) => {
    const content = localStorage.getItem(`material_content_${material.id}`) || ""
    if (!content) {
      alert("暂无资料内容可预览。请重新上传该资料。")
      return
    }
    setPreviewMaterial(material)
    setPreviewContent(content)
    setIsPreviewOpen(true)
  }


  if (!initialized) return null

  // Helper to render a list of materials, grouped by Subject
  const renderFolderContent = (folderId: string) => {
    const folderMaterials = materials.filter(m => m.folderId === folderId)

    if (folderMaterials.length === 0) {
      return (
        <div className="text-center py-6 text-muted-foreground text-sm">
          文件夹为空
        </div>
      )
    }

    // Group materials by subject
    const groupedMaterials: { [key: string]: Material[] } = {}
    folderMaterials.forEach(m => {
      if (!groupedMaterials[m.subject]) {
        groupedMaterials[m.subject] = []
      }
      groupedMaterials[m.subject].push(m)
    })

    return (
      <div className="space-y-4 pl-2">
        {Object.keys(groupedMaterials).map(subjectName => (
          <div key={subjectName} className="space-y-2">
            {/* Subject Header (Level 2) */}
            <div className="flex items-center gap-2 group">
              <div className="flex items-center gap-2 font-medium text-foreground/80 text-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-primary/70" />
                {subjectName}
                <span className="text-xs text-muted-foreground">({groupedMaterials[subjectName].length})</span>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 shrink-0 text-muted-foreground"
                    aria-label="科目选项"
                  >
                    <MoreVertical className="w-3.5 h-3.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => openRename("subject", subjectName)}>
                    <Edit2 className="w-4 h-4 mr-2" />
                    重命名
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    onClick={() => openDeleteConfirm("subject", folderId, subjectName)}
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    删除科目
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {/* Material List (Level 3) */}
            <div className="space-y-3 pl-3.5 border-l border-border/50 ml-0.5">
              {groupedMaterials[subjectName].map(material => (
                <div
                  key={material.id}
                  className="bg-card rounded-xl border border-border p-3 active:scale-[0.99] transition-transform"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 bg-secondary rounded-lg flex items-center justify-center shrink-0">
                      {getFileIcon(material.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <button
                          onClick={() => openMaterialPreview(material)}
                          className="font-medium text-foreground text-sm leading-tight truncate pr-2 text-left hover:text-primary transition-colors cursor-pointer"
                        >
                          {material.name}
                        </button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0 -mt-1 -mr-2" aria-label="资料选项">
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => openRename("material", material.id)}>
                              <Edit2 className="w-4 h-4 mr-2" />
                              重命名
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive focus:text-destructive"
                              onClick={() => deleteMaterial(material.id)}
                            >
                              <Trash2 className="w-4 h-4 mr-2" />
                              删除资料
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
                        <span className="shrink-0">{material.size}</span>
                        <span className="flex items-center gap-0.5 shrink-0">
                          <Clock className="w-3 h-3" />
                          {material.uploadTime}
                        </span>
                      </div>

                      {/* Status & Actions */}
                      {material.status === "processing" ? (
                        <div className="flex items-center gap-2 text-chart-3">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span className="text-xs font-medium">正在分析...</span>
                        </div>
                      ) : material.status === "completed" ? (
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-chart-2 min-w-0">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span className="text-xs font-medium truncate">已生成 {material.questionsGenerated} 题</span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 text-xs text-muted-foreground hover:text-primary"
                              onClick={() => openAIGenerate(material)}
                            >
                              <RotateCw className="w-3.5 h-3.5 mr-1" />
                              重新生成
                            </Button>
                            <Link href={`/quiz?subject=${encodeURIComponent(material.subject)}&materialId=${material.id}&from=library`}>
                              <Button size="sm" className="h-7 text-xs bg-primary hover:bg-primary/90">
                                <BookOpen className="w-3.5 h-3.5 mr-1" />
                                刷题
                              </Button>
                            </Link>
                          </div>
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openAIGenerate(material)}
                          className="h-7 text-xs w-full bg-transparent"
                        >
                          <Brain className="w-3.5 h-3.5 mr-1" />
                          AI 生成题库
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    )
  }

  // Flat Search Results Renderer
  const renderSearchResults = (list: Material[]) => {
    // Reuse grouped logic or just flat list? Flat list for search is usually better.
    return (
      <div className="space-y-3">
        {list.map(material => (
          <div
            key={material.id}
            className="bg-card rounded-xl border border-border p-4"
          >
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 bg-secondary rounded-xl flex items-center justify-center shrink-0">
                {getFileIcon(material.type)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h3 className="font-medium text-foreground text-sm leading-tight truncate pr-2">
                    {material.name}
                  </h3>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
                  <span className="bg-secondary px-1.5 py-0.5 rounded truncate max-w-[80px]">
                    {material.subject}
                  </span>
                  {/* ... other material details ... */}
                </div>
                <div className="flex gap-2">
                  <Link href={`/quiz?subject=${encodeURIComponent(material.subject)}&materialId=${material.id}&from=library`}>
                    <Button size="sm" variant="outline" className="h-7 text-xs">前往题目</Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background flex flex-col h-screen overflow-hidden">
      {/* Header */}
      <header className="bg-card border-b border-border px-4 py-3 flex items-center gap-3 shrink-0 z-50">
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9 shrink-0"
          onClick={() => router.push('/')}
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="flex-1 min-w-0">
          <h1 className="text-lg font-semibold text-foreground">资料库</h1>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={() => setAddFolderDialogOpen(true)}
          className="h-9 mr-2"
        >
          <Plus className="w-4 h-4 mr-1.5" />
          新建文件夹
        </Button>
        <Button
          size="sm"
          onClick={() => {
            if (!uploadFolderId && folders.length > 0) {
              setUploadFolderId(folders[0].id)
            }
            setIsUploadOpen(true)
          }}
          className="bg-primary hover:bg-primary/90 h-9"
        >
          <Upload className="w-4 h-4 mr-1.5" />
          上传
        </Button>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-4 pb-24">
        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜索资料或题库..."
            className="pl-10 h-11 rounded-xl bg-card"
            aria-label="搜索"
          />
        </div>

        {searchQuery ? (
          <div>
            <div className="mb-3 flex items-center gap-2 text-sm text-muted-foreground">
              <Search className="w-4 h-4" />
              <span>搜索结果 ({searchResults.length})</span>
            </div>
            {renderSearchResults(searchResults)}
          </div>
        ) : (











          <Accordion type="multiple" defaultValue={["all"]} className="space-y-4">
            {folders.map(folder => (
              <AccordionItem key={folder.id} value={folder.id} className="border-b-0">
                <AccordionTrigger className="hover:no-underline py-2 px-1 group">
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <FolderOpen className="w-5 h-5 text-primary shrink-0" />
                    <span className="font-medium text-foreground text-base truncate">{folder.name}</span>
                    <span className="text-xs text-muted-foreground bg-secondary px-2 py-0.5 rounded-full shrink-0">
                      {folder.count}
                    </span>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <div
                          className="ml-auto mr-4 p-1.5 rounded-md hover:bg-secondary cursor-pointer"
                          onClick={(e) => e.stopPropagation()}
                          role="button"
                          aria-label="文件夹选项"
                        >
                          <MoreVertical className="w-4 h-4 text-muted-foreground" />
                        </div>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={(e) => {
                          e.stopPropagation()
                          openRename("folder", folder.id)
                        }}>
                          <Edit2 className="w-4 h-4 mr-2" />
                          重命名
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onClick={(e) => {
                            e.stopPropagation()
                            openDeleteConfirm("folder", folder.id)
                          }}
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          删除文件夹
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pt-2 pb-4">
                  {/* Level 2 & 3: Subjects & Materials */}
                  {renderFolderContent(folder.id)}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>

        )}
      </main>

      {/* Upload Sheet */}
      <Sheet open={isUploadOpen} onOpenChange={setIsUploadOpen}>
        <SheetContent side="bottom" className="h-[85vh] rounded-t-3xl px-4">
          <SheetHeader className="text-left pb-4">
            <SheetTitle className="flex items-center gap-2">
              <Upload className="w-5 h-5 text-primary" />
              上传课程资料
            </SheetTitle>
            <SheetDescription>
              上传 PDF、Word、PPT 等课程资料
            </SheetDescription>
          </SheetHeader>

          {!isGenerating ? (
            <div className="space-y-4">
              {/* Folder Select */}
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">
                  存储位置
                </label>
                <Select value={uploadFolderId} onValueChange={setUploadFolderId}>
                  <SelectTrigger className="h-12 rounded-xl">
                    <SelectValue placeholder="选择文件夹" />
                  </SelectTrigger>
                  <SelectContent>
                    {folders.map(folder => (
                      <SelectItem key={folder.id} value={folder.id}>
                        {folder.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Subject Select */}
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">
                  所属科目
                </label>
                {!isCustomSubject ? (
                  <Select
                    value={uploadSubject}
                    onValueChange={(val) => {
                      if (val === "_custom") {
                        setIsCustomSubject(true)
                        setUploadSubject("")
                      } else {
                        setUploadSubject(val)
                      }
                    }}
                  >
                    <SelectTrigger className="h-12 rounded-xl">
                      <SelectValue placeholder="选择科目" />
                    </SelectTrigger>
                    <SelectContent>
                      {subjects.map(subject => (
                        <SelectItem key={subject} value={subject}>
                          {subject}
                        </SelectItem>
                      ))}
                      <SelectItem value="_custom" className="font-medium text-primary">
                        + 新建科目
                      </SelectItem>
                    </SelectContent>
                  </Select>
                ) : (
                  <div className="flex gap-2">
                    <Input
                      value={uploadSubject}
                      onChange={(e) => setUploadSubject(e.target.value)}
                      placeholder="输入科目名称"
                      className="h-12 rounded-xl flex-1"
                      autoFocus
                    />
                    <Button
                      variant="outline"
                      className="h-12 px-4 rounded-xl"
                      onClick={() => {
                        setIsCustomSubject(false)
                        setUploadSubject("")
                      }}
                    >
                      取消
                    </Button>
                  </div>
                )}
              </div>

              {/* Upload Area */}
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all ${isDragging
                  ? "border-primary bg-primary/5"
                  : "border-border"
                  }`}
              >
                {selectedFiles.length > 0 ? (
                  <div className="space-y-3">
                    {selectedFiles.map((file: File, index: number) => (
                      <div
                        key={index}
                        className="flex items-center gap-3 p-3 bg-secondary rounded-xl"
                      >
                        <FileText className="w-5 h-5 text-primary shrink-0" />
                        <span className="text-sm font-medium text-foreground flex-1 text-left truncate">
                          {file.name}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 shrink-0"
                          onClick={() => setSelectedFiles([])}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <>
                    <Upload className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                    <p className="text-foreground font-medium mb-1">
                      点击或拖拽上传
                    </p>
                    <p className="text-sm text-muted-foreground mb-4">
                      支持 PDF、Word、PPT、TXT，最大 20MB
                    </p>
                    <label>
                      <input
                        type="file"
                        className="hidden"
                        accept=".pdf,.doc,.docx,.ppt,.pptx,.txt"
                        onChange={handleFileSelect}
                      />
                      <Button variant="outline" className="cursor-pointer bg-transparent" asChild>
                        <span>选择文件</span>
                      </Button>
                    </label>
                  </>
                )}
              </div>

              <Button
                onClick={handleUpload}
                disabled={selectedFiles.length === 0 || !uploadSubject || !uploadFolderId}
                className="w-full h-12 rounded-xl bg-primary hover:bg-primary/90 text-base"
              >
                <Upload className="w-4 h-4 mr-2" />
                上传资料
              </Button>
            </div>
          ) : (
            <div className="py-12 space-y-4">
              <div className="flex items-center justify-center">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center">
                  <Upload className="w-8 h-8 text-primary animate-pulse" />
                </div>
              </div>
              <div className="text-center">
                <p className="font-medium text-foreground mb-1">正在上传...</p>
                <p className="text-sm text-muted-foreground">
                  请稍候
                </p>
              </div>
              <Progress value={generateProgress} className="h-2" />
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* AI Generate Sheet */}
      <Sheet open={isAIGenerateOpen} onOpenChange={setIsAIGenerateOpen}>
        <SheetContent side="bottom" className="h-[70vh] rounded-t-3xl px-4">
          <SheetHeader className="text-left pb-4">
            <SheetTitle className="flex items-center gap-2">
              <Brain className="w-5 h-5 text-primary" />
              AI 生成题库
            </SheetTitle>
            <SheetDescription>
              根据「{selectedMaterial?.name}」自动生成练习题
            </SheetDescription>
          </SheetHeader>

          {!isGenerating ? (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                {[
                  { id: "single", label: "单选题" },
                  { id: "multiple", label: "多选题" },
                  { id: "judge", label: "判断题" },
                  { id: "fill", label: "填空题" },
                  { id: "short", label: "简答题" },
                  { id: "comprehensive", label: "综合题" },
                ].map((type) => (
                  <div key={type.id} className="space-y-2">
                    <label className="text-sm font-medium text-foreground flex items-center justify-between">
                      {type.label}
                      <span className="text-xs text-muted-foreground">数量</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-9 w-9 shrink-0 select-none"
                        onClick={() => setQuestionCounts(prev => ({
                          ...prev,
                          [type.id]: Math.max(0, prev[type.id as keyof typeof questionCounts] - 1)
                        }))}
                        onMouseDown={(e) => {
                          const timer = { id: null as any, count: 0 }
                          const tick = () => {
                            timer.count++
                            setQuestionCounts(prev => ({
                              ...prev,
                              [type.id]: Math.max(0, prev[type.id as keyof typeof questionCounts] - (timer.count > 5 ? 5 : 1))
                            }))
                            timer.id = setTimeout(tick, timer.count > 10 ? 50 : 150)
                          }
                          timer.id = setTimeout(tick, 400)
                          const cleanup = () => {
                            clearTimeout(timer.id)
                            window.removeEventListener('mouseup', cleanup)
                            window.removeEventListener('mouseleave', cleanup)
                          }
                          window.addEventListener('mouseup', cleanup)
                          window.addEventListener('mouseleave', cleanup)
                        }}
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </Button>
                      <Input
                        type="number"
                        min={0}
                        max={50}
                        value={questionCounts[type.id as keyof typeof questionCounts] || ''}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => {
                          const rawValue = e.target.value
                          if (rawValue === '') {
                            setQuestionCounts(prev => ({ ...prev, [type.id]: 0 }))
                            return
                          }
                          const val = parseInt(rawValue, 10)
                          if (!isNaN(val)) {
                            setQuestionCounts(prev => ({
                              ...prev,
                              [type.id]: Math.min(50, Math.max(0, val))
                            }))
                          }
                        }}
                        className="h-9 text-center appearance-none [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-9 w-9 shrink-0 select-none"
                        onClick={() => setQuestionCounts(prev => ({
                          ...prev,
                          [type.id]: Math.min(50, prev[type.id as keyof typeof questionCounts] + 1)
                        }))}
                        onMouseDown={(e) => {
                          const timer = { id: null as any, count: 0 }
                          const tick = () => {
                            timer.count++
                            setQuestionCounts(prev => ({
                              ...prev,
                              [type.id]: Math.min(50, prev[type.id as keyof typeof questionCounts] + (timer.count > 5 ? 5 : 1))
                            }))
                            timer.id = setTimeout(tick, timer.count > 10 ? 50 : 150)
                          }
                          timer.id = setTimeout(tick, 400)
                          const cleanup = () => {
                            clearTimeout(timer.id)
                            window.removeEventListener('mouseup', cleanup)
                            window.removeEventListener('mouseleave', cleanup)
                          }
                          window.addEventListener('mouseup', cleanup)
                          window.addEventListener('mouseleave', cleanup)
                        }}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-xl bg-secondary/50 p-4 flex items-center justify-between">
                <span className="text-sm font-medium text-muted-foreground">预计生成总数</span>
                <span className="text-xl font-bold text-primary">
                  {Object.values(questionCounts).reduce((a, b) => a + b, 0)}
                  <span className="text-sm font-normal text-muted-foreground ml-1">题</span>
                </span>
              </div>

              <Button
                onClick={handleAIGenerate}
                disabled={Object.values(questionCounts).reduce((a, b) => a + b, 0) === 0}
                className="w-full h-12 rounded-xl bg-primary hover:bg-primary/90 text-base"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                开始生成
              </Button>
            </div>
          ) : (
            <div className="py-12 space-y-4">
              <div className="flex items-center justify-center">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center">
                  <Sparkles className="w-8 h-8 text-primary animate-pulse" />
                </div>
              </div>
              <div className="text-center">
                <p className="font-medium text-foreground mb-1">
                  {generateStatus || "AI 正在生成题目..."}
                </p>
                <p className="text-sm text-muted-foreground">
                  {displayProgress < 30 ? "分析资料内容，提取知识点" :
                    displayProgress < 70 ? "精心设计题目与选项" : "正在进行最后的格式校验"}
                </p>
              </div>
              <Progress value={displayProgress} className="h-2" />
              <p className="text-xs text-muted-foreground text-center">
                {Math.round(displayProgress)}% 已完成
              </p>

              <div className="pt-4 px-8">
                <Button
                  variant="outline"
                  className="w-full text-destructive border-destructive hover:bg-destructive hover:text-white"
                  onClick={handleStopGeneration}
                >
                  <X className="w-4 h-4 mr-2" />
                  停止生成
                </Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Rename Dialog */}
      <Dialog open={renameDialogOpen} onOpenChange={setRenameDialogOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>重命名{renameType === "folder" ? "文件夹" : renameType === "material" ? "资料" : "科目"}</DialogTitle>
            <DialogDescription>
              请输入新的名称
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center space-x-2">
            <div className="grid flex-1 gap-2">
              <Input
                value={renameNewName}
                onChange={(e) => setRenameNewName(e.target.value)}
                placeholder="名称"
              />
            </div>
          </div>
          <DialogFooter className="sm:justify-end">
            <Button variant="outline" onClick={() => setRenameDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleRenameSubmit} disabled={!renameNewName.trim()}>
              确认
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Folder Dialog */}
      <Dialog open={addFolderDialogOpen} onOpenChange={setAddFolderDialogOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>新建文件夹</DialogTitle>
            <DialogDescription>
              请输入文件夹名称
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center space-x-2">
            <div className="grid flex-1 gap-2">
              <Input
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="文件夹名称"
              />
            </div>
          </div>
          <DialogFooter className="sm:justify-end">
            <Button variant="outline" onClick={() => setAddFolderDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleAddFolder} disabled={!newFolderName.trim()}>
              确认
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-destructive flex items-center gap-2">
              <AlertCircle className="w-5 h-5" />
              删除确认
            </DialogTitle>
            <DialogDescription>
              {deleteType === 'folder'
                ? "确定要删除此文件夹吗？文件夹内的所有资料也将被删除且无法恢复。"
                : "确定要删除此科目吗？该科目下的所有资料将被删除且无法恢复。"
              }
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="sm:justify-end">
            <Button variant="outline" onClick={() => setDeleteConfirmOpen(false)}>
              取消
            </Button>
            <Button variant="destructive" onClick={handleDeleteConfirm}>
              确认删除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Material Preview Dialog */}
      <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] rounded-2xl flex flex-col">
          <DialogHeader className="shrink-0">
            <DialogTitle className="flex items-center gap-2">
              {previewMaterial && getFileIcon(previewMaterial.type)}
              <span className="truncate">{previewMaterial?.name}</span>
            </DialogTitle>
            <DialogDescription className="flex items-center gap-4 text-xs">
              <span>{previewMaterial?.size}</span>
              <span>上传于 {previewMaterial?.uploadTime}</span>
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto border rounded-xl p-4 bg-secondary/30 text-sm leading-relaxed whitespace-pre-wrap">
            {previewContent || "暂无内容"}
          </div>
          <DialogFooter className="shrink-0 pt-4">
            <Button variant="outline" onClick={() => setIsPreviewOpen(false)}>关闭</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bottom Navigation */}
      <MobileNav />
    </div>
  )
}
