# 家庭食材管家

一款面向移动端的 H5 应用，帮助用户管理家中食材库存、实时跟踪保质期状态，并基于现有食材通过 Claude AI 智能推荐菜谱，减少食材浪费、提升做饭效率。

## 功能特性

- **食材管理** — 添加、消耗、删除食材，支持常用食材快捷录入
- **保质期追踪** — 自动计算剩余天数，颜色标记安全 / 即将过期 / 已过期状态
- **Dashboard 预警** — 首页汇总库存状态，突出展示即将过期和已过期食材
- **AI 菜谱推荐** — 接入 Claude API，优先消耗临期食材，流式输出推荐结果
- **推荐历史** — 保存每次 AI 推荐记录，最多保留 50 条

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | Vue 3 + Vite + Vue Router |
| 后端 | Node.js + Express (CommonJS) |
| 数据存储 | JSON 文件（`data/` 目录） |
| AI | Claude API (`@anthropic-ai/sdk`)，SSE 流式输出 |
| 图标 | lucide-vue-next |

## 目录结构

```
claude-demo-recipe/
├── data/
│   ├── ingredients.json        # 食材库存数据
│   ├── categories.json         # 分类枚举
│   ├── common-ingredients.json # 快捷录入模板
│   └── recipes-history.json    # 菜谱推荐历史
├── server/
│   ├── index.js                # Express 入口（端口 3001）
│   ├── routes/
│   │   ├── ingredients.js      # 食材 CRUD API
│   │   ├── categories.js       # 分类 API
│   │   └── recipe.js           # 菜谱推荐 API（SSE）
│   ├── services/
│   │   └── ai.js               # Claude API 调用
│   └── utils/
│       └── file.js             # JSON 文件读写工具
├── client/
│   └── src/
│       ├── views/
│       │   ├── Dashboard.vue       # 首页（/）
│       │   ├── AddIngredient.vue   # 食材录入（/add）
│       │   ├── IngredientList.vue  # 食材列表（/list）
│       │   └── Recipe.vue          # 菜谱推荐（/recipe）
│       ├── api/index.js            # API 客户端
│       └── utils/date.js           # 保质期计算工具
├── docs/
│   └── prd.md                  # 产品需求文档
├── .env.example
└── package.json
```

## 快速开始

### 前置要求

- Node.js 18+
- Anthropic API Key

### 安装

```bash
# 克隆仓库
git clone <repo-url>
cd claude-demo-recipe

# 安装所有依赖（根目录 + server + client）
npm run install:all
```

### 配置环境变量

```bash
cp .env.example .env
```

编辑 `.env`，填入你的 API Key：

```
ANTHROPIC_API_KEY=sk-ant-xxxxxxxx
```

### 启动开发服务器

```bash
# 同时启动前端和后端
npm run dev
```

- 前端：http://localhost:5173
- 后端：http://localhost:3001

也可以单独启动：

```bash
npm run dev:server   # 仅启动后端
npm run dev:client   # 仅启动前端
```

## API 接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/ingredients` | 获取食材列表，支持 `?category=xxx` 筛选 |
| POST | `/api/ingredients` | 添加食材 |
| PATCH | `/api/ingredients/:id` | 更新食材（消耗扣减数量） |
| DELETE | `/api/ingredients/:id` | 删除食材 |
| GET | `/api/categories` | 获取分类列表 |
| GET | `/api/common-ingredients` | 获取快捷录入模板 |
| POST | `/api/recipe/recommend` | 生成菜谱推荐（SSE 流式响应） |
| GET | `/api/recipe/history` | 获取推荐历史 |

## 保质期状态规则

| 状态 | 条件 | 颜色 |
|------|------|------|
| 安全 | 剩余天数 > 保质期天数 × 30% | 绿色 |
| 即将过期 | 0 < 剩余天数 ≤ 保质期天数 × 30% | 橙色 |
| 已过期 | 剩余天数 ≤ 0 | 红色 |

## 构建生产版本

```bash
cd client && npm run build
```

静态文件输出到 `client/dist/`，可由 Express 或其他静态服务器托管。
