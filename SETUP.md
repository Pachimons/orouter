# 新电脑环境配置指南 - ORouter 项目

> 本文档专为交接人在新电脑上配置开发环境编写  
> 假设：全新 Mac 电脑，无 Node.js、PostgreSQL、Redis 等环境

---

## 一、准备工作

### 1.1 获取项目代码

```bash
# 方式1：Git 克隆（如果有仓库）
git clone <项目仓库地址>
cd orouter

# 方式2：直接复制项目文件夹
# 将 orouter 文件夹复制到新电脑的合适位置，如 ~/projects/
```

### 1.2 确认操作系统

本文档针对 **macOS** 编写（推荐 Monterey 12+ 或 Sonoma 14+）

---

## 二、安装 Homebrew（macOS 包管理器）

```bash
# 打开终端，运行：
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# 安装完成后，将 Homebrew 添加到 PATH（根据提示执行）
echo 'eval "$(/opt/homebrew/bin/brew shellenv)"' >> ~/.zprofile
eval "$(/opt/homebrew/bin/brew shellenv)"

# 验证安装
brew --version  # 应显示版本号，如 4.x.x
```

---

## 三、安装 Node.js 和 npm

```bash
# 方式1：使用 Homebrew（推荐，简单）
brew install node

# 方式2：使用 nvm（推荐，可管理多版本）
brew install nvm
echo 'export NVM_DIR="$HOME/.nvm"' >> ~/.zshrc
echo '[ -s "/opt/homebrew/opt/nvm/nvm.sh" ] && \. "/opt/homebrew/opt/nvm/nvm.sh"' >> ~/.zshrc
source ~/.zshrc
nvm install 20
nvm use 20

# 验证安装
node --version  # 应显示 v20.x.x
npm --version   # 应显示 10.x.x
```

---

## 四、安装 PostgreSQL 数据库

### 4.1 安装

```bash
# 使用 Homebrew 安装 PostgreSQL 16
brew install postgresql@16

# 添加到 PATH（如果是 Apple Silicon Mac）
echo 'export PATH="/opt/homebrew/opt/postgresql@16/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc
```

### 4.2 启动服务

```bash
# 方式1：后台服务（推荐，开机自启）
brew services start postgresql@16

# 方式2：前台运行（调试用）
/opt/homebrew/opt/postgresql@16/bin/postgres -D /opt/homebrew/var/postgresql@16

# 验证服务状态
brew services list | grep postgresql
# 应显示：postgresql@16 started

# 或直接连接测试
psql --version  # 应显示 psql (PostgreSQL) 16.x
```

### 4.3 创建数据库

```bash
# 创建项目数据库
createdb orouter

# 验证数据库创建成功
psql -l | grep orouter
# 应显示：orouter

# （可选）设置密码
psql orouter -c "ALTER USER $(whoami) WITH PASSWORD 'your_password';"
```

---

## 五、安装 Redis 缓存

### 5.1 安装

```bash
# 使用 Homebrew 安装
brew install redis
```

### 5.2 启动服务

```bash
# 方式1：后台服务（推荐）
brew services start redis

# 方式2：前台运行
redis-server /opt/homebrew/etc/redis.conf

# 验证服务状态
brew services list | grep redis
# 应显示：redis started

# 连接测试
redis-cli ping
# 应返回：PONG
```

---

## 六、安装项目依赖

### 6.1 前端服务（web）

```bash
cd /path/to/orouter/web  # 进入 web 目录

# 安装所有 npm 依赖
npm install

# 安装过程可能需要几分钟，取决于网络速度
```

### 6.2 网关服务（gateway）

```bash
cd /path/to/orouter/gateway  # 进入 gateway 目录

# 安装所有 npm 依赖
npm install

# 注意：gateway 依赖包含 Fastify、Redis 客户端等
```

---

## 七、配置环境变量

### 7.1 复制环境变量模板

```bash
cd /path/to/orouter/web

# 复制模板文件
cp .env.example .env

# 使用文本编辑器打开 .env 文件进行编辑
# 推荐使用 VS Code: code .env
# 或使用 vim: vim .env
```

### 7.2 修改数据库连接（根据你的环境）

编辑 `web/.env` 文件：

```env
# 如果使用默认无密码连接（推荐本地开发）
DATABASE_URL="postgresql://$(whoami)@localhost:5432/orouter?schema=public"

# 如果设置了数据库密码
# DATABASE_URL="postgresql://$(whoami):your_password@localhost:5432/orouter?schema=public"

# Redis 连接（本地默认无密码）
REDIS_URL="redis://localhost:6379"

# NextAuth 密钥（必须修改，用于生产环境）
NEXTAUTH_SECRET="your-random-secret-key-here-min-32-chars"
NEXTAUTH_URL="http://localhost:3000"

# JWT 密钥（必须修改）
JWT_SECRET="your-jwt-secret-key-here-min-32-chars"

# 网关服务地址
GATEWAY_URL="http://localhost:8000"
```

**生成随机密钥的方法：**

```bash
# 使用 openssl 生成随机密钥
openssl rand -base64 32

# 或使用 node
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

---

## 八、数据库迁移和初始化

### 8.1 生成 Prisma 客户端

```bash
cd /path/to/orouter/web

# 生成类型安全的 Prisma Client
npx prisma generate

# 输出应显示：Generated Prisma Client
```

### 8.2 运行数据库迁移

```bash
# 应用数据库结构（创建所有表）
npx prisma migrate dev

# 提示输入迁移名称时，输入：init
# 或直接按 Enter 接受默认名称
```

### 8.3 导入种子数据（可选，但推荐）

```bash
# 导入测试用户、模型配置、公告等初始数据
npx prisma db seed

# 输出应显示：
# 🌱 开始导入种子数据...
# 1. 创建管理员用户...
#    ✅ 管理员: admin@orouter.com
# ...
```

**种子数据包含：**
- 管理员账号：admin@orouter.com / admin123
- 测试用户：user@example.com / user123
- 5 个 AI 模型配置（GPT-4o, GPT-4o-mini, Claude 3.5, Gemini 1.5, DeepSeek）
- 示例公告
- 示例兑换码：WELCOME2024（10元）

---

## 九、启动开发服务器

### 9.1 确保数据库和 Redis 已启动

```bash
# 检查服务状态
brew services list | grep -E "postgresql|redis"

# 如果显示 stopped，手动启动：
brew services start postgresql@16
brew services start redis
```

### 9.2 启动前端服务（终端 1）

```bash
cd /path/to/orouter/web

# 开发模式启动
npm run dev

# 输出应显示：
# ▲ Next.js 16.x
# - Local: http://localhost:3000
```

访问 http://localhost:3000 查看前端页面。

### 9.3 启动网关服务（终端 2，开发完成后）

```bash
cd /path/to/orouter/gateway

# 开发模式启动
npm run dev

# 或先构建再启动
npm run build
npm start

# 输出应显示：
# 🚀 Gateway server running at http://0.0.0.0:8000
```

---

## 十、验证环境配置

### 10.1 运行自动检查脚本（创建中）

```bash
cd /path/to/orouter

# 运行环境检查脚本
./scripts/check-env.sh
```

### 10.2 手动检查清单

- [ ] `node --version` 显示 v18+ 或 v20+
- [ ] `npm --version` 显示 9+
- [ ] `psql --version` 显示 PostgreSQL 16
- [ ] `redis-cli ping` 返回 PONG
- [ ] `brew services list` 显示 postgresql@16 和 redis 为 started
- [ ] `npm install` 在 web 目录成功完成
- [ ] `npm install` 在 gateway 目录成功完成
- [ ] `npx prisma migrate dev` 成功执行
- [ ] `npx prisma db seed` 成功执行
- [ ] `npm run dev` 在 web 目录启动后，浏览器能访问 localhost:3000

---

## 十一、常见问题解决

### Q1: PostgreSQL 连接失败

```bash
# 错误：role "xxx" does not exist
# 解决：创建与系统用户名相同的数据库用户
createuser -s $(whoami)

# 错误：database "orouter" does not exist
# 解决：创建数据库
createdb orouter

# 完全重置 PostgreSQL（慎用）
brew services stop postgresql@16
rm -rf /opt/homebrew/var/postgresql@16
initdb --locale=en_US.UTF-8 -E UTF-8 /opt/homebrew/var/postgresql@16
brew services start postgresql@16
createdb orouter
```

### Q2: Redis 连接失败

```bash
# 检查 Redis 是否运行
redis-cli ping

# 如果显示 Could not connect，重新启动
brew services restart redis

# 检查端口占用
lsof -i :6379
```

### Q3: npm install 卡住或失败

```bash
# 清除 npm 缓存
npm cache clean --force

# 使用淘宝镜像加速（国内）
npm config set registry https://registry.npmmirror.com

# 或使用官方镜像
npm config set registry https://registry.npmjs.org

# 重新安装
rm -rf node_modules package-lock.json
npm install
```

### Q4: Prisma 迁移失败

```bash
# 重置数据库（会删除所有数据，慎用）
npx prisma migrate reset

# 只重新生成客户端
npx prisma generate

# 查看详细错误
npx prisma migrate dev --verbose
```

### Q5: 端口被占用

```bash
# 查找占用 3000 端口的进程
lsof -i :3000

# 结束进程
kill -9 <PID>

# 或使用其他端口启动 Next.js
npm run dev -- --port 3001
```

---

## 十二、推荐开发工具

### 必备

- **VS Code**：代码编辑器，推荐安装插件：
  - Prisma
  - ESLint
  - Prettier
  - Tailwind CSS IntelliSense
  - Thunder Client（API 测试）

- **TablePlus** 或 **DBeaver**：数据库 GUI 管理工具

- **Redis Insight**：Redis GUI 管理工具

### 可选

- **Warp** 或 **iTerm2**：更强大的终端
- **Postman**：API 测试（或使用 VS Code 的 Thunder Client）

---

## 十三、下一步

环境配置完成后，参考以下文档继续开发：

1. `README.md` - 项目总览和架构说明
2. `HANDOVER.md` - 详细交接清单和待开发功能
3. `docs/design.md` - 详细设计文档

---

**配置遇到问题？** 参考文档中的"常见问题"部分，或联系前开发者。
