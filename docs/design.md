# ORouter — 类 OpenRouter AI 模型聚合平台 系统设计文档

> 基于 PRD 分析，本文档提供完整的前端设计、后端设计和数据库设计方案。
> 定位：小规模商用 MVP，基于 New-API 二次开发思路，但采用自研架构以保证灵活性。

---

## 一、系统总览

### 1.1 核心业务流程

```
用户(开发者) → 注册/充值 → 获取 API Key → 调用 /v1/chat/completions
                                                    ↓
                                            ORouter 网关层
                                                    ↓
                                    ┌───────────────┼───────────────┐
                                    ↓               ↓               ↓
                                 OpenAI         Anthropic        Google
                                    ↓               ↓               ↓
                                    └───────────────┼───────────────┘
                                                    ↓
                                           响应流式返回给用户
                                                    ↓
                                           计算 Token → 扣费
```

### 1.2 技术栈选型

| 层级     | 技术选择                        | 理由                                       |
| -------- | ------------------------------- | ------------------------------------------ |
| 前端框架 | Next.js 14 (App Router)         | SSR + 静态生成，SEO 友好，开发效率高       |
| UI 库    | Tailwind CSS + shadcn/ui        | 现代美观，组件丰富，定制灵活               |
| 图表     | Recharts                        | 轻量、React 原生，适合数据看板             |
| 图标     | Lucide Icons                    | 统一风格，体积小                           |
| 后端框架 | Next.js API Routes + Node.js    | 前后端同仓库，降低维护成本                 |
| 网关层   | 独立 Node.js (Fastify) 服务     | 高性能处理 SSE 流式转发                    |
| 数据库   | PostgreSQL                      | 事务安全，适合计费场景                     |
| 缓存     | Redis                           | 余额预扣、频率限制、会话缓存               |
| ORM      | Prisma                          | 类型安全，迁移方便                         |
| 认证     | NextAuth.js + JWT               | 成熟方案，支持多种登录方式                 |
| 部署     | Docker + Docker Compose         | 一键部署，便于迁移                         |

---

## 二、前端设计

### 2.1 页面结构总览

```
/                           → 落地页 (Landing Page)
/login                      → 登录页
/register                   → 注册页
/dashboard                  → 控制台首页（数据概览）
/dashboard/api-keys         → API Key 管理
/dashboard/usage            → 用量统计
/dashboard/billing          → 账单与充值
/dashboard/models           → 可用模型列表
/dashboard/playground       → 模型试用场
/dashboard/settings         → 账户设置
/dashboard/logs             → 请求日志
/docs                       → API 文档
/pricing                    → 定价页
```

### 2.2 各页面详细设计

#### 2.2.1 落地页 (`/`)

**目标**：吸引开发者注册，展示平台价值。

**区块布局**（从上到下）：

| 区块             | 内容                                                           |
| ---------------- | -------------------------------------------------------------- |
| Hero Section     | 大标题 + 副标题 + CTA 按钮（"立即开始" / "查看文档"）         |
| 特性展示         | 3-4 个卡片：统一接口、多模型支持、实时计费、低延迟             |
| 支持的模型       | Logo 墙：展示 OpenAI / Claude / Gemini / DeepSeek 等品牌       |
| 定价预览         | 简化版定价表，附"查看完整定价"链接                             |
| 代码示例         | 展示一段 curl / Python / JS 调用示例，突出"兼容 OpenAI 格式"   |
| FAQ              | 折叠面板，回答常见问题                                         |
| Footer           | 版权、联系方式、文档链接                                       |

**风格**：深色主题，渐变背景，磨砂玻璃卡片效果。

#### 2.2.2 控制台首页 (`/dashboard`)

**目标**：一眼看清账户状态。

**组件**：

```
┌──────────────────────────────────────────────────┐
│  顶部导航栏：Logo | 搜索 | 通知铃铛 | 用户头像   │
├────────┬─────────────────────────────────────────┤
│        │  欢迎横幅：余额 ¥XX.XX | 本月消耗 ¥XX  │
│  侧    │─────────────────────────────────────────│
│  边    │  统计卡片行（4个）：                     │
│  导    │  - 总请求数  - 今日请求  - 活跃Key数     │
│  航    │  - 可用模型数                            │
│  栏    │─────────────────────────────────────────│
│        │  图表区域：                              │
│        │  - 左：7天请求量折线图                   │
│        │  - 右：模型使用占比饼图                  │
│        │─────────────────────────────────────────│
│        │  最近请求日志（表格，最近10条）           │
└────────┴─────────────────────────────────────────┘
```

#### 2.2.3 API Key 管理 (`/dashboard/api-keys`)

**功能**：

- **创建 Key**：弹窗输入名称 + 可选额度限制 + 可选过期时间
- **Key 列表**：表格展示（名称、Key前缀、创建时间、已用额度、状态）
- **操作**：复制 Key（仅创建时可见完整Key）、禁用、删除、编辑限额
- **安全提示**：创建后弹出提示"请立即复制，关闭后无法再次查看"

#### 2.2.4 用量统计 (`/dashboard/usage`)

**功能**：

- **时间筛选器**：今天 / 7天 / 30天 / 自定义范围
- **维度切换**：按模型 / 按 Key / 按时间
- **图表**：
  - 堆叠柱状图：每日各模型 Token 消耗
  - 表格：详细的模型调用次数、输入Token、输出Token、费用
- **导出**：支持 CSV 下载

#### 2.2.5 账单与充值 (`/dashboard/billing`)

**功能**：

- **余额卡片**：当前余额 + 充值按钮
- **充值面板**：
  - 预设金额按钮（¥10 / ¥50 / ¥100 / ¥500）
  - 自定义金额输入
  - 支付方式选择（微信 / 支付宝 / Stripe）
  - 兑换码输入框
- **交易记录表格**：时间、类型（充值/消费/退款）、金额、备注

#### 2.2.6 可用模型列表 (`/dashboard/models`)

**功能**：

- **搜索栏** + **厂商筛选标签**（All / OpenAI / Anthropic / Google / DeepSeek）
- **模型卡片网格**：
  - 每张卡片：模型名称、厂商Logo、上下文长度、输入价格、输出价格
  - 标签：`热门` / `新` / `便宜`
  - 点击展开：详细参数、能力说明
- **价格对比表**：可切换视图

#### 2.2.7 模型试用场 (`/dashboard/playground`)

**功能**：

- **左侧面板**：模型选择下拉、参数调节（temperature, max_tokens, top_p）
- **中间区域**：对话窗口，支持流式输出
- **右侧面板**：请求/响应 JSON 原始数据、Token 用量、延迟统计
- **底部**：生成等效的 API 调用代码（curl / Python / JS）

#### 2.2.8 请求日志 (`/dashboard/logs`)

**功能**：

- **筛选器**：时间范围、模型、状态码、Key
- **日志表格**：时间、模型、状态码、输入Token、输出Token、延迟(ms)、费用
- **点击展开**：完整的请求/响应内容（可选脱敏）

### 2.3 前端组件架构

```
src/
├── app/                          # Next.js App Router
│   ├── (marketing)/              # 营销页面组（落地页、定价、文档）
│   │   ├── page.tsx              # 落地页
│   │   ├── pricing/page.tsx
│   │   └── docs/page.tsx
│   ├── (auth)/                   # 认证页面组
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   ├── dashboard/                # 控制台页面组
│   │   ├── layout.tsx            # 控制台通用布局（侧边栏+顶栏）
│   │   ├── page.tsx              # 概览
│   │   ├── api-keys/page.tsx
│   │   ├── usage/page.tsx
│   │   ├── billing/page.tsx
│   │   ├── models/page.tsx
│   │   ├── playground/page.tsx
│   │   ├── logs/page.tsx
│   │   └── settings/page.tsx
│   ├── api/                      # Next.js API Routes（BFF层）
│   │   ├── auth/[...nextauth]/route.ts
│   │   ├── keys/route.ts
│   │   ├── billing/route.ts
│   │   ├── usage/route.ts
│   │   └── models/route.ts
│   ├── layout.tsx                # 根布局
│   └── globals.css
├── components/
│   ├── ui/                       # shadcn/ui 基础组件
│   ├── dashboard/                # 控制台专用组件
│   │   ├── Sidebar.tsx
│   │   ├── TopNav.tsx
│   │   ├── StatsCard.tsx
│   │   ├── UsageChart.tsx
│   │   └── ModelCard.tsx
│   ├── marketing/                # 营销页专用组件
│   │   ├── Hero.tsx
│   │   ├── FeatureSection.tsx
│   │   ├── PricingTable.tsx
│   │   └── CodeExample.tsx
│   └── shared/                   # 全局共享组件
│       ├── Logo.tsx
│       ├── ThemeToggle.tsx
│       └── CopyButton.tsx
├── lib/
│   ├── api-client.ts             # 封装前端请求
│   ├── auth.ts                   # NextAuth 配置
│   ├── utils.ts                  # 工具函数
│   └── constants.ts              # 常量定义
├── hooks/
│   ├── useUser.ts
│   ├── useBalance.ts
│   └── useUsageStats.ts
└── types/
    ├── api.ts                    # API 类型定义
    ├── models.ts                 # 模型相关类型
    └── billing.ts                # 计费相关类型
```

### 2.4 前端设计规范

| 项目       | 规范                                                    |
| ---------- | ------------------------------------------------------- |
| 主色调     | 深空灰 `#0F172A` + 品牌蓝 `#3B82F6`                    |
| 辅助色     | 成功绿 `#22C55E`、警告橙 `#F59E0B`、错误红 `#EF4444`   |
| 字体       | Inter (英文) + Noto Sans SC (中文)                      |
| 圆角       | 卡片 `12px`、按钮 `8px`、输入框 `8px`                   |
| 间距系统   | 基于 `4px` 网格，常用 `8/12/16/24/32/48px`              |
| 响应式断点 | `sm:640` / `md:768` / `lg:1024` / `xl:1280`             |
| 动画       | `framer-motion`，过渡时长 `200-300ms`                   |
| 暗色模式   | 默认深色，支持切换到浅色                                |

---

## 三、后端设计

### 3.1 整体架构

```
                    ┌─────────────────────┐
                    │   Cloudflare CDN    │  ← DDoS 防护 + SSL
                    └─────────┬───────────┘
                              │
              ┌───────────────┼───────────────┐
              ↓                               ↓
   ┌─────────────────┐            ┌───────────────────┐
   │  Next.js 前端    │            │  Fastify 网关服务  │
   │  (Dashboard/API) │            │  (API Proxy)       │
   │  端口: 3000      │            │  端口: 8000         │
   └────────┬────────┘            └────────┬──────────┘
            │                              │
            ↓                              ↓
   ┌─────────────────────────────────────────────┐
   │              共享基础设施层                    │
   │  ┌──────────┐  ┌───────┐  ┌───────────────┐ │
   │  │PostgreSQL│  │ Redis │  │ 消息队列(可选) │ │
   │  └──────────┘  └───────┘  └───────────────┘ │
   └─────────────────────────────────────────────┘
```

**两个独立服务**：

- **Next.js 服务**：负责前端页面 + Dashboard API（用户管理、Key管理、账单等）
- **Fastify 网关服务**：专门处理 AI API 转发，追求极致性能

### 3.2 网关服务设计 (Fastify Gateway)

#### 3.2.1 请求处理流水线

```
用户请求 /v1/chat/completions
    │
    ↓
[1] 认证中间件 ─── 校验 API Key → 获取用户信息
    │
    ↓
[2] 频率限制 ─── Redis 检查 RPM/TPM 是否超限
    │
    ↓
[3] 余额预扣 ─── Redis 预估扣款（基于 max_tokens）
    │
    ↓
[4] 内容审核 ─── 敏感词检测（可配置开关）
    │
    ↓
[5] 路由选择 ─── 根据 model 字段选择上游渠道
    │
    ↓
[6] 协议转换 ─── 将请求转为目标厂商格式
    │
    ↓
[7] 转发请求 ─── 发送到上游 API（支持重试/故障切换）
    │
    ↓
[8] 流式透传 ─── SSE 数据实时返回给用户
    │
    ↓
[9] 结算扣费 ─── 流结束后精确计算 Token，更新余额
    │
    ↓
[10] 日志记录 ─── 异步写入请求日志
```

#### 3.2.2 核心 API 端点

**网关 API（Fastify 服务 - 端口 8000）**：

| 方法   | 路径                         | 说明                     | 兼容         |
| ------ | ---------------------------- | ------------------------ | ------------ |
| POST   | `/v1/chat/completions`       | 聊天补全（核心接口）     | OpenAI 兼容  |
| POST   | `/v1/completions`            | 文本补全                 | OpenAI 兼容  |
| POST   | `/v1/embeddings`             | 文本嵌入                 | OpenAI 兼容  |
| POST   | `/v1/images/generations`     | 图片生成                 | OpenAI 兼容  |
| GET    | `/v1/models`                 | 获取可用模型列表         | OpenAI 兼容  |

**管理 API（Next.js 服务 - 端口 3000）**：

| 方法   | 路径                         | 说明                     | 认证方式     |
| ------ | ---------------------------- | ------------------------ | ------------ |
| POST   | `/api/auth/register`         | 用户注册                 | 无           |
| POST   | `/api/auth/login`            | 用户登录                 | 无           |
| GET    | `/api/user/profile`          | 获取用户信息             | Session/JWT  |
| GET    | `/api/keys`                  | 获取 Key 列表            | Session/JWT  |
| POST   | `/api/keys`                  | 创建 API Key             | Session/JWT  |
| PATCH  | `/api/keys/:id`              | 更新 Key（名称/限额）    | Session/JWT  |
| DELETE | `/api/keys/:id`              | 删除 Key                 | Session/JWT  |
| GET    | `/api/usage`                 | 获取用量统计             | Session/JWT  |
| GET    | `/api/usage/daily`           | 按天统计                 | Session/JWT  |
| GET    | `/api/usage/by-model`        | 按模型统计               | Session/JWT  |
| GET    | `/api/billing/balance`       | 查询余额                 | Session/JWT  |
| POST   | `/api/billing/topup`         | 发起充值                 | Session/JWT  |
| POST   | `/api/billing/redeem`        | 兑换码充值               | Session/JWT  |
| GET    | `/api/billing/transactions`  | 交易记录                 | Session/JWT  |
| POST   | `/api/billing/callback`      | 支付回调（易支付/Stripe）| 签名验证     |
| GET    | `/api/models`                | 管理端模型列表           | Session/JWT  |
| GET    | `/api/logs`                  | 请求日志                 | Session/JWT  |

**管理员 API（仅管理员可访问）**：

| 方法   | 路径                         | 说明                     |
| ------ | ---------------------------- | ------------------------ |
| GET    | `/api/admin/users`           | 用户管理                 |
| GET    | `/api/admin/channels`        | 渠道管理                 |
| POST   | `/api/admin/channels`        | 添加上游渠道             |
| PATCH  | `/api/admin/channels/:id`    | 编辑渠道                 |
| POST   | `/api/admin/models`          | 配置模型定价             |
| GET    | `/api/admin/stats`           | 全局统计                 |
| POST   | `/api/admin/redeem-codes`    | 生成兑换码               |
| POST   | `/api/admin/announcements`   | 发布公告                 |

#### 3.2.3 上游渠道适配器

每个 AI 厂商一个适配器，统一实现以下接口：

```typescript
interface ChannelAdapter {
  // 厂商标识
  provider: string;

  // 将 OpenAI 格式的请求转为该厂商的格式
  transformRequest(openaiRequest: ChatCompletionRequest): ProviderRequest;

  // 将该厂商的响应转为 OpenAI 格式
  transformResponse(providerResponse: any): ChatCompletionResponse;

  // 处理流式响应，逐块转换
  transformStreamChunk(chunk: string): string;

  // 计算该厂商的 Token 数
  countTokens(messages: Message[]): { input: number; output: number };

  // 构建请求头（含厂商 API Key）
  buildHeaders(channelConfig: Channel): Record<string, string>;

  // 获取请求目标 URL
  getEndpoint(channelConfig: Channel, model: string): string;
}
```

**已计划支持的适配器**：

| 适配器             | 对接厂商                          | 协议差异重点                    |
| ------------------ | --------------------------------- | ------------------------------- |
| OpenAIAdapter      | OpenAI, Azure OpenAI              | 原生兼容，无需转换              |
| AnthropicAdapter   | Anthropic (Claude)                | messages 格式不同，需转换       |
| GoogleAdapter      | Google Gemini (Vertex AI)         | 完全不同的请求格式              |
| DeepSeekAdapter    | DeepSeek                          | 兼容 OpenAI 格式               |
| OpenRouterAdapter  | OpenRouter（作为备用上游渠道）     | 兼容 OpenAI 格式               |

#### 3.2.4 计费引擎设计

```
┌─────────────────────────────────────────┐
│              计费流程                    │
│                                         │
│  请求进入 → 预估费用 → Redis 预扣款     │
│                ↓                        │
│         请求转发到上游                   │
│                ↓                        │
│         流式响应完毕                     │
│                ↓                        │
│  实际 Token 数 → 计算真实费用            │
│                ↓                        │
│  Redis 修正余额（退回多扣的部分）        │
│                ↓                        │
│  异步写入 PostgreSQL 交易记录            │
└─────────────────────────────────────────┘
```

**关键公式**：

```
实际费用 = (input_tokens × 模型输入单价 + output_tokens × 模型输出单价) × 渠道倍率
```

#### 3.2.5 频率限制策略

| 层级       | 限制维度         | 默认值         | 存储位置 |
| ---------- | ---------------- | -------------- | -------- |
| 全局       | 总请求/秒        | 1000 RPM       | Redis    |
| 用户级     | 每用户请求/分    | 60 RPM         | Redis    |
| Key 级     | 每Key请求/分     | 30 RPM         | Redis    |
| IP 级      | 每IP请求/分      | 20 RPM         | Redis    |

使用 Redis 滑动窗口算法实现。

### 3.3 后端目录结构

```
gateway/                          # Fastify 网关服务
├── src/
│   ├── index.ts                  # 入口文件
│   ├── config/
│   │   ├── env.ts                # 环境变量
│   │   └── models.ts             # 模型定价配置
│   ├── middleware/
│   │   ├── auth.ts               # API Key 认证
│   │   ├── rateLimit.ts          # 频率限制
│   │   ├── balance.ts            # 余额预扣
│   │   └── contentFilter.ts      # 内容审核
│   ├── adapters/                 # 上游厂商适配器
│   │   ├── base.ts               # 适配器基类
│   │   ├── openai.ts
│   │   ├── anthropic.ts
│   │   ├── google.ts
│   │   └── deepseek.ts
│   ├── routes/
│   │   ├── v1/
│   │   │   ├── chatCompletions.ts
│   │   │   ├── completions.ts
│   │   │   ├── embeddings.ts
│   │   │   └── models.ts
│   │   └── health.ts
│   ├── services/
│   │   ├── billing.ts            # 计费逻辑
│   │   ├── router.ts             # 路由选择
│   │   ├── tokenCounter.ts       # Token 计算
│   │   └── logger.ts             # 日志服务
│   └── utils/
│       ├── stream.ts             # SSE 流处理工具
│       ├── retry.ts              # 重试逻辑
│       └── crypto.ts             # 加密工具
├── Dockerfile
├── package.json
└── tsconfig.json
```

---

## 四、数据库设计

### 4.1 ER 关系图

```
users ─────┬──── api_keys
            │
            ├──── transactions
            │
            ├──── request_logs
            │
            └──── redeem_records

channels ──────── channel_models (多对多) ──── models

announcements（独立表）

redeem_codes（独立表）
```

### 4.2 详细表结构

#### 4.2.1 用户表 `users`

| 字段             | 类型                | 说明                              | 约束               |
| ---------------- | ------------------- | --------------------------------- | ------------------ |
| id               | UUID                | 主键                              | PK, DEFAULT uuid() |
| email            | VARCHAR(255)        | 邮箱（登录账号）                  | UNIQUE, NOT NULL   |
| password_hash    | VARCHAR(255)        | 密码哈希 (bcrypt)                 | NOT NULL           |
| username         | VARCHAR(100)        | 用户名                            | UNIQUE             |
| role             | ENUM                | 角色：`user` / `admin`            | DEFAULT 'user'     |
| balance          | DECIMAL(12,6)       | 账户余额（元）                    | DEFAULT 0.000000   |
| status           | ENUM                | 状态：`active`/`banned`/`pending` | DEFAULT 'active'   |
| email_verified   | BOOLEAN             | 邮箱是否验证                      | DEFAULT false      |
| invitation_code  | VARCHAR(50)         | 邀请码（谁邀请的）                | NULLABLE           |
| quota_limit      | DECIMAL(12,6)       | 月消费上限（0=不限）              | DEFAULT 0          |
| created_at       | TIMESTAMP           | 创建时间                          | DEFAULT NOW()      |
| updated_at       | TIMESTAMP           | 更新时间                          | AUTO UPDATE        |

**索引**：`email`(唯一), `username`(唯一), `status`

#### 4.2.2 API Key 表 `api_keys`

| 字段             | 类型                | 说明                              | 约束               |
| ---------------- | ------------------- | --------------------------------- | ------------------ |
| id               | UUID                | 主键                              | PK                 |
| user_id          | UUID                | 所属用户                          | FK → users.id      |
| name             | VARCHAR(100)        | Key 名称（用户自定义）            | NOT NULL           |
| key_hash         | VARCHAR(255)        | Key 的哈希值（存储用）            | UNIQUE, NOT NULL   |
| key_prefix       | VARCHAR(20)         | Key 前缀（展示用，如 `sk-or_...`）| NOT NULL           |
| status           | ENUM                | 状态：`active`/`disabled`         | DEFAULT 'active'   |
| quota_limit      | DECIMAL(12,6)       | 此 Key 的额度上限（0=跟随用户）   | DEFAULT 0          |
| quota_used       | DECIMAL(12,6)       | 此 Key 已消耗额度                 | DEFAULT 0          |
| rpm_limit        | INT                 | 每分钟请求限制（0=默认）          | DEFAULT 0          |
| allowed_models   | TEXT                | 允许使用的模型（JSON 数组/null=全部）| NULLABLE         |
| expires_at       | TIMESTAMP           | 过期时间（null=永不过期）         | NULLABLE           |
| last_used_at     | TIMESTAMP           | 最后使用时间                      | NULLABLE           |
| created_at       | TIMESTAMP           | 创建时间                          | DEFAULT NOW()      |

**索引**：`key_hash`(唯一), `user_id`, `status`

#### 4.2.3 上游渠道表 `channels`

| 字段             | 类型                | 说明                              | 约束               |
| ---------------- | ------------------- | --------------------------------- | ------------------ |
| id               | SERIAL              | 主键                              | PK                 |
| name             | VARCHAR(100)        | 渠道名称（如"OpenAI 主号"）       | NOT NULL           |
| provider         | VARCHAR(50)         | 厂商标识（openai/anthropic/...）  | NOT NULL           |
| api_key          | TEXT                | 加密存储的厂商 API Key            | NOT NULL           |
| base_url         | VARCHAR(500)        | API 基础地址                      | NOT NULL           |
| status           | ENUM                | 状态：`active`/`disabled`/`error` | DEFAULT 'active'   |
| priority         | INT                 | 优先级（数字越小优先级越高）      | DEFAULT 100        |
| weight           | INT                 | 负载均衡权重                      | DEFAULT 1          |
| rate_limit       | INT                 | 此渠道的 RPM 上限                 | DEFAULT 60         |
| cost_multiplier  | DECIMAL(6,4)        | 成本倍率（相对于官方价格）        | DEFAULT 1.0000     |
| balance          | DECIMAL(12,2)       | 渠道余额（监控用）                | NULLABLE           |
| tested_at        | TIMESTAMP           | 最后测试时间                      | NULLABLE           |
| error_count      | INT                 | 连续错误次数                      | DEFAULT 0          |
| created_at       | TIMESTAMP           | 创建时间                          | DEFAULT NOW()      |
| updated_at       | TIMESTAMP           | 更新时间                          | AUTO UPDATE        |

**索引**：`provider`, `status`, `priority`

#### 4.2.4 模型配置表 `models`

| 字段              | 类型                | 说明                              | 约束               |
| ----------------- | ------------------- | --------------------------------- | ------------------ |
| id                | VARCHAR(100)        | 模型ID（如 `gpt-4o`）            | PK                 |
| display_name      | VARCHAR(200)        | 展示名称                          | NOT NULL           |
| provider          | VARCHAR(50)         | 所属厂商                          | NOT NULL           |
| category          | ENUM                | 类别：`chat`/`completion`/`embedding`/`image` | NOT NULL |
| input_price       | DECIMAL(10,6)       | 输入价格（$/1K tokens）           | NOT NULL           |
| output_price      | DECIMAL(10,6)       | 输出价格（$/1K tokens）           | NOT NULL           |
| sell_multiplier   | DECIMAL(6,4)        | 售卖倍率（在成本基础上加成）      | DEFAULT 1.3000     |
| context_length    | INT                 | 最大上下文长度                    | NOT NULL           |
| max_output        | INT                 | 最大输出 Token                    | NULLABLE           |
| supports_vision   | BOOLEAN             | 是否支持图片输入                  | DEFAULT false      |
| supports_tools    | BOOLEAN             | 是否支持 Function Calling         | DEFAULT false      |
| supports_stream   | BOOLEAN             | 是否支持流式                      | DEFAULT true       |
| status            | ENUM                | 状态：`active`/`deprecated`       | DEFAULT 'active'   |
| tags              | TEXT                | 标签（JSON 数组，如 ["热门","新"]）| NULLABLE          |
| sort_order        | INT                 | 排序权重                          | DEFAULT 0          |
| created_at        | TIMESTAMP           | 创建时间                          | DEFAULT NOW()      |
| updated_at        | TIMESTAMP           | 更新时间                          | AUTO UPDATE        |

**索引**：`provider`, `category`, `status`

#### 4.2.5 渠道-模型关联表 `channel_models`

| 字段             | 类型                | 说明                              | 约束               |
| ---------------- | ------------------- | --------------------------------- | ------------------ |
| channel_id       | INT                 | 渠道ID                            | FK → channels.id   |
| model_id         | VARCHAR(100)        | 模型ID                            | FK → models.id     |
| upstream_model_id| VARCHAR(100)        | 上游实际模型名（可能不同）        | NULLABLE           |

**主键**：`(channel_id, model_id)` 联合主键

#### 4.2.6 交易记录表 `transactions`

| 字段             | 类型                | 说明                              | 约束               |
| ---------------- | ------------------- | --------------------------------- | ------------------ |
| id               | BIGSERIAL           | 主键                              | PK                 |
| user_id          | UUID                | 用户ID                            | FK → users.id      |
| type             | ENUM                | 类型：`topup`/`consume`/`refund`/`gift`/`redeem` | NOT NULL |
| amount           | DECIMAL(12,6)       | 金额（正=充值，负=消费）          | NOT NULL           |
| balance_after    | DECIMAL(12,6)       | 交易后余额                        | NOT NULL           |
| description      | VARCHAR(500)        | 描述（如"gpt-4o 调用 1234 tokens"）| NULLABLE          |
| related_log_id   | BIGINT              | 关联的请求日志ID（消费时）        | NULLABLE           |
| payment_id       | VARCHAR(200)        | 第三方支付订单号（充值时）        | NULLABLE           |
| created_at       | TIMESTAMP           | 创建时间                          | DEFAULT NOW()      |

**索引**：`user_id + created_at`(组合), `type`, `payment_id`

#### 4.2.7 请求日志表 `request_logs`

| 字段             | 类型                | 说明                              | 约束               |
| ---------------- | ------------------- | --------------------------------- | ------------------ |
| id               | BIGSERIAL           | 主键                              | PK                 |
| user_id          | UUID                | 用户ID                            | FK → users.id      |
| api_key_id       | UUID                | 使用的 Key ID                     | FK → api_keys.id   |
| channel_id       | INT                 | 使用的渠道ID                      | FK → channels.id   |
| model            | VARCHAR(100)        | 请求的模型                        | NOT NULL           |
| endpoint         | VARCHAR(100)        | 请求的端点路径                    | NOT NULL           |
| status_code      | INT                 | HTTP 状态码                       | NOT NULL           |
| input_tokens     | INT                 | 输入 Token 数                     | DEFAULT 0          |
| output_tokens    | INT                 | 输出 Token 数                     | DEFAULT 0          |
| cost             | DECIMAL(12,6)       | 实际费用（元）                    | DEFAULT 0          |
| upstream_cost    | DECIMAL(12,6)       | 上游成本（元）                    | DEFAULT 0          |
| latency_ms       | INT                 | 响应延迟（毫秒）                  | DEFAULT 0          |
| ttft_ms          | INT                 | 首 Token 延迟（毫秒）             | NULLABLE           |
| ip_address       | VARCHAR(50)         | 请求IP                            | NULLABLE           |
| user_agent       | VARCHAR(500)        | User-Agent                        | NULLABLE           |
| is_stream        | BOOLEAN             | 是否流式请求                      | DEFAULT false      |
| error_message    | TEXT                | 错误信息（如有）                  | NULLABLE           |
| created_at       | TIMESTAMP           | 请求时间                          | DEFAULT NOW()      |

**索引**：`user_id + created_at`(组合), `model`, `channel_id`, `created_at`

> **注意**：此表数据量增长极快，建议：
> - 按月做表分区（Partition by Range on created_at）
> - 超过 90 天的数据归档到冷存储

#### 4.2.8 兑换码表 `redeem_codes`

| 字段             | 类型                | 说明                              | 约束               |
| ---------------- | ------------------- | --------------------------------- | ------------------ |
| id               | SERIAL              | 主键                              | PK                 |
| code             | VARCHAR(50)         | 兑换码                            | UNIQUE, NOT NULL   |
| amount           | DECIMAL(12,6)       | 面额（元）                        | NOT NULL           |
| status           | ENUM                | 状态：`unused`/`used`/`expired`   | DEFAULT 'unused'   |
| used_by          | UUID                | 使用者                            | FK → users.id      |
| used_at          | TIMESTAMP           | 使用时间                          | NULLABLE           |
| expires_at       | TIMESTAMP           | 过期时间                          | NULLABLE           |
| batch_id         | VARCHAR(50)         | 批次号（方便管理）                | NULLABLE           |
| created_at       | TIMESTAMP           | 创建时间                          | DEFAULT NOW()      |

**索引**：`code`(唯一), `status`, `batch_id`

#### 4.2.9 公告表 `announcements`

| 字段             | 类型                | 说明                              | 约束               |
| ---------------- | ------------------- | --------------------------------- | ------------------ |
| id               | SERIAL              | 主键                              | PK                 |
| title            | VARCHAR(200)        | 标题                              | NOT NULL           |
| content          | TEXT                | 内容（Markdown）                  | NOT NULL           |
| type             | ENUM                | 类型：`info`/`warning`/`success`  | DEFAULT 'info'     |
| is_pinned        | BOOLEAN             | 是否置顶                          | DEFAULT false      |
| published_at     | TIMESTAMP           | 发布时间                          | DEFAULT NOW()      |
| created_at       | TIMESTAMP           | 创建时间                          | DEFAULT NOW()      |

#### 4.2.10 每日统计汇总表 `daily_stats`

> 为了避免每次看仪表盘都做大量聚合查询，我们用定时任务每天汇总一次。

| 字段             | 类型                | 说明                              | 约束               |
| ---------------- | ------------------- | --------------------------------- | ------------------ |
| id               | BIGSERIAL           | 主键                              | PK                 |
| user_id          | UUID                | 用户ID                            | FK → users.id      |
| date             | DATE                | 统计日期                          | NOT NULL           |
| model            | VARCHAR(100)        | 模型名                            | NOT NULL           |
| request_count    | INT                 | 请求次数                          | DEFAULT 0          |
| input_tokens     | BIGINT              | 总输入 Token                      | DEFAULT 0          |
| output_tokens    | BIGINT              | 总输出 Token                      | DEFAULT 0          |
| total_cost       | DECIMAL(12,6)       | 总费用                            | DEFAULT 0          |
| upstream_cost    | DECIMAL(12,6)       | 总上游成本                        | DEFAULT 0          |

**主键/唯一约束**：`(user_id, date, model)` 联合唯一  
**索引**：`user_id + date`, `date`

### 4.3 Redis 数据结构设计

| Key 模式                           | 类型     | 说明                           | TTL        |
| ---------------------------------- | -------- | ------------------------------ | ---------- |
| `balance:{user_id}`               | STRING   | 用户实时余额缓存               | 无（持久） |
| `ratelimit:{key_id}:{minute}`     | STRING   | Key 级别分钟计数器             | 120s       |
| `ratelimit:ip:{ip}:{minute}`      | STRING   | IP 级别分钟计数器              | 120s       |
| `channel:status:{channel_id}`     | STRING   | 渠道健康状态                   | 300s       |
| `channel:errors:{channel_id}`     | STRING   | 渠道连续错误计数               | 600s       |
| `apikey:{key_hash}`               | HASH     | Key 信息缓存(user_id,status等) | 300s       |
| `model:pricing`                   | HASH     | 全部模型定价缓存               | 600s       |
| `pending_cost:{request_id}`       | STRING   | 预扣费用（流式请求期间）       | 300s       |

### 4.4 Prisma Schema 概览

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum UserRole {
  user
  admin
}

enum UserStatus {
  active
  banned
  pending
}

enum KeyStatus {
  active
  disabled
}

enum ChannelStatus {
  active
  disabled
  error
}

enum ModelCategory {
  chat
  completion
  embedding
  image
}

enum TransactionType {
  topup
  consume
  refund
  gift
  redeem
}

model User {
  id             String        @id @default(uuid())
  email          String        @unique
  passwordHash   String        @map("password_hash")
  username       String?       @unique
  role           UserRole      @default(user)
  balance        Decimal       @default(0) @db.Decimal(12, 6)
  status         UserStatus    @default(active)
  emailVerified  Boolean       @default(false) @map("email_verified")
  invitationCode String?       @map("invitation_code")
  quotaLimit     Decimal       @default(0) @db.Decimal(12, 6) @map("quota_limit")
  createdAt      DateTime      @default(now()) @map("created_at")
  updatedAt      DateTime      @updatedAt @map("updated_at")

  apiKeys        ApiKey[]
  transactions   Transaction[]
  requestLogs    RequestLog[]
  dailyStats     DailyStat[]

  @@map("users")
}

model ApiKey {
  id            String     @id @default(uuid())
  userId        String     @map("user_id")
  name          String
  keyHash       String     @unique @map("key_hash")
  keyPrefix     String     @map("key_prefix")
  status        KeyStatus  @default(active)
  quotaLimit    Decimal    @default(0) @db.Decimal(12, 6) @map("quota_limit")
  quotaUsed     Decimal    @default(0) @db.Decimal(12, 6) @map("quota_used")
  rpmLimit      Int        @default(0) @map("rpm_limit")
  allowedModels String?    @map("allowed_models")
  expiresAt     DateTime?  @map("expires_at")
  lastUsedAt    DateTime?  @map("last_used_at")
  createdAt     DateTime   @default(now()) @map("created_at")

  user          User       @relation(fields: [userId], references: [id])
  requestLogs   RequestLog[]

  @@map("api_keys")
}

model Channel {
  id             Int            @id @default(autoincrement())
  name           String
  provider       String
  apiKey         String         @map("api_key")
  baseUrl        String         @map("base_url")
  status         ChannelStatus  @default(active)
  priority       Int            @default(100)
  weight         Int            @default(1)
  rateLimit      Int            @default(60) @map("rate_limit")
  costMultiplier Decimal        @default(1.0) @db.Decimal(6, 4) @map("cost_multiplier")
  balance        Decimal?       @db.Decimal(12, 2)
  testedAt       DateTime?      @map("tested_at")
  errorCount     Int            @default(0) @map("error_count")
  createdAt      DateTime       @default(now()) @map("created_at")
  updatedAt      DateTime       @updatedAt @map("updated_at")

  channelModels  ChannelModel[]
  requestLogs    RequestLog[]

  @@map("channels")
}

model ModelConfig {
  id             String        @id
  displayName    String        @map("display_name")
  provider       String
  category       ModelCategory
  inputPrice     Decimal       @db.Decimal(10, 6) @map("input_price")
  outputPrice    Decimal       @db.Decimal(10, 6) @map("output_price")
  sellMultiplier Decimal       @default(1.3) @db.Decimal(6, 4) @map("sell_multiplier")
  contextLength  Int           @map("context_length")
  maxOutput      Int?          @map("max_output")
  supportsVision Boolean       @default(false) @map("supports_vision")
  supportsTools  Boolean       @default(false) @map("supports_tools")
  supportsStream Boolean       @default(true) @map("supports_stream")
  status         String        @default("active")
  tags           String?
  sortOrder      Int           @default(0) @map("sort_order")
  createdAt      DateTime      @default(now()) @map("created_at")
  updatedAt      DateTime      @updatedAt @map("updated_at")

  channelModels  ChannelModel[]

  @@map("models")
}

model ChannelModel {
  channelId       Int          @map("channel_id")
  modelId         String       @map("model_id")
  upstreamModelId String?      @map("upstream_model_id")

  channel         Channel      @relation(fields: [channelId], references: [id])
  model           ModelConfig  @relation(fields: [modelId], references: [id])

  @@id([channelId, modelId])
  @@map("channel_models")
}

model Transaction {
  id           BigInt          @id @default(autoincrement())
  userId       String          @map("user_id")
  type         TransactionType
  amount       Decimal         @db.Decimal(12, 6)
  balanceAfter Decimal         @db.Decimal(12, 6) @map("balance_after")
  description  String?
  relatedLogId BigInt?         @map("related_log_id")
  paymentId    String?         @map("payment_id")
  createdAt    DateTime        @default(now()) @map("created_at")

  user         User            @relation(fields: [userId], references: [id])

  @@index([userId, createdAt])
  @@map("transactions")
}

model RequestLog {
  id           BigInt    @id @default(autoincrement())
  userId       String    @map("user_id")
  apiKeyId     String    @map("api_key_id")
  channelId    Int       @map("channel_id")
  model        String
  endpoint     String
  statusCode   Int       @map("status_code")
  inputTokens  Int       @default(0) @map("input_tokens")
  outputTokens Int       @default(0) @map("output_tokens")
  cost         Decimal   @default(0) @db.Decimal(12, 6)
  upstreamCost Decimal   @default(0) @db.Decimal(12, 6) @map("upstream_cost")
  latencyMs    Int       @default(0) @map("latency_ms")
  ttftMs       Int?      @map("ttft_ms")
  ipAddress    String?   @map("ip_address")
  userAgent    String?   @map("user_agent")
  isStream     Boolean   @default(false) @map("is_stream")
  errorMessage String?   @map("error_message")
  createdAt    DateTime  @default(now()) @map("created_at")

  user         User      @relation(fields: [userId], references: [id])
  apiKey       ApiKey    @relation(fields: [apiKeyId], references: [id])
  channel      Channel   @relation(fields: [channelId], references: [id])

  @@index([userId, createdAt])
  @@index([model])
  @@index([createdAt])
  @@map("request_logs")
}

model DailyStat {
  id           BigInt   @id @default(autoincrement())
  userId       String   @map("user_id")
  date         DateTime @db.Date
  model        String
  requestCount Int      @default(0) @map("request_count")
  inputTokens  BigInt   @default(0) @map("input_tokens")
  outputTokens BigInt   @default(0) @map("output_tokens")
  totalCost    Decimal  @default(0) @db.Decimal(12, 6) @map("total_cost")
  upstreamCost Decimal  @default(0) @db.Decimal(12, 6) @map("upstream_cost")

  user         User     @relation(fields: [userId], references: [id])

  @@unique([userId, date, model])
  @@index([userId, date])
  @@map("daily_stats")
}

model RedeemCode {
  id        Int       @id @default(autoincrement())
  code      String    @unique
  amount    Decimal   @db.Decimal(12, 6)
  status    String    @default("unused")
  usedBy    String?   @map("used_by")
  usedAt    DateTime? @map("used_at")
  expiresAt DateTime? @map("expires_at")
  batchId   String?   @map("batch_id")
  createdAt DateTime  @default(now()) @map("created_at")

  @@index([status])
  @@map("redeem_codes")
}

model Announcement {
  id          Int      @id @default(autoincrement())
  title       String
  content     String
  type        String   @default("info")
  isPinned    Boolean  @default(false) @map("is_pinned")
  publishedAt DateTime @default(now()) @map("published_at")
  createdAt   DateTime @default(now()) @map("created_at")

  @@map("announcements")
}
```

---

## 五、部署架构

### 5.1 Docker Compose 服务编排

```yaml
services:
  # 前端 + 管理API
  web:
    build: ./web
    ports: ["3000:3000"]
    depends_on: [postgres, redis]

  # API 网关
  gateway:
    build: ./gateway
    ports: ["8000:8000"]
    depends_on: [postgres, redis]

  # 数据库
  postgres:
    image: postgres:16-alpine
    volumes: ["pgdata:/var/lib/postgresql/data"]
    ports: ["5432:5432"]

  # 缓存
  redis:
    image: redis:7-alpine
    volumes: ["redisdata:/data"]
    ports: ["6379:6379"]

  # 反向代理
  nginx:
    image: nginx:alpine
    ports: ["80:80", "443:443"]
    depends_on: [web, gateway]
```

### 5.2 域名规划

| 子域名                | 指向           | 用途                  |
| --------------------- | -------------- | --------------------- |
| `orouter.com`         | web:3000       | 落地页 + 控制台       |
| `api.orouter.com`     | gateway:8000   | API 网关（开发者调用）|

---

## 六、安全设计

| 安全项         | 方案                                              |
| -------------- | ------------------------------------------------- |
| API Key 存储   | 仅存储 SHA-256 哈希，原始 Key 只在创建时展示一次  |
| 厂商 Key 存储  | AES-256 加密存储，解密密钥在环境变量中            |
| 密码存储       | bcrypt (cost=12)                                  |
| 传输安全       | 全站 HTTPS (Let's Encrypt)                        |
| SQL 注入       | Prisma ORM 参数化查询                             |
| XSS            | Next.js 自带转义 + CSP Header                     |
| DDoS           | Cloudflare 防护                                   |
| 敏感词过滤     | 网关层 Hook，可接入第三方审核 API                 |

---

## 七、MVP 开发优先级

| 优先级 | 功能模块                         | 预计工时    |
| ------ | -------------------------------- | ----------- |
| P0     | API 网关（chat/completions）     | 3-4 天      |
| P0     | 用户注册/登录                    | 1 天        |
| P0     | API Key 创建与认证               | 1-2 天      |
| P0     | 计费引擎（预扣+结算）           | 2-3 天      |
| P1     | 控制台概览 + 用量统计            | 2 天        |
| P1     | 充值（易支付/Stripe）            | 2-3 天      |
| P1     | 落地页                           | 1-2 天      |
| P2     | Playground 试用场                | 2 天        |
| P2     | 管理员后台                       | 2-3 天      |
| P2     | 内容审核 + 频率限制完善          | 1-2 天      |
| P3     | 邀请码系统、兑换码               | 1 天        |
| P3     | 模型智能路由                     | 2 天        |
