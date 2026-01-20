import { NextResponse } from 'next/server';

const ZHIPU_API_KEY = "487dfde3e47146f0b1516a41fd598370.s2edcx23cIDgnsjP";
const API_URL = "https://open.bigmodel.cn/api/paas/v4/chat/completions";

const TYPE_NAMES: Record<string, string> = {
    single: '单选题', multiple: '多选题', judge: '判断题',
    fill: '填空题', short: '简答题', comprehensive: '综合题'
};

// 构建提示词
function buildPrompt(counts: Record<string, number>, subject: string, content: string): any[] {
    const typeRequests: string[] = [];
    let totalCount = 0;

    for (const [type, count] of Object.entries(counts)) {
        const num = Number(count);
        if (num > 0) {
            typeRequests.push(`${num}道${TYPE_NAMES[type]}`);
            totalCount += num;
        }
    }

    const taskList = typeRequests.map(tr => `*   ${tr}`).join('\n');

    const userMessage = `你现在是一个后端题目生成引擎。请基于提供的资料，精准生成 **${totalCount} 道** 题目。

### 【第一部分：学习资料】
---
${content}
---

### 【第二部分：任务详情】
必须满足以下题量要求，不得有误：
${taskList}

### 【第三部分：输出格式规范（必须严格遵守）】
每道题必须按照以下完全一致的结构输出（包括中括号内的进度标识）：

[题号/${totalCount}] 类型：题型名称
题目：题目具体内容
A. 选项A内容
B. 选项B内容
C. 选项C内容
D. 选项D内容
答案：正确选项字母（多选则连写，如AB）
解析：详细解析（不少于50字）

### 【第四部分：核心禁令与要求】
1. **选项格式**：选择题的 A. B. C. D. 必须**每个选项单独占据一行**，严禁并排排列。
2. **答案格式**：单选/多选的答案部分**只能包含字母**，不要写“答案是A”或带有题目内容。
3. **连续性**：你必须一口气从 [1/${totalCount}] 输出到 [${totalCount}/${totalCount}]，不要中途总结，不要说废话。
4. **覆盖率**：题目必须均匀分布在资料的全部内容中。

请立即开始生成（从 [1/${totalCount}] 开始）：`;



    return [
        {
            role: "system",
            content: "你是一个专门用于生成试卷题目的后台程序。你没有情感，严格遵守输出格式和数量要求。你会一次性输出完所有要求的题目，不进行任何解释和总结。"
        },
        {
            role: "user",
            content: userMessage
        }
    ];
}



// 解析 AI 输出
function parseAIOutput(raw: string): any[] {
    const questions: any[] = [];
    // 兼容可能带有的进度标识 [1/40] 和 “题型” 关键字
    const blocks = raw.split(/(?=\[?\d+\/\d+\]?\s*(?:类型|题型)[：:]\s*|(?<!\[\d+\/)(?:类型|题型)[：:]\s*)/);

    for (const block of blocks) {
        if (block.trim().length < 20) continue;

        const typeMatch = block.match(/(?:类型|题型)[：:]\s*(单选题|多选题|判断题|填空题|简答题|综合题)/);
        if (!typeMatch) continue;

        const typeMap: Record<string, string> = {
            '单选题': 'single', '多选题': 'multiple', '判断题': 'judge',
            '填空题': 'fill', '简答题': 'short', '综合题': 'comprehensive'
        };
        const type = typeMap[typeMatch[1]] || 'single';

        // 题目内容：匹配到第一个选项 marker 或 “答案” 为止
        const contentMatch = block.match(/题目[：:]\s*([\s\S]+?)(?=\s*[A-F][\.。、\s：:]|答案[：:]|$)/);
        if (!contentMatch) continue;
        const content = contentMatch[1].trim().replace(/\n/g, ' ').replace(/\s+/g, ' ');

        const options: string[] = [];
        // 选项匹配：匹配 A. 到下一个选项标记或答案标记
        const optRegex = /([A-F])[\.。、\s：:]\s*([\s\S]+?)(?=\s*[A-F][\.。、\s：:]|答案[：:]|解析[：:]|$)/g;
        let optMatch;
        while ((optMatch = optRegex.exec(block)) !== null) {
            const optText = optMatch[2].trim();
            // 过滤掉可能被 AI 误标记为选项的“解析”内容
            if (optText.startsWith('解析')) continue;
            options.push(`${optMatch[1]}. ${optText.replace(/\n/g, ' ')}`);
        }

        let answer = '';
        const ansMatch = block.match(/答案[：:]\s*([^\n]+)/);
        if (ansMatch) {
            answer = ansMatch[1].trim();
            if (type === 'single' || type === 'multiple') {
                // 仅保留 A-F 的字母
                const letters = answer.match(/[A-F]/gi);
                answer = letters ? letters.join(',').toUpperCase() : answer;
            }
        }

        let analysis = '';
        const anaMatch = block.match(/解析[：:]\s*([\s\S]+?)(?=\[?\d+\/\d+\]?\s*类型[：:]|类型[：:]|$)/);
        if (anaMatch) {
            analysis = anaMatch[1].trim().replace(/\n/g, ' ').substring(0, 500);
        }

        questions.push({
            type, content, options, answer,
            analysis: analysis || '暂无解析'
        });
    }

    return questions;
}


// 调用 AI
async function callAI(messages: any[]): Promise<string> {
    console.log('[AI] Calling chat API...');

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 180000);

    try {
        const res = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${ZHIPU_API_KEY}`
            },
            body: JSON.stringify({
                model: "glm-4-flash",
                messages,
                temperature: 0.4,
                // 不显式设置 max_tokens，允许 AI 根据需要输出（对于 GLM-4-Flash 默认为较大值）
            }),
            signal: controller.signal
        });

        clearTimeout(timeout);

        if (!res.ok) {
            const errText = await res.text();
            console.error('[AI] Error:', res.status, errText);
            throw new Error(`AI服务错误: ${res.status}`);
        }

        const data = await res.json();

        // 详细日志
        console.log('[AI] Usage:', data.usage);
        console.log('[AI] Finish reason:', data.choices?.[0]?.finish_reason);

        const content = data.choices?.[0]?.message?.content || '';
        console.log('[AI] Response length:', content.length);
        console.log('[AI] Response start preview:', content.substring(0, 300));
        console.log('[AI] Response end preview:', content.substring(content.length - 300));

        return content;


    } catch (e: any) {
        clearTimeout(timeout);
        console.error('[AI] Error:', e.message);
        throw e;
    }
}

export async function POST(req: Request) {
    try {
        const { subject, materialName, counts, fileContent, startOffset = 0, totalCount } = await req.json();

        console.log(`[Gen] ===== New Stream Request (Offset: ${startOffset}) =====`);
        console.log(`[Gen] Subject: ${subject}, Counts:`, counts);

        // 本次请求需要生成的数量
        const batchRequested = Object.values(counts).reduce((a: number, b: any) => a + Number(b), 0);
        // 全局总数量（用于题号显示 [x/total]）
        const globalTotal = totalCount || batchRequested;

        if (batchRequested === 0) {
            return NextResponse.json({ questions: [], stats: { total: 0 } });
        }

        const materialContent = fileContent || '';

        // 将任务分批，每批最多生成 10 道题
        const BATCH_SIZE = 10;
        const batches: { type: string, count: number, startIdx: number }[] = [];
        let currentIdx = startOffset;

        for (const [type, count] of Object.entries(counts)) {
            let remaining = Number(count);
            while (remaining > 0) {
                const batchCount = Math.min(remaining, BATCH_SIZE);
                batches.push({
                    type,
                    count: batchCount,
                    startIdx: currentIdx + 1
                });
                remaining -= batchCount;
                currentIdx += batchCount;
            }
        }

        const encoder = new TextEncoder();
        const stream = new ReadableStream({
            async start(controller) {
                console.log(`[Gen] Planning ${batches.length} batches for ${batchRequested} questions (Global Total: ${globalTotal})`);

                for (let i = 0; i < batches.length; i++) {
                    const batch = batches[i];
                    console.log(`[Gen] Batch ${i + 1}/${batches.length}: ${batch.count} questions starting from ${batch.startIdx}`);

                    const batchPrompt = buildBatchPrompt(batch, subject, materialContent, globalTotal);
                    const batchController = new AbortController();
                    const batchTimeout = setTimeout(() => batchController.abort(), 90000); // 增加到90秒

                    try {
                        const response = await fetch(API_URL, {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                'Authorization': `Bearer ${ZHIPU_API_KEY}`
                            },
                            body: JSON.stringify({
                                model: "glm-4-flash",
                                messages: batchPrompt,
                                temperature: 0.4,
                                stream: true
                            }),
                            signal: batchController.signal
                        });

                        clearTimeout(batchTimeout);

                        if (!response.ok) {
                            const errText = await response.text();
                            console.error(`[Gen] Batch ${i} AI Error:`, response.status, errText);
                            // 将错误通过 SSE 传回前端
                            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: `AI服务报错(${response.status}): ${errText.substring(0, 100)}` })}\n\n`));
                            continue;
                        }

                        const reader = response.body?.getReader();
                        if (!reader) continue;

                        while (true) {
                            const { done, value } = await reader.read();
                            if (done) break;
                            controller.enqueue(value);
                        }

                        controller.enqueue(encoder.encode('\n\n'));

                    } catch (err: any) {
                        clearTimeout(batchTimeout);
                        const errMsg = err.name === 'AbortError' ? 'AI 请求超时(90s)' : `网络异常: ${err.message}`;
                        console.error(`[Gen] Batch ${i} Exception:`, err);
                        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: errMsg })}\n\n`));
                    }
                }
                controller.close();
            }
        });

        return new Response(stream, {
            headers: {
                'Content-Type': 'text/event-stream',
                'Cache-Control': 'no-cache',
                'Connection': 'keep-alive',
            },
        });

    } catch (e: any) {
        console.error('[Gen] Fatal:', e);
        return NextResponse.json({ error: e.message || '生成失败' }, { status: 500 });
    }
}

// 根据题型生成不同的输出模板示例
function getOutputTemplate(type: string, startIdx: number, total: number, typeName: string): string {
    switch (type) {
        case 'single':
            return `[${startIdx}/${total}] 类型：单选题
题目：什么是遗传算法中用于产生新个体的主要操作？
A. 选择
B. 交叉
C. 变异
D. 编码
答案：B
解析：交叉操作是遗传算法的核心操作之一，它通过交换两个父代个体的部分基因来产生新的子代个体，是产生新个体的主要方式。选择操作只是筛选优秀个体，变异是小概率随机改变，编码是初始化步骤。`;

        case 'multiple':
            return `[${startIdx}/${total}] 类型：多选题
题目：以下哪些属于神经网络的激活函数？
A. Sigmoid
B. ReLU
C. Softmax
D. Adam
答案：A,B,C
解析：Sigmoid、ReLU和Softmax都是常用的激活函数。Sigmoid输出范围(0,1)，常用于二分类；ReLU是目前最流行的激活函数，能缓解梯度消失问题；Softmax用于多分类输出层。Adam是优化器而非激活函数。`;

        case 'judge':
            return `[${startIdx}/${total}] 类型：判断题
题目：模拟退火算法中，温度越高，接受较差解的概率越大。
答案：对
解析：这是Metropolis准则的核心特性。在模拟退火算法中，接受较差解的概率P=exp(-ΔE/T)，当温度T越高时，指数值越接近1，因此接受概率越大。这允许算法在早期跳出局部最优。`;

        case 'fill':
            return `[${startIdx}/${total}] 类型：填空题
题目：遗传算法中，用于产生新个体的算子是____、____和____。
答案：选择|交叉|变异
解析：遗传算法的三大核心算子是：选择（从种群中挑选优秀个体）、交叉（交换父代基因产生子代）和变异（随机改变基因值以增加多样性）。`;

        case 'short':
            return `[${startIdx}/${total}] 类型：简答题
题目：简述粒子群优化算法的基本原理。
答案：粒子群优化算法（PSO）模拟鸟群觅食行为，每个粒子代表一个潜在解。粒子根据自身历史最优位置和群体历史最优位置来更新自己的速度和位置。速度更新公式考虑惯性、认知和社会三个部分，通过迭代使粒子群逐渐收敛到最优解附近。
解析：PSO的核心思想是信息共享和协作搜索。关键参数包括惯性权重w、学习因子c1和c2。算法优点是简单易实现、收敛速度快，缺点是容易陷入局部最优。`;

        case 'comprehensive':
            return `[${startIdx}/${total}] 类型：综合题
题目：设计一个遗传算法求解TSP问题，说明编码方式、适应度函数和遗传操作的设计。
答案：1）编码方式：采用路径编码，如[1,3,2,5,4]表示访问顺序；2）适应度函数：取路径总长度的倒数，即f=1/L，L越小适应度越高；3）选择操作：采用轮盘赌选择或锦标赛选择；4）交叉操作：采用PMX或OX交叉确保可行解；5）变异操作：采用交换变异或逆转变异保持路径合法性。
解析：TSP问题的遗传算法设计关键在于保证解的可行性。路径编码直观但交叉时需特殊处理避免重复访问。PMX交叉通过映射关系保证子代合法，逆转变异能有效改善局部路径。`;

        default:
            return `[${startIdx}/${total}] 类型：${typeName}
题目：具体问题内容
答案：具体答案
解析：明确的知识点解释`;
    }
}

// 分段专属提示词构建器 - 针对不同题型使用不同模板
function buildBatchPrompt(batch: any, subject: string, material: string, totalRequested: number): any[] {
    const typeName = TYPE_NAMES[batch.type];

    // 强制截断极长文本 (30k字符约为 20k tokens，GLM-4-Flash 处理能力内)
    const contextMaterial = material.length > 30000 ? material.substring(0, 30000) + "...[内容过长已截断]" : material;

    console.log(`[Gen] Material length: ${material.length}, Context length: ${contextMaterial.length}`);

    // 获取当前题型的输出模板示例
    const template = getOutputTemplate(batch.type, batch.startIdx, totalRequested, typeName);

    // 根据题型生成不同的格式说明
    let formatNote = '';
    if (batch.type === 'single' || batch.type === 'multiple') {
        formatNote = `**格式要求**：
- 每个选项必须单独一行（A. B. C. D.）
- 答案只写字母${batch.type === 'multiple' ? '（多个字母用逗号分隔）' : ''}
- 解析必须说明知识点和原理，不要写"根据原文..."`;
    } else if (batch.type === 'judge') {
        formatNote = `**格式要求**：
- 题目为陈述句
- 答案只写"对"或"错"
- 解析必须解释原因，不要写"根据原文..."`;
    } else if (batch.type === 'fill') {
        formatNote = `**格式要求**：
- 题目中用____表示空格，直接写题干内容
- 【严禁】在题干中添加任何说明性文字如"（用____表示空格位置）"
- 答案写填入的具体文字（多个空用|分隔，数量必须与____数量一致）
- 解析必须解释知识点`;
    } else {
        formatNote = `**格式要求**：
- 答案必须是完整的文字描述
- 解析必须包含解题思路和知识点说明`;
    }

    return [
        {
            role: "system",
            content: `你是一个专业的试卷命题专家。

【核心准则】：
1. 所有题目必须完全源自参考资料
2. 严禁脱离资料内容捏造题目
3. 严禁生成通用常识性题目
4. 必须严格遵守 [题号/总题数] 的输出格式

【输出禁令】：
1. 不输出任何引导词、开场白或总结
2. 填空题题干中严禁添加"（用____表示...）"之类的元说明
3. 解析中严禁使用"根据资料原文..."、"根据原文..."等表述
4. 解析必须直接解释知识点、原理或解题思路

【答案格式】：
- 选择题答案为字母
- 填空题答案为具体文字（多空用|分隔）
- 简答题答案为完整句子`
        },
        {
            role: "user",
            content: `【参考资料原文】：
---
${contextMaterial}
---

【命题任务】：
请基于上述资料，完成《${subject}》的命题工作。
当前子任务：从第 **${batch.startIdx}** 题开始，连续生成 **${batch.count} 道${typeName}**。
全局进度要求：总题量共 ${totalRequested} 道。

${formatNote}

【必须遵守的输出样板】：
${template}

请立即开始生成这 ${batch.count} 道${typeName}（直接输出内容，严禁废话）：`
        }
    ];
}
