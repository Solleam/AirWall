import { readHubData, writeHubData } from './storage.js';

const AI_CUSTOM_KEY = 'airwall_custom_ai_tools';

export const BUILTIN_AI_TOOLS = [
  {
    id: 'ai-chatgpt',
    name: 'ChatGPT',
    url: 'https://chatgpt.com/',
    tagEn: 'Chat',
    tagZh: '对话',
    descEn: 'OpenAI conversational assistant & reasoning workspace.',
    descZh: 'OpenAI 通用对话、写作与推理工作台。',
    accent: '#10a37f',
    badge: 'G'
  },
  {
    id: 'ai-claude',
    name: 'Claude',
    url: 'https://claude.ai/',
    tagEn: 'Code & Prose',
    tagZh: '编程 / 长文',
    descEn: 'Anthropic assistant for deep coding, writing, and analysis.',
    descZh: '擅长代码重构、长文档分析与细腻写作。',
    accent: '#d97706',
    badge: 'C'
  },
  {
    id: 'ai-gemini',
    name: 'Gemini',
    url: 'https://gemini.google.com/',
    tagEn: 'Multimodal',
    tagZh: '多模态',
    descEn: 'Google AI integrated across text, vision, and Workspace.',
    descZh: 'Google 多模态 AI 助手与创作研究伙伴。',
    accent: '#2563eb',
    badge: '✦'
  },
  {
    id: 'ai-deepseek',
    name: 'DeepSeek',
    url: 'https://chat.deepseek.com/',
    tagEn: 'Reasoning',
    tagZh: '深度推理',
    descEn: 'Fast reasoning & technical coding model with transparent thought.',
    descZh: '高性价比深度推理与技术问答助手。',
    accent: '#4f46e5',
    badge: 'D'
  },
  {
    id: 'ai-kimi',
    name: 'Kimi',
    url: 'https://kimi.moonshot.cn/',
    tagEn: 'Long Context',
    tagZh: '长文本',
    descEn: 'Long-document reader & fast Chinese/English web search.',
    descZh: '支持超长文档解读、网页检索与中文辅助写作。',
    accent: '#0f172a',
    badge: 'K'
  },
  {
    id: 'ai-perplexity',
    name: 'Perplexity',
    url: 'https://www.perplexity.ai/',
    tagEn: 'AI Search',
    tagZh: 'AI 搜索',
    descEn: 'Citation-backed real-time research answer engine.',
    descZh: '带实时信源引用的 AI 深度搜索引擎。',
    accent: '#0ea5e9',
    badge: 'P'
  },
  {
    id: 'ai-grok',
    name: 'Grok',
    url: 'https://grok.com/',
    tagEn: 'Real-Time',
    tagZh: '实时资讯',
    descEn: 'xAI assistant tuned for live trends and rapid answers.',
    descZh: '聚焦实时热点的对话与信息检索工具。',
    accent: '#334155',
    badge: 'X'
  },
  {
    id: 'ai-copilot',
    name: 'GitHub Copilot',
    url: 'https://github.com/copilot',
    tagEn: 'Dev',
    tagZh: '开发',
    descEn: 'AI pair programmer inside GitHub repositories and PRs.',
    descZh: 'GitHub 仓库代码解析与开发辅助助手。',
    accent: '#6366f1',
    badge: '⌘'
  }
];

export const AI_PROMPT_SNIPPETS = [
  {
    id: 'sum',
    labelZh: '总结重点',
    labelEn: 'Summarize',
    textZh: '请用简洁要点总结以下内容的核心结论与行动建议：\n',
    textEn: 'Summarize the key takeaways and action items concisely:\n'
  },
  {
    id: 'polish',
    labelZh: '双语润色',
    labelEn: 'Polish Prose',
    textZh: '请帮我润色以下文字，使其更自然、专业、简洁：\n',
    textEn: 'Polish the following text to sound natural, clear, and concise:\n'
  },
  {
    id: 'code',
    labelZh: '代码审查',
    labelEn: 'Code Review',
    textZh: '请审查以下代码的潜在 Bug、边界情况和性能改进点：\n',
    textEn: 'Review this code for bugs, edge cases, and performance issues:\n'
  },
  {
    id: 'plan',
    labelZh: '拆解方案',
    labelEn: 'Break Down Plan',
    textZh: '请帮我把以下目标拆解为可执行的分步方案与关键指标：\n',
    textEn: 'Break this goal down into actionable steps and milestones:\n'
  }
];

export async function loadCustomAiTools() {
  const list = await readHubData(AI_CUSTOM_KEY, []);
  return Array.isArray(list) ? list : [];
}

export async function saveCustomAiTools(list) {
  await writeHubData(AI_CUSTOM_KEY, list);
}
