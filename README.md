# ORouter - 类 OpenRouter AI 模型聚合平台

> 项目交接文档  
> 创建时间：2026年3月  
> 项目状态：**基础架构已完成，核心功能开发中**

---

## 📦 交接方式

本项目已配置 Git 版本控制，推荐通过 **GitHub** 进行交接：

| 文档 | 用途 |
|-----|------|
| `GITHUB.md` | **GitHub 使用指南** - 如何创建仓库、推送代码、设置 Token |
| `SETUP.md` | 新电脑环境配置完整指南 |
| `HANDOVER.md` | 项目交接清单和待开发功能 |

**快速开始**：
```bash
# 1. 按 GITHUB.md 创建 GitHub 仓库并推送代码
# 2. 交接人在新电脑上克隆仓库
git clone https://github.com/你的用户名/orouter.git

# 3. 按 SETUP.md 配置环境
```

---

## 一、项目概述

### 1.1 项目定位
ORouter 是一个类 OpenRouter 的 AI 模型聚合平台，提供：
- 统一 API 接口（兼容 OpenAI 格式）
- 多模型接入（OpenAI、Anthropic、Google、DeepSeek 等）
- 计费与额度管理
- 开发者控制台

### 1.2 技术架构

```
┌─────────────────────────────────────────────────────────┐
│                     用户 / 开发者                        │
└─────────────────────────────────────────────────────────┘
                            │
            ┌───────────────┴───────────────┐
            ↓                               ↓
┌──────────────────────┐      ┌──────────────────────────┐
│   Next.js 前端服务    │      │   Fastify 网关服务       │
│   (管理控制台)        │      │   (API 代理转发)         │
│   端口: 3000          │      │   端口: 8000             │
└──────────┬───────────┘      └──────────┬─────────────┘
           │                               │
           └───────────────┬───────────────┘
                           │
           ┌───────────────┴───────────────┐
           ↓                               ↓
    ┌──────────────┐           ┌─────────────────┐
    │  PostgreSQL   │           │      Redis      │
    │  (用户数据)    │           │   (缓存/限频)    │
    └───────────────┘           └─────────────────┘
```

### 1.3 已完成部分 ✅

| 模块 | 状态 | 说明 |
|------|------|------|
| 项目初始化 | ✅ 完成 | Next.js + Fastify 双服务结构 |
| 数据库设计 | ✅ 完成 | 10 张表，Prisma Schema 已定义 |
| 数据库迁移 | ✅ 完成 | PostgreSQL 表结构已创建 |
| 共享工具库 | ✅ 完成 | Prisma、Redis、Auth、Utils |
| 网关服务框架 | ⚠️ 空目录 | 目录结构已创建，代码待开发 |
| 前端控制台 | ⚠️ 待开发 | 基础页面待创建 |
| 认证系统 | ⚠️ 待开发 | 登录/注册 API 待实现 |
| 网关 API 转发 | ⚠️ 待开发 | SSE 流式转发待实现 |
| 计费引擎 | ⚠️ 待开发 | Redis 预扣+结算待实现 |

---

## 二、代码结构说明

### 2.1 目录结构

```
orouter/
├── docker-compose.yml          # Docker 编排（PostgreSQL + Redis）
├── docs/
│   └── design.md               # 详细设计文档（含表结构、API 设计）
├── gateway/                    # Fastify 网关服务（⚠️ 核心待开发）
│   ├── package.json            # 依赖配置
│   ├── tsconfig.json
│   └── src/
│       ├── adapters/           # 上游厂商适配器
│       ├── config/             # 配置
│       ├── middleware/         # 中间件（认证、限频、计费）
│       ├── routes/v1/          # API 路由
│       ├── services/           # 业务逻辑
│       └── utils/              # 工具函数
└── web/                        # Next.js 前端 + 管理 API
    ├── .env                    # 本地环境变量
    ├── .env.example            # 环境变量模板
    ├── package.json
    ├── prisma/
    │   ├── schema.prisma       # 数据库 Schema（✅ 已定义）
    │   ├── config.ts           # Prisma 配置
    │   └── migrations/         # 数据库迁移文件
    └── src/
        ├── lib/                # 共享工具库（✅ 已完成）
        │   ├── prisma.ts       # Prisma 客户端
        │   ├── redis.ts        # Redis 客户端
        │   ├── auth.ts         # 认证工具（密码/JWT/API Key）
        │   └── utils.ts        # 通用工具函数
        └── app/                # Next.js 页面（⚠️ 待开发）
```

### 2.2 已完成的代码文件

| 文件路径 | 功能 | 状态 |
|---------|------|------|
| `web/prisma/schema.prisma` | 数据库表结构定义 | ✅ |
| `web/src/lib/prisma.ts` | Prisma 客户端单例 | ✅ |
| `web/src/lib/redis.ts` | Redis 客户端单例 | ✅ |
| `web/src/lib/auth.ts` | 密码哈希、JWT、API Key 生成 | ✅ |
| `web/src/lib/utils.ts` | 通用工具函数 | ✅ |

---

## 三、数据库说明

### 3.1 已创建的表（共 10 张）

| 表名 | 用途 | 核心字段 |
|-----|------|---------|
| `users` | 用户表 | id, email, password_hash, balance, role |
| `api_keys` | API Key 管理 | user_id, key_hash, key_prefix, quota_limit |
| `channels` | 上游渠道 | provider, api_key, base_url, status, cost_multiplier |
| `models` | 模型配置 | id, input_price, output_price, sell_multiplier, context_length |
| `channel_models` | 渠道-模型关联 | channel_id, model_id, upstream_model_id |
| `transactions` | 交易记录 | user_id, type, amount, balance_after |
| `request_logs` | 请求日志 | user_id, model, input_tokens, output_tokens, cost, latency_ms |
| `daily_stats` | 每日统计汇总 | user_id, date, model, request_count, total_cost |
| `redeem_codes` | 兑换码 | code, amount, status |
| `announcements` | 公告 | title, content, is_pinned |

### 3.2 关键业务逻辑

**计费流程**（需实现）：
```
1. 请求进入 → Redis 预估扣费（基于 max_tokens）
2. 请求转发到上游
3. 流式响应完毕 → 计算实际 Token
4. Redis 修正余额（退回多扣的部分）
5. 异步写入 PostgreSQL 交易记录
```

---

## 四、环境配置

### ⚠️ 新电脑交接说明

**交接人在新电脑上配置环境，请按以下步骤操作：**

1. **详细环境配置指南** → 查看 `SETUP.md` 文档
2. **快速环境检查** → 运行 `./scripts/check-env.sh`
3. **交接清单确认** → 查看 `HANDOVER.md` 文档

### 4.1 环境要求

| 软件 | 版本 | 安装方式 |
|-----|------|---------|
| Node.js | 18+ | `brew install node` |
| PostgreSQL | 16 | `brew install postgresql@16` |
| Redis | 7 | `brew install redis` |

### 4.2 新电脑配置步骤速览

```bash
# 1. 安装 Homebrew（如未安装）
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# 2. 安装依赖软件
brew install node postgresql@16 redis

# 3. 启动服务
brew services start postgresql@16
brew services start redis

# 4. 创建数据库
createdb orouter

# 5. 进入项目，安装依赖
cd /path/to/orouter
cd web && npm install
cd ../gateway && npm install

# 6. 配置环境变量
cd ../web && cp .env.example .env
# 编辑 .env 文件，填入正确的数据库连接

# 7. 数据库迁移
npx prisma migrate dev
npx prisma db seed  # 导入初始数据

# 8. 启动服务
npm run dev  # 在 web 目录
```

**详细步骤请参考：** `SETUP.md`

### 4.3 环境检查脚本

```bash
# 运行环境检查脚本，验证配置是否正确
./scripts/check-env.sh
```

该脚本会检查：
- Node.js 版本
- PostgreSQL 和 Redis 服务状态
- 数据库是否存在
- 项目依赖是否安装
- 环境变量是否配置
- 端口占用情况

### 4.4 已配置的环境变量（示例）

编辑 `web/.env` 文件：

```env
# 数据库连接（根据你的环境修改）
DATABASE_URL="postgresql://username@localhost:5432/orouter?schema=public"

# Redis 连接
REDIS_URL="redis://localhost:6379"

# NextAuth 配置（必须修改！）
NEXTAUTH_SECRET="your-random-secret-here"
NEXTAUTH_URL="http://localhost:3000"

# JWT 密钥（必须修改！）
JWT_SECRET="your-jwt-secret-here"

# 网关服务地址
GATEWAY_URL="http://localhost:8000"
```

**生成随机密钥：**
```bash
openssl rand -base64 32
```

---

## 五、待完成的功能清单

### 优先级：P0（核心，必须先做）

| 功能 | 位置 | 说明 | 预估工时 |
|-----|------|------|---------|
| 网关入口文件 | `gateway/src/index.ts` | Fastify 启动、路由注册 | 0.5 天 |
| 认证中间件 | `gateway/src/middleware/auth.ts` | API Key 校验 | 1 天 |
| 限频中间件 | `gateway/src/middleware/rateLimit.ts` | Redis RPM 限制 | 0.5 天 |
| OpenAI 适配器 | `gateway/src/adapters/openai.ts` | 请求/响应转换 | 1 天 |
| SSE 流式转发 | `gateway/src/services/stream.ts` | 核心功能 | 1 天 |
| 计费预扣 | `gateway/src/middleware/billing.ts` | Redis 预估扣费 | 1 天 |
| 用户注册/登录 API | `web/src/app/api/auth/*` | NextAuth 配置 | 1 天 |

### 优先级：P1（重要，基础功能）

| 功能 | 位置 | 说明 | 预估工时 |
|-----|------|------|---------|
| 控制台首页 | `web/src/app/dashboard/page.tsx` | 仪表盘数据展示 | 1 天 |
| API Key 管理页面 | `web/src/app/dashboard/api-keys/*` | 创建/查看/删除 Key | 1 天 |
| 用量统计页面 | `web/src/app/dashboard/usage/*` | 图表展示 | 1 天 |
| 充值功能 | `web/src/app/dashboard/billing/*` | 支付对接 | 2 天 |
| 渠道管理 API | `web/src/app/api/admin/channels/*` | 添加/编辑上游渠道 | 1 天 |

### 优先级：P2（增值功能）

| 功能 | 说明 |
|-----|------|
| Anthropic 适配器 | Claude 模型接入 |
| Google 适配器 | Gemini 模型接入 |
| 落地页 | 营销页面 |
| Playground 试用场 | 在线测试模型 |
| 敏感词过滤 | 内容审核 |
| 兑换码系统 | 营销活动 |

---

## 六、核心代码开发指南

### 6.1 网关服务开发重点

**文件：`gateway/src/index.ts`**
需要实现：
- Fastify 启动配置
- CORS 支持
- 路由注册
- 错误处理

**文件：`gateway/src/routes/v1/chatCompletions.ts`**
需要实现：
- `/v1/chat/completions` 端点
- 流式/非流式请求处理
- 上游厂商路由选择

**文件：`gateway/src/services/billing.ts`**
需要实现：
- 预估费用计算
- Redis 预扣
- 实际费用结算
- 交易记录写入

### 6.2 已有工具函数使用

```typescript
// 认证相关（web/src/lib/auth.ts）
import { generateApiKey, hashApiKey, hashPassword } from "@/lib/auth";

// 数据库操作（web/src/lib/prisma.ts）
import { prisma } from "@/lib/prisma";
const user = await prisma.user.findUnique({ where: { email } });

// Redis 操作（web/src/lib/redis.ts）
import { redis } from "@/lib/redis";
await redis.set(`balance:${userId}`, balance);

// 工具函数（web/src/lib/utils.ts）
import { formatCurrency, formatTokens, cn } from "@/lib/utils";
```

---

## 七、API 接口设计

### 7.1 网关 API（Fastify - 端口 8000）

| 方法 | 路径 | 说明 |
|-----|------|------|
| POST | `/v1/chat/completions` | 聊天补全（核心接口） |
| GET | `/v1/models` | 获取可用模型列表 |

### 7.2 管理 API（Next.js - 端口 3000）

| 方法 | 路径 | 说明 |
|-----|------|------|
| POST | `/api/auth/register` | 用户注册 |
| POST | `/api/auth/login` | 用户登录 |
| GET | `/api/keys` | 获取 Key 列表 |
| POST | `/api/keys` | 创建 API Key |
| GET | `/api/usage` | 用量统计 |
| GET | `/api/billing/balance` | 查询余额 |

详细 API 设计请参考 `docs/design.md`

---

## 八、交接检查清单

接手人需要确认：

- [ ] 已克隆项目代码
- [ ] 已安装 Node.js 和 npm
- [ ] 已安装 PostgreSQL 和 Redis
- [ ] 已创建数据库 `orouter`
- [ ] 已复制 `.env.example` 为 `.env` 并修改配置
- [ ] 已运行 `npm install` 安装依赖
- [ ] 已运行 `npx prisma migrate dev` 创建表
- [ ] 已运行 `npx prisma generate` 生成客户端
- [ ] 能成功启动 `web` 服务（`npm run dev`）
- [ ] 能成功启动 `gateway` 服务（开发完成后）

---

## 九、常见问题

### Q: 数据库迁移失败？
```bash
# 检查 PostgreSQL 是否运行
brew services list | grep postgresql

# 手动创建数据库
createdb orouter

# 重新运行迁移
cd web && npx prisma migrate dev
```

### Q: Redis 连接失败？
```bash
# 检查 Redis 是否运行
brew services list | grep redis
redis-cli ping  # 应返回 PONG
```

### Q: 类型错误 "Cannot find module '@prisma/client'"？
```bash
cd web && npx prisma generate
```

---

## 十、联系方式

如有问题，请联系前开发者。

---

**最后更新：2026年3月30日**
