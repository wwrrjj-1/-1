import { useState, useEffect } from "react"

export interface Material {
    id: string
    name: string
    subject: string
    type: "pdf" | "word" | "ppt" | "txt"
    size: string
    uploadTime: string
    questionsGenerated: number
    status: "processing" | "completed" | "pending"
    folderId: string
}

export interface Folder {
    id: string
    name: string
    count: number
}

export interface QuestionBank {
    id: string
    name: string
    subject: string
    questionCount: number
    createdAt: string
    status: "draft" | "published"
    themeId: string // 为兼容旧数据保留
    materialId?: string // 关联的资料ID
    folderId?: string   // 关联的文件夹ID
}

const DEFAULT_SUBJECTS = [
    "高等数学", "线性代数", "概率论", "大学英语", "大学物理",
    "思想政治", "计算机基础", "计算机网络", "数据结构"
]

const MOCK_FOLDERS: Folder[] = [
    { id: "all", name: "全部资料", count: 12 },
    { id: "all_banks", name: "全部题库", count: 0 },
    { id: "term1", name: "大一上学期", count: 5 },
    { id: "term2", name: "大一下学期", count: 4 },
    { id: "cet4", name: "四级备考", count: 3 },
    { id: "math", name: "数学竞赛", count: 2 },
]

const MOCK_MATERIALS: Material[] = [
    {
        id: "1",
        name: "高等数学期末复习重点.pdf",
        subject: "高等数学",
        type: "pdf",
        size: "2.4 MB",
        uploadTime: "2024-01-15",
        questionsGenerated: 48,
        status: "completed",
        folderId: "term1"
    },
    {
        id: "2",
        name: "大学英语四级词汇手册.pdf",
        subject: "大学英语",
        type: "pdf",
        size: "1.8 MB",
        uploadTime: "2024-01-14",
        questionsGenerated: 120,
        status: "completed",
        folderId: "cet4"
    },
    {
        id: "3",
        name: "马克思主义基本原理概论.ppt",
        subject: "思想政治",
        type: "ppt",
        size: "5.2 MB",
        uploadTime: "2024-01-13",
        questionsGenerated: 0,
        status: "processing",
        folderId: "term1"
    },
]

export interface UserStatistics {
    todayCount: number
    totalCount: number
    correctCount: number
    streak: number
    lastActiveDate: string
    heatmap: { [key: string]: number }
}

const DEFAULT_STATS: UserStatistics = {
    todayCount: 0,
    totalCount: 0,
    correctCount: 0,
    streak: 0,
    lastActiveDate: "",
    heatmap: {}
}

// 新增：用户进度记录
export interface UserProgress {
    bankId: string
    lastIndex: number     // 上次做到第几题
    totalAnswered: number // 已答题数
    correctCount: number  // 正确题数
    lastPlayedAt: string  // ISO Date string
    status: 'not_started' | 'in_progress' | 'completed'
    wrongQuestions: number[] // 错题索引集合
}

export function useMaterials() {
    const [materials, setMaterials] = useState<Material[]>([])
    const [folders, setFolders] = useState<Folder[]>([])  // 资料库文件夹
    const [bankFolders, setBankFolders] = useState<Folder[]>([])  // 题库独立文件夹
    const [customSubjects, setCustomSubjects] = useState<string[]>([])
    const [questionBanks, setQuestionBanks] = useState<QuestionBank[]>([])
    const [stats, setStats] = useState<UserStatistics>(DEFAULT_STATS)
    const [userProgress, setUserProgress] = useState<Record<string, UserProgress>>({}) // map bankId -> progress
    const [initialized, setInitialized] = useState(false)

    // 题库默认文件夹
    const DEFAULT_BANK_FOLDERS: Folder[] = [
        { id: "all_banks", name: "全部题库", count: 0 }
    ]

    // Load from localStorage
    useEffect(() => {
        const savedMaterials = localStorage.getItem("materials")
        const savedFolders = localStorage.getItem("folders")
        const savedBankFolders = localStorage.getItem("bankFolders")
        const savedSubjects = localStorage.getItem("customSubjects")
        const savedBanks = localStorage.getItem("questionBanks")
        const savedStats = localStorage.getItem("userStats")

        if (savedMaterials) {
            setMaterials(JSON.parse(savedMaterials))
        }
        // 资料库文件夹
        if (savedFolders) {
            setFolders(JSON.parse(savedFolders))
        } else {
            setFolders(MOCK_FOLDERS)
        }
        // 题库独立文件夹
        if (savedBankFolders) {
            const userBankFolders = JSON.parse(savedBankFolders) as Folder[]
            const defaultIds = DEFAULT_BANK_FOLDERS.map(f => f.id)
            const mergedFolders = [
                ...DEFAULT_BANK_FOLDERS,
                ...userBankFolders.filter(f => !defaultIds.includes(f.id))
            ]
            setBankFolders(mergedFolders)
        } else {
            setBankFolders(DEFAULT_BANK_FOLDERS)
        }
        if (savedSubjects) {
            const loaded = JSON.parse(savedSubjects) as string[]
            setCustomSubjects(Array.from(new Set(loaded)))
        }
        if (savedBanks) {
            setQuestionBanks(JSON.parse(savedBanks))
        }
        if (savedStats) {
            setStats(JSON.parse(savedStats))
        }

        // 加载进度
        const savedProgress = localStorage.getItem("userBankProgress")
        if (savedProgress) {
            setUserProgress(JSON.parse(savedProgress))
        }

        setInitialized(true)
    }, [])

    // Sync to localStorage
    useEffect(() => {
        if (initialized) {
            localStorage.setItem("materials", JSON.stringify(materials))
            localStorage.setItem("folders", JSON.stringify(folders))
            localStorage.setItem("bankFolders", JSON.stringify(bankFolders))
            localStorage.setItem("customSubjects", JSON.stringify(customSubjects))
            localStorage.setItem("questionBanks", JSON.stringify(questionBanks))
            localStorage.setItem("userStats", JSON.stringify(stats))
            localStorage.setItem("userBankProgress", JSON.stringify(userProgress))
        }
    }, [materials, folders, bankFolders, customSubjects, questionBanks, stats, userProgress, initialized])

    // 历史数据自愈同步逻辑：确保重构前已生成题目的资料在题库中可见
    useEffect(() => {
        if (initialized && materials.length > 0) {
            const missingBanks: QuestionBank[] = []

            materials.forEach((material: Material) => {
                if (material.questionsGenerated > 0) {
                    // 检查是否已经存在对应的题库 (通过 materialId 或 特定的 ID 模式)
                    const exists = questionBanks.some((bank: QuestionBank) => bank.materialId === material.id || bank.id === `bank_${material.id}`)

                    if (!exists) {
                        missingBanks.push({
                            id: `bank_${material.id}`,
                            name: material.name.replace(/\.[^/.]+$/, "") + " (同步)",
                            subject: material.subject,
                            questionCount: material.questionsGenerated,
                            createdAt: material.uploadTime || new Date().toISOString().split('T')[0],
                            status: "published",
                            themeId: "all",
                            materialId: material.id,
                            folderId: material.folderId
                        })
                    }
                }
            })

            if (missingBanks.length > 0) {
                console.log(`[Self-Healing] Syncing ${missingBanks.length} missing question banks...`)
                setQuestionBanks((prev: QuestionBank[]) => [...prev, ...missingBanks])
            }
        }
    }, [initialized, materials, questionBanks])

    const isDemoMode = initialized && materials.length === 0 && questionBanks.length === 0
    const displayMaterials = isDemoMode ? MOCK_MATERIALS : materials
    const displayFolders = isDemoMode ? MOCK_FOLDERS : (folders.length > 0 ? folders : [{ id: "all", name: "全部资料", count: 0 }])

    // Ensure displaySubjects is unique and filters out any defaults from custom list to be safe
    const displaySubjects = Array.from(new Set([...DEFAULT_SUBJECTS, ...customSubjects]))

    const addMaterial = (material: Material) => {
        setMaterials(prev => [material, ...prev])
        // Check if subject exists in either default or current custom subjects to prevent duplicates
        if (!DEFAULT_SUBJECTS.includes(material.subject)) {
            setCustomSubjects(prev => prev.includes(material.subject) ? prev : [...prev, material.subject])
        }
        updateFolderCount(material.folderId, 1)
    }

    const deleteMaterial = (id: string) => {
        const material = materials.find(m => m.id === id)
        if (material) {
            setMaterials(prev => prev.filter(m => m.id !== id))
            // 联动删除题库
            setQuestionBanks(prev => prev.filter(b => b.materialId !== id))
            updateFolderCount(material.folderId, -1)
            // Cleanup content
            localStorage.removeItem(`material_content_${id}`)
            localStorage.removeItem(`questions_${id}`)
        }
    }

    const addQuestionBank = (bank: QuestionBank) => {
        setQuestionBanks(prev => [bank, ...prev])
        if (!DEFAULT_SUBJECTS.includes(bank.subject)) {
            setCustomSubjects(prev => prev.includes(bank.subject) ? prev : [...prev, bank.subject])
        }
    }

    const deleteQuestionBank = (id: string) => {
        setQuestionBanks(prev => prev.filter(b => b.id !== id))
    }

    const renameFolder = (id: string, newName: string) => {
        setFolders(prev => prev.map(f => f.id === id ? { ...f, name: newName } : f))
    }

    const addFolder = (name: string) => {
        const newFolder: Folder = {
            id: Date.now().toString(),
            name,
            count: 0
        }
        setFolders(prev => [...prev, newFolder])
    }

    const deleteFolder = (id: string) => {
        setFolders(prev => prev.filter(f => f.id !== id))
        setMaterials(prev => prev.filter(m => m.folderId !== id))
        // 联动删除该文件夹下的所有题库
        setQuestionBanks(prev => prev.filter(b => b.folderId !== id))
    }

    const deleteSubject = (folderId: string, subjectName: string) => {
        setMaterials(prev => {
            return prev.filter(m => !(m.folderId === folderId && m.subject === subjectName))
        })
        // 联动删除该科目下的所有题库
        setQuestionBanks(prev => prev.filter(b => !(b.folderId === folderId && b.subject === subjectName)))

        // We need to update folder count as well. Since setMaterials is async, we can't rely on it immediately.
        // Let's assume we filter first.
        const materialsInSubject = materials.filter(m => m.folderId === folderId && m.subject === subjectName)
        updateFolderCount(folderId, -materialsInSubject.length)
    }


    const renameSubject = (oldName: string, newName: string) => {
        // Update materials
        setMaterials(prev => prev.map(m => m.subject === oldName ? { ...m, subject: newName } : m))
        // Update question banks
        setQuestionBanks(prev => prev.map(b => b.subject === oldName ? { ...b, subject: newName } : b))
        // Update custom subjects
        setCustomSubjects(prev => prev.map(s => s === oldName ? newName : s))
    }

    const renameMaterial = (id: string, newName: string) => {
        setMaterials(prev => prev.map(m => m.id === id ? { ...m, name: newName } : m))
    }

    const renameQuestionBank = (id: string, newName: string) => {
        setQuestionBanks(prev => prev.map(b => b.id === id ? { ...b, name: newName } : b))
    }


    const addQuestionToBank = (bankId: string, question: any) => {
        // 先找到对应的题库，看看是否有关联的 materialId
        const bank = questionBanks.find(b => b.id === bankId)
        if (!bank) return

        // 确定存储 Key (优先使用 materialId，否则使用 bankId)
        const storageKey = bank.materialId ? `questions_${bank.materialId}` : `questions_${bank.id}`

        // 读取并更新本地题目库
        const stored = localStorage.getItem(storageKey)
        let questions = []
        try {
            questions = stored ? JSON.parse(stored) : []
        } catch (e) {
            console.error("Failed to parse stored questions", e)
        }

        const updatedQuestions = [...questions, question]

        // 按题型分组排序（稳定排序）：
        // 1. 先按题型优先级排序：单选 > 多选 > 判断 > 填空 > 简答 > 综合
        // 2. 同类型内部保持原有顺序，新题目插入到该类型末尾
        const typePriority: Record<string, number> = {
            'single': 1, 'multiple': 2, 'judge': 3, 'fill': 4, 'short': 5, 'comprehensive': 6
        }

        // 给每个题目添加原始索引以保证稳定排序
        const indexed = updatedQuestions.map((q, i) => ({ q, idx: i }))
        indexed.sort((a, b) => {
            const priorityA = typePriority[a.q.type] || 99
            const priorityB = typePriority[b.q.type] || 99
            if (priorityA !== priorityB) return priorityA - priorityB
            return a.idx - b.idx // 同类型按原始索引排序，保持相对顺序
        })
        const sortedQuestions = indexed.map(item => item.q)

        localStorage.setItem(storageKey, JSON.stringify(sortedQuestions))

        // 更新题库状态中的题目数量
        setQuestionBanks(prev => prev.map(b =>
            b.id === bankId ? { ...b, questionCount: sortedQuestions.length } : b
        ))

        // 如果该题库有关联资料，同步更新资料的题目生成数量
        if (bank.materialId) {
            setMaterials(prev => prev.map(m =>
                m.id === bank.materialId ? { ...m, questionsGenerated: sortedQuestions.length } : m
            ))
        }
    }

    const deleteQuestionFromBank = (bankId: string, questionIndex: number) => {
        let bank = questionBanks.find(b => b.id === bankId)

        // Fallback: 如果状态中未找到（可能是初始化未完成），尝试直接从 localStorage 读取
        if (!bank) {
            try {
                const savedBanks = JSON.parse(localStorage.getItem("questionBanks") || "[]")
                bank = savedBanks.find((b: any) => b.id === bankId)
            } catch (e) { console.error(e) }
        }

        if (!bank) {
            console.error("Bank not found for deletion", bankId)
            return
        }

        const storageKey = bank.materialId ? `questions_${bank.materialId}` : `questions_${bank.id}`
        const stored = localStorage.getItem(storageKey)
        if (!stored) return

        let questions = JSON.parse(stored)
        questions.splice(questionIndex, 1) // 物理删除

        localStorage.setItem(storageKey, JSON.stringify(questions))

        // 同步更新状态
        setQuestionBanks(prev => prev.map(b =>
            b.id === bankId ? { ...b, questionCount: questions.length } : b
        ))
        if (bank.materialId) {
            setMaterials(prev => prev.map(m =>
                m.id === bank.materialId ? { ...m, questionsGenerated: questions.length } : m
            ))
        }
    }

    const updateQuestionInBank = (bankId: string, questionIndex: number, updatedQuestion: any) => {
        let bank = questionBanks.find(b => b.id === bankId)

        if (!bank) {
            try {
                const savedBanks = JSON.parse(localStorage.getItem("questionBanks") || "[]")
                bank = savedBanks.find((b: any) => b.id === bankId)
            } catch (e) { console.error(e) }
        }

        if (!bank) {
            console.error("Bank not found for update", bankId)
            return
        }

        const storageKey = bank.materialId ? `questions_${bank.materialId}` : `questions_${bank.id}`
        const stored = localStorage.getItem(storageKey)
        if (!stored) return

        let questions = JSON.parse(stored)
        questions[questionIndex] = updatedQuestion

        // 编辑时不进行排序，保持原有序号
        localStorage.setItem(storageKey, JSON.stringify(questions))
    }

    // Update User Stats
    const updateStats = (count: number, correct: number) => {
        setStats(prev => {
            const today = new Date().toISOString().split('T')[0]
            const isToday = prev.lastActiveDate === today
            const isConsecutive = new Date(prev.lastActiveDate).getTime() + 86400000 >= new Date(today).getTime() // Simple check

            // Allow simplified consecutive check for now, ideally use simple date diff
            let newStreak = prev.streak
            if (today !== prev.lastActiveDate) {
                // Check if yesterday
                const yesterday = new Date()
                yesterday.setDate(yesterday.getDate() - 1)
                const yesterdayStr = yesterday.toISOString().split('T')[0]
                if (prev.lastActiveDate === yesterdayStr) {
                    newStreak += 1
                } else {
                    newStreak = 1
                }
            }

            return {
                todayCount: isToday ? prev.todayCount + count : count,
                totalCount: prev.totalCount + count,
                correctCount: prev.correctCount + correct,
                streak: newStreak,
                lastActiveDate: today,
                heatmap: {
                    ...prev.heatmap,
                    [today]: (prev.heatmap[today] || 0) + count
                }
            }
        })
    }

    const updateFolderCount = (folderId: string, delta: number) => {
        setFolders(prev => {
            if (prev.length === 0) {
                return [
                    { id: "all", name: "全部资料", count: 1 },
                    { id: folderId, name: "默认文件夹", count: 1 }
                ]
            }
            return prev.map(f => {
                if (f.id === folderId || f.id === "all") {
                    return { ...f, count: Math.max(0, f.count + delta) }
                }
                return f
            })
        })
    }

    const updateMaterialStatus = (id: string, updates: Partial<Material>) => {
        setMaterials(prev => prev.map(m => m.id === id ? { ...m, ...updates } : m))
    }

    // 题库文件夹 CRUD 函数
    const addBankFolder = (name: string) => {
        const newFolder: Folder = {
            id: `bank_folder_${Date.now()}`,
            name,
            count: 0
        }
        setBankFolders(prev => [...prev, newFolder])
    }

    const renameBankFolder = (id: string, newName: string) => {
        setBankFolders(prev => prev.map(f => f.id === id ? { ...f, name: newName } : f))
    }

    const deleteBankFolder = (id: string) => {
        // 不允许删除默认文件夹
        if (id === "all_banks") return
        // 将该文件夹下的题库移动到"全部题库"
        setQuestionBanks(prev => prev.map(b => b.folderId === id ? { ...b, folderId: "all_banks" } : b))
        setBankFolders(prev => prev.filter(f => f.id !== id))
    }

    const updateBankProgress = (bankId: string, updates: Partial<UserProgress>) => {
        setUserProgress(prev => {
            const current = prev[bankId] || {
                bankId,
                lastIndex: 0,
                totalAnswered: 0,
                correctCount: 0,
                lastPlayedAt: new Date().toISOString(),
                status: 'not_started',
                wrongQuestions: []
            }
            return {
                ...prev,
                [bankId]: { ...current, ...updates, lastPlayedAt: new Date().toISOString() }
            }
        })
    }

    return {
        materials: displayMaterials,
        folders: displayFolders,
        bankFolders,
        subjects: displaySubjects,
        questionBanks: isDemoMode ? [] : questionBanks,
        isDemoMode,
        addMaterial,
        deleteMaterial,
        addQuestionBank,
        deleteQuestionBank,
        addQuestionToBank,
        deleteQuestionFromBank,
        updateQuestionInBank,
        renameFolder,
        addFolder,
        deleteFolder,
        deleteSubject,
        renameSubject,
        renameMaterial,
        renameQuestionBank,
        addBankFolder,
        renameBankFolder,
        deleteBankFolder,
        updateStats,
        stats,
        updateMaterialStatus,
        setFolders,
        initialized,
        userProgress,
        updateBankProgress
    }
}
