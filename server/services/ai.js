const { GoogleGenAI } = require('@google/genai');
const Anthropic = require('@anthropic-ai/sdk');
const OpenAI = require('openai');

// 当前使用的 AI 提供商: 'gemini' | 'qwen' | 'claude'
const AI_PROVIDER = process.env.AI_PROVIDER || 'gemini';

// --- 各提供商客户端初始化 ---

function getGeminiClient() {
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
}

function getQwenClient() {
  return new OpenAI({
    apiKey: process.env.QWEN_API_KEY,
    baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
  });
}

function getClaudeClient() {
  return new Anthropic();
}

// --- 食材分类 ---

function classifyIngredients(ingredients) {
  const now = new Date();
  const expired = [];
  const expiringSoon = [];
  const safe = [];

  for (const item of ingredients) {
    const expiryDate = new Date(item.expiryDate);
    const remainingDays = Math.floor((expiryDate - now) / (1000 * 60 * 60 * 24));
    const threshold = Math.ceil(item.shelfLifeDays * 0.3);

    const info = `${item.name} (${item.quantity}${item.unit}, 剩余${remainingDays}天)`;

    if (remainingDays <= 0) {
      expired.push(info);
    } else if (remainingDays <= threshold) {
      expiringSoon.push(info);
    } else {
      safe.push(info);
    }
  }

  return { expired, expiringSoon, safe };
}

function buildPrompt(ingredients, userRequest) {
  const { expired, expiringSoon, safe } = classifyIngredients(ingredients);

  const today = new Date().toISOString().slice(0, 10);

  let prompt = `你是一名家庭做饭助手，请直接给出可执行的做菜建议。
优先使用快过期食材，绝对不要建议食用已过期食材；食材不足时可少量补充购买。
严格按库存中的数量和单位用料，不要编造库存里已有食材。
以本地常见家常菜为主，菜系优先江浙菜、川湘菜、鲁菜；避免生硬或不常见搭配。
烹饪方法仅限：蒸、煮、炒、煎、凉拌、空气炸锅。
调料默认家里常备，但做法里要写清楚。
所有可用的食材供选择，不需要全部用到，但至少要保证荤素都有。
今天日期是 ${today}，若用户提到今天/明天/后天，按对应日期安排食材优先级。
除非特别说明数量，默认用简体中文输出2个菜，注重荤素搭配（可含汤类），每个菜包含：菜名、现有食材、缺少食材（必须/可选）、3到6步做法、备注。
只输出做菜建议本身，不要写分析过程，不要写"根据字段/根据库存数据/根据系统信息"等无关内容，不要反问。

## 当前食材库存

`;

  if (expired.length > 0) {
    prompt += `### 已过期食材（请建议丢弃，绝对不要用于做菜）
${expired.map(i => `- ${i}`).join('\n')}

`;
  }

  if (expiringSoon.length > 0) {
    prompt += `### 即将过期食材（请优先使用！）
${expiringSoon.map(i => `- ${i}`).join('\n')}

`;
  }

  if (safe.length > 0) {
    prompt += `### 安全期食材（可搭配使用）
${safe.map(i => `- ${i}`).join('\n')}

`;
  }

  if (ingredients.length === 0) {
    prompt += `当前没有食材库存，请给出通用的简单菜谱建议。

`;
  }

  prompt += `## 用户要求
`;

  if (userRequest.preference) {
    prompt += `- 口味偏好：${userRequest.preference}\n`;
  }
  if (userRequest.difficulty) {
    prompt += `- 烹饪难度：${userRequest.difficulty}\n`;
  }
  if (userRequest.servings) {
    prompt += `- 用餐人数：${userRequest.servings}人\n`;
  }
  if (userRequest.extra) {
    prompt += `- 其他要求：${userRequest.extra}\n`;
  }

  prompt += `
## 输出格式

请用 Markdown 格式输出，每道菜用二级标题分隔，包含以下内容：
- 菜名
- 现有食材（从库存中取，标注用量）
- 缺少食材（标注"必须"或"可选"）
- 做法（3~6 步）
- 备注（小贴士、口味调整等）`;

  return prompt;
}

// --- 各提供商的流式调用 ---

async function* streamGemini(prompt) {
  const client = getGeminiClient();
  const response = await client.models.generateContentStream({
    model: 'gemini-2.5-flash',
    contents: prompt,
  });
  for await (const chunk of response) {
    if (chunk.text) yield chunk.text;
  }
}

async function* streamQwen(prompt) {
  const client = getQwenClient();
  const stream = await client.chat.completions.create({
    model: 'qwen-plus',
    messages: [{ role: 'user', content: prompt }],
    stream: true,
  });
  for await (const chunk of stream) {
    const text = chunk.choices[0]?.delta?.content;
    if (text) yield text;
  }
}

async function* streamClaude(prompt) {
  const client = getClaudeClient();
  const stream = await client.messages.stream({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 2048,
    messages: [{ role: 'user', content: prompt }],
  });
  for await (const event of stream) {
    if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
      yield event.delta.text;
    }
  }
}

// --- 统一入口 ---

async function* streamRecipeRecommendation(ingredients, userRequest) {
  const prompt = buildPrompt(ingredients, userRequest);

  const providers = {
    gemini: streamGemini,
    qwen: streamQwen,
    claude: streamClaude,
  };

  const streamFn = providers[AI_PROVIDER];
  if (!streamFn) {
    throw new Error(`不支持的 AI 提供商: ${AI_PROVIDER}，可选值: gemini, qwen, claude`);
  }

  yield* streamFn(prompt);
}

module.exports = { streamRecipeRecommendation, buildPrompt, classifyIngredients };
