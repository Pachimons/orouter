# 项目交接清单 - ORouter

> 本文档用于确保项目交接完整，接手人可按此清单逐一确认。

---

## 一、交付物清单

### 1.1 源代码文件

| 路径 | 说明 | 状态 |
|-----|------|------|
| `README.md` | 项目总览和交接文档 | ✅ |
| `docker-compose.yml` | Docker 编排配置 | ✅ |
| `docs/design.md` | 详细设计文档 | ✅ |
| `web/` | Next.js 前端服务 | 基础完成 |
| `gateway/` | Fastify 网关服务 | 基础完成 |

### 1.2 数据库相关

| 路径 | 说明 | 状态 |
|-----|------|------|
| `web/prisma/schema.prisma` | 数据库 Schema | ✅ 已定义 |
| `web/prisma/migrations/` | 迁移文件 | ✅ 已生成 |
| `web/prisma.config.ts` | Prisma 配置 | ✅ |

### 1.3 共享工具库（已完成）

| 文件 | 功能 |
|-----|------|
| `web/src/lib/prisma.ts` | Prisma 客户端单例 |
| `web/src/lib/redis.ts` | Redis 客户端单例 |
| `web/src/lib/auth.ts` | 密码/JWT/API Key 工具 |
| `web/src/lib/utils.ts` | 通用工具函数 |

### 1.4 网关服务基础代码（已创建骨架）

| 文件 | 功能 | 状态 |
|-----|------|------|
| `gateway/src/index.ts` | 服务入口 | ✅ 骨架 |
| `gateway/src/middleware/auth.ts` | 认证中间件 | ✅ 骨架 |
| `gateway/src/middleware/rateLimit.ts` | 限频中间件 | ✅ 骨架 |
| `gateway/src/adapters/openai.ts` | OpenAI 适配器 | ✅ 骨架 |

---

## 二、环境依赖

### 2.1 系统要求

| 软件 | 版本 | 安装方式 |
|-----|------|---------|
| Node.js | 18+ | 官网下载或 nvm |
| PostgreSQL | 16 | `brew install postgresql@16` |
| Redis | 7 | `brew install redis` |

### 2.2 已安装的 npm 依赖

**web 服务**：
- Next.js 14 + React + TypeScript
- Prisma + @prisma/client
- NextAuth (beta)
- Tailwind CSS + shadcn/ui 相关
- Redis (ioredis)
- JWT (jsonwebtoken)
- Bcrypt (bcryptjs)
- 图表 (recharts)
- 动画 (framer-motion)

**gateway 服务**：
- Fastify 4.x
- @fastify/cors
- ioredis
- undici (HTTP 客户端)
- dotenv
- tiktoken (Token 计算，待安装)

---

## 三、本地开发环境配置（已在你的机器上完成）

### 3.1 已启动的服务

```bash
# 检查 PostgreSQL 和 Redis 是否运行
brew services list | grep -E "postgresql|redis"

# 输出应类似：
# postgresql@16 started ...
# redis started ...
```

### 3.2 已创建的数据库

- 数据库名：`orouter`
- 用户：`freddie`（当前系统用户）

### 3.3 配置文件

**文件：`web/.env`**
```env
DATABASE_URL="postgresql://freddie@localhost:5432/orouter?schema=public"
REDIS_URL="redis://localhost:6379"
NEXTAUTH_SECRET="orouter-dev-secret-change-in-production-2024"
NEXTAUTH_URL="http://localhost:3000"
JWT_SECRET="orouter-jwt-secret-change-in-production-2024"
GATEWAY_URL="http://localhost:8000"
```

**文件：`web/.env.example`**（用于新项目环境）

---

## 四、数据库表结构（10 张表）

| 表名 | 核心字段 | 用途 |
|-----|---------|------|
| `users` | id, email, password_hash, balance, role | 用户账户 |
| `api_keys` | user_id, key_hash, key_prefix, quota_limit | API Key 管理 |
| `channels` | provider, api_key, base_url, status | 上游渠道配置 |
| `models` | id, input_price, output_price, sell_multiplier | 模型定价 |
| `channel_models` | channel_id, model_id | 渠道-模型关联 |
| `transactions` | user_id, type, amount, balance_after | 交易记录 |
| `request_logs` | user_id, model, tokens, cost, latency | 请求日志 |
| `daily_stats` | user_id, date, model, request_count | 每日统计 |
| `redeem_codes` | code, amount, status | 兑换码 |
| `announcements` | title, content, is_pinned | 公告 |

---

## 五、启动步骤（接手人 - 新电脑配置）

### ⚠️ 重要提示：交接人使用新电脑

**本项目的原开发环境在这台电脑上，交接人将在全新电脑上配置环境。**

### 新电脑配置指南

| 步骤 | 文档/工具 | 说明 |
|-----|----------|------|
| 1 | `SETUP.md` | 详细的环境配置指南（从零开始） |
| 2 | `./scripts/check-env.sh` | 环境检查脚本，验证配置是否正确 |
| 3 | 本节下文 | 快速步骤速览 |

### 环境配置快速步骤

```bash
# 1. 安装 Homebrew（如未安装）
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# 2. 安装依赖软件
brew install node postgresql@16 redis

# 3. 启动数据库和缓存服务
brew services start postgresql@16
brew services start redis

# 4. 创建数据库
createdb orouter

# 5. 进入项目目录，安装依赖
cd /path/to/orouter
cd web && npm install
cd ../gateway && npm install

# 6. 配置环境变量
cd ../web
cp .env.example .env
# 编辑 .env，修改数据库连接为你的用户名
# DATABASE_URL="postgresql://你的用户名@localhost:5432/orouter?schema=public"

# 7. 数据库迁移和种子数据
npx prisma migrate dev
npx prisma db seed

# 8. 验证环境
./scripts/check-env.sh

# 9. 启动服务
npm run dev
```

**详细步骤和常见问题解决，请参考 `SETUP.md` 文档。**

---

### 详细启动步骤

#### 步骤 1：获取项目代码

```bash
# 方式1：Git 克隆（如果有仓库）
git clone <项目仓库地址>
cd orouter

# 方式2：直接复制项目文件夹
# 将 orouter 文件夹复制到新电脑，如 ~/projects/orouter
```

#### 步骤 2：安装依赖

```bash
# 前端服务
cd web && npm install

# 网关服务
cd ../gateway && npm install
```

#### 步骤 3：配置环境

```bash
cd web
cp .env.example .env
# 根据本地环境修改 .env 中的数据库连接等
```

### 步骤 4：启动数据库服务

```bash
# macOS
brew install postgresql@16 redis
brew services start postgresql@16
brew services start redis

# 创建数据库
createdb orouter
```

### 步骤 5：数据库迁移

```bash
cd web
npx prisma migrate dev
npx prisma generate
```

### 步骤 6：启动服务

```bash
# 终端 1：启动前端服务
cd web && npm run dev

# 终端 2：启动网关服务（开发完成后）
cd gateway && npm run dev
```

---

## 六、待开发功能清单（优先级排序）

### P0 - 核心功能（必须先完成）

| # | 功能 | 位置 | 预估工时 | 依赖 |
|---|-----|------|---------|------|
| 1 | 网关服务入口完善 | `gateway/src/index.ts` | 0.5 天 | - |
| 2 | 数据库连接（Prisma） | `gateway/` | 0.5 天 | - |
| 3 | 认证中间件完善 | `gateway/src/middleware/auth.ts` | 0.5 天 | Prisma |
| 4 | 限频中间件测试 | `gateway/src/middleware/rateLimit.ts` | 0.5 天 | Redis |
| 5 | 上游渠道查询 | `gateway/src/services/` | 0.5 天 | Prisma |
| 6 | OpenAI 适配器完善 | `gateway/src/adapters/openai.ts` | 1 天 | - |
| 7 | SSE 流式转发 | `gateway/src/services/stream.ts` | 1 天 | 适配器 |
| 8 | 计费预扣/结算 | `gateway/src/services/billing.ts` | 1 天 | Redis |
| 9 | `/v1/chat/completions` 路由 | `gateway/src/routes/v1/` | 1 天 | 以上全部 |
| 10 | 用户注册/登录 API | `web/src/app/api/auth/*` | 1 天 | NextAuth |

**P0 小计：约 7-8 天**

### P1 - 基础功能

| # | 功能 | 位置 | 预估工时 |
|---|-----|------|---------|
| 11 | 控制台布局 | `web/src/app/dashboard/layout.tsx` | 0.5 天 |
| 12 | 仪表盘首页 | `web/src/app/dashboard/page.tsx` | 1 天 |
| 13 | API Key 管理页面 | `web/src/app/dashboard/api-keys/*` | 1 天 |
| 14 | 用量统计页面 | `web/src/app/dashboard/usage/*` | 1 天 |
| 15 | 充值功能 | `web/src/app/dashboard/billing/*` | 2 天 |
| 16 | 渠道管理 API | `web/src/app/api/admin/channels/*` | 1 天 |

**P1 小计：约 6-7 天**

### P2 - 增值功能

- Anthropic 适配器
- Google 适配器
- 落地页开发
- Playground 试用场
- 敏感词过滤
- 兑换码系统

---

## 七、关键设计决策

### 7.1 架构决策

| 决策 | 说明 |
|-----|------|
| 双服务架构 | Next.js 负责前端和管理 API，Fastify 负责高性能网关 |
| SSE 流式转发 | 使用 undici 库进行流式 HTTP 转发 |
| Redis 预扣 | 先 Redis 预估扣费，流结束后精确结算 |
| 密码存储 | bcrypt (cost=12) |
| API Key 存储 | SHA-256 哈希，原始 Key 只展示一次 |

### 7.2 计费公式

```
实际费用 = (input_tokens × 模型输入单价 + output_tokens × 模型输出单价) × 渠道倍率
```

### 7.3 频率限制策略

- 全局：1000 RPM
- 用户级：60 RPM
- Key 级：30 RPM
- IP 级：20 RPM

---

## 八、常见问题 (FAQ)

### Q1: 数据库连接失败？
```bash
# 检查 PostgreSQL 是否运行
brew services list | grep postgresql

# 手动启动
brew services start postgresql@16

# 检查数据库是否存在
psql -l | grep orouter

# 如果不存在，创建
createdb orouter
```

### Q2: Redis 连接失败？
```bash
# 检查 Redis
brew services list | grep redis
redis-cli ping  # 应返回 PONG

# 手动启动
brew services start redis
```

### Q3: Prisma 类型错误？
```bash
cd web
npx prisma generate
```

### Q4: 如何添加新的上游渠道？
1. 在 `channels` 表插入记录
2. 在 `channel_models` 表关联支持的模型
3. 创建对应的适配器（如 `gateway/src/adapters/anthropic.ts`）

---

## 九、重要文件索引

| 文件 | 用途 |
|-----|------|
| `README.md` | 项目总览 |
| `docs/design.md` | 详细设计文档 |
| `web/prisma/schema.prisma` | 数据库结构 |
| `web/src/lib/auth.ts` | 认证工具 |
| `gateway/src/index.ts` | 网关入口 |
| `gateway/src/middleware/auth.ts` | 认证中间件 |
| `gateway/src/adapters/openai.ts` | OpenAI 适配器 |

---

## 十、交接确认签字

| 检查项 | 前开发者确认 | 接手人确认 |
|-------|------------|-----------|
| 代码已提交到仓库 | ☐ | ☐ |
| README 文档完整 | ☐ | ☐ |
| 数据库已迁移 | ☐ | ☐ |
| 环境变量已配置 | ☐ | ☐ |
| 本地服务可启动 | ☐ | ☐ |
| 依赖安装说明清晰 | ☐ | ☐ |
| 待开发功能清单完整 | ☐ | ☐ |

---

**交接日期：** 2026年3月30日  
**前开发者：** Freddie  
**接手人：** _________________
