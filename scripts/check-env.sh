#!/bin/bash

# ORouter 环境配置检查脚本
# 运行方式：./scripts/check-env.sh

set -e  # 遇到错误立即退出

echo "======================================"
echo "🔍 ORouter 环境配置检查"
echo "======================================"
echo ""

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 检查命令是否存在
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# 打印成功
print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

# 打印失败
print_error() {
    echo -e "${RED}❌ $1${NC}"
}

# 打印警告
print_warning() {
    echo -e "${YELLOW}⚠️ $1${NC}"
}

# ==================== 检查 Node.js ====================
echo "1. 检查 Node.js..."
if command_exists node; then
    NODE_VERSION=$(node --version)
    print_success "Node.js 已安装: $NODE_VERSION"
    
    # 检查版本是否 >= 18
    NODE_MAJOR=$(echo $NODE_VERSION | cut -d'v' -f2 | cut -d'.' -f1)
    if [ "$NODE_MAJOR" -lt 18 ]; then
        print_warning "Node.js 版本过低，建议升级到 v18+"
    fi
else
    print_error "Node.js 未安装"
    echo "   安装命令: brew install node"
    exit 1
fi

# ==================== 检查 npm ====================
echo ""
echo "2. 检查 npm..."
if command_exists npm; then
    NPM_VERSION=$(npm --version)
    print_success "npm 已安装: $NPM_VERSION"
else
    print_error "npm 未安装"
    exit 1
fi

# ==================== 检查 PostgreSQL ====================
echo ""
echo "3. 检查 PostgreSQL..."
if command_exists psql; then
    PSQL_VERSION=$(psql --version | head -n1)
    print_success "PostgreSQL 已安装: $PSQL_VERSION"
else
    print_error "PostgreSQL 未安装"
    echo "   安装命令: brew install postgresql@16"
    exit 1
fi

# 检查 PostgreSQL 服务是否运行
echo "   检查 PostgreSQL 服务状态..."
if brew services list | grep -q "postgresql@16.*started"; then
    print_success "PostgreSQL 服务正在运行"
else
    print_error "PostgreSQL 服务未运行"
    echo "   启动命令: brew services start postgresql@16"
    exit 1
fi

# 检查数据库是否存在
echo "   检查数据库 'orouter'..."
if psql -l | grep -q "orouter"; then
    print_success "数据库 'orouter' 已创建"
else
    print_error "数据库 'orouter' 不存在"
    echo "   创建命令: createdb orouter"
    exit 1
fi

# ==================== 检查 Redis ====================
echo ""
echo "4. 检查 Redis..."
if command_exists redis-cli; then
    REDIS_VERSION=$(redis-server --version | head -n1 | cut -d' ' -f3)
    print_success "Redis 已安装: $REDIS_VERSION"
else
    print_error "Redis 未安装"
    echo "   安装命令: brew install redis"
    exit 1
fi

# 检查 Redis 服务是否运行
echo "   检查 Redis 服务状态..."
if brew services list | grep -q "redis.*started"; then
    print_success "Redis 服务正在运行"
else
    print_error "Redis 服务未运行"
    echo "   启动命令: brew services start redis"
    exit 1
fi

# 测试 Redis 连接
echo "   测试 Redis 连接..."
if redis-cli ping | grep -q "PONG"; then
    print_success "Redis 连接正常"
else
    print_error "Redis 连接失败"
    exit 1
fi

# ==================== 检查项目依赖 ====================
echo ""
echo "5. 检查项目依赖..."

# 检查 web 目录依赖
if [ -d "web/node_modules" ]; then
    print_success "web/node_modules 已存在"
else
    print_error "web 依赖未安装"
    echo "   安装命令: cd web && npm install"
    exit 1
fi

# 检查 gateway 目录依赖（如果 gateway 目录存在）
if [ -d "gateway" ]; then
    if [ -d "gateway/node_modules" ]; then
        print_success "gateway/node_modules 已存在"
    else
        print_warning "gateway 依赖未安装（可选）"
        echo "   安装命令: cd gateway && npm install"
    fi
fi

# ==================== 检查环境变量 ====================
echo ""
echo "6. 检查环境变量..."
if [ -f "web/.env" ]; then
    print_success "web/.env 文件已创建"
    
    # 检查关键环境变量
    if grep -q "DATABASE_URL" web/.env; then
        print_success "DATABASE_URL 已配置"
    else
        print_error "DATABASE_URL 未配置"
    fi
    
    if grep -q "NEXTAUTH_SECRET" web/.env; then
        print_success "NEXTAUTH_SECRET 已配置"
    else
        print_error "NEXTAUTH_SECRET 未配置"
    fi
else
    print_error "web/.env 文件不存在"
    echo "   请复制: cp web/.env.example web/.env"
    exit 1
fi

# ==================== 检查 Prisma ====================
echo ""
echo "7. 检查 Prisma..."
cd web

if npx prisma --version >/dev/null 2>&1; then
    PRISMA_VERSION=$(npx prisma --version | head -n1)
    print_success "Prisma CLI 可用: $PRISMA_VERSION"
else
    print_error "Prisma CLI 不可用"
    exit 1
fi

# 检查 Prisma Client 是否生成
if [ -d "node_modules/.prisma/client" ] || [ -f "node_modules/@prisma/client/index.js" ]; then
    print_success "Prisma Client 已生成"
else
    print_warning "Prisma Client 未生成"
    echo "   生成命令: npx prisma generate"
fi

# 检查数据库迁移状态
if npx prisma migrate status >/dev/null 2>&1; then
    print_success "数据库迁移状态正常"
else
    print_warning "数据库可能需要迁移"
    echo "   迁移命令: npx prisma migrate dev"
fi

cd ..

# ==================== 端口检查 ====================
echo ""
echo "8. 检查端口占用..."

check_port() {
    local port=$1
    local service=$2
    if lsof -i :$port >/dev/null 2>&1; then
        print_warning "端口 $port 已被占用 ($service 可能已在运行)"
    else
        print_success "端口 $port 可用 ($service)"
    fi
}

check_port 3000 "Next.js"
check_port 8000 "Gateway"
check_port 5432 "PostgreSQL"
check_port 6379 "Redis"

# ==================== 总结 ====================
echo ""
echo "======================================"
echo "📋 检查完成"
echo "======================================"
echo ""
echo "如果以上检查都通过，你可以开始开发了："
echo ""
echo "  启动前端: cd web && npm run dev"
echo "  浏览器访问: http://localhost:3000"
echo ""
echo "如果遇到问题，请参考:"
echo "  - SETUP.md - 详细环境配置指南"
echo "  - README.md - 项目总览"
echo "  - HANDOVER.md - 交接清单"
echo ""
