# GitHub 仓库使用指南

> 本文档指导如何将 ORouter 项目推送到 GitHub 进行代码托管和交接

---

## 一、创建 GitHub 仓库

### 步骤 1：登录 GitHub

访问 https://github.com 并登录你的账号

### 步骤 2：创建新仓库

1. 点击右上角 **+** 按钮 → **New repository**
2. 填写仓库信息：
   - **Repository name**: `orouter` （或你喜欢的名字）
   - **Description**: 类 OpenRouter 的 AI 模型聚合平台
   - **Visibility**: 
     - 选择 **Private**（私有，推荐，因为是商业项目）
     - 或 **Public**（公开，如果你希望开源）
   - **Initialize this repository with**: ❌ 不要勾选（因为我们已有本地仓库）
3. 点击 **Create repository**

### 步骤 3：获取仓库地址

创建后，GitHub 会显示仓库地址，格式如下：

```
https://github.com/你的用户名/orouter.git
```

**复制这个地址，下一步会用到。**

---

## 二、推送本地代码到 GitHub

### 在终端中执行

```bash
# 1. 进入项目目录
cd /Users/freddie/windsurf-project/orouter

# 2. 添加远程仓库地址（将 YOUR_USERNAME 替换为你的 GitHub 用户名）
git remote add origin https://github.com/YOUR_USERNAME/orouter.git

# 3. 验证远程仓库
 git remote -v
# 应显示：
# origin  https://github.com/YOUR_USERNAME/orouter.git (fetch)
# origin  https://github.com/YOUR_USERNAME/orouter.git (push)

# 4. 推送代码到 GitHub
 git push -u origin main

# 5. 输入 GitHub 用户名和密码
# 注意：GitHub 已不支持密码登录，需要使用 Personal Access Token
# 参考下方的 "GitHub Token 设置"
```

---

## 三、GitHub Token 设置（必须）

GitHub 不再支持密码直接登录，需要使用 **Personal Access Token**。

### 创建 Token

1. 登录 GitHub → 点击头像 → **Settings**
2. 左侧菜单 → **Developer settings** → **Personal access tokens** → **Tokens (classic)**
3. 点击 **Generate new token (classic)**
4. 填写信息：
   - **Note**: ORouter Git Access
   - **Expiration**: 选择过期时间（建议 90 天或更久）
   - **Scopes**: 勾选 **repo**（完全控制私有仓库）
5. 点击 **Generate token**
6. **立即复制 Token**（页面只显示一次！）

### 使用 Token 推送

在 `git push` 提示输入密码时，粘贴 Token 而不是密码。

### 缓存 Token（可选，避免每次都输入）

```bash
# macOS 使用 Keychain 缓存
git config --global credential.helper osxkeychain

# 下次推送时，Git 会记住 Token
```

---

## 四、验证推送成功

推送完成后，在浏览器中访问：

```
https://github.com/YOUR_USERNAME/orouter
```

你应该能看到所有代码文件：
- README.md
- SETUP.md
- HANDOVER.md
- web/
- gateway/
- ...

---

## 五、交接人使用 GitHub

交接人在新电脑上获取项目代码：

```bash
# 1. 克隆仓库
git clone https://github.com/YOUR_USERNAME/orouter.git

# 2. 进入项目目录
cd orouter

# 3. 按 SETUP.md 配置环境
# ...
```

---

## 六、后续开发工作流

### 日常开发步骤

```bash
# 1. 拉取最新代码
git pull

# 2. 创建功能分支（可选）
git checkout -b feature/新功能名

# 3. 开发完成后提交
git add .
git commit -m "描述你的修改"

# 4. 推送到 GitHub
git push origin main
```

### 查看提交历史

```bash
git log --oneline --graph
```

---

## 七、常见问题

### Q1: 推送时提示 "fatal: Authentication failed"

**原因**：使用了密码而不是 Token  
**解决**：使用 Personal Access Token 作为密码

### Q2: 提示 "remote: Repository not found"

**原因**：仓库地址错误或没有权限  
**解决**：检查 `git remote -v` 的地址是否正确

### Q3: 提示 "rejected: non-fast-forward"

**原因**：GitHub 仓库有新提交，本地没有同步  
**解决**：
```bash
git pull origin main --rebase
git push origin main
```

### Q4: 如何添加协作者？

1. GitHub 仓库页面 → **Settings** → **Collaborators**
2. 点击 **Add people**
3. 输入交接人的 GitHub 用户名或邮箱
4. 选择权限级别（通常选 **Write**）

---

## 八、GitHub 功能推荐

| 功能 | 用途 | 位置 |
|-----|------|------|
| Issues | 跟踪 Bug 和功能需求 | 仓库主页 → Issues |
| Projects | 项目管理看板 | 仓库主页 → Projects |
| Wiki | 项目文档 | 仓库主页 → Wiki |
| Releases | 版本发布 | 仓库主页 → Releases |
| Actions | CI/CD 自动化 | 仓库主页 → Actions |

---

## 九、安全提醒

⚠️ **永远不要提交敏感信息到 GitHub：**
- `.env` 文件（已配置在 .gitignore）
- API Key、密码、密钥
- 数据库连接字符串（含密码）

本项目已配置 `.gitignore`，确保：
- `web/.env` 不被提交（但 `web/.env.example` 会提交）
- `gateway/.env` 不被提交
- `node_modules/` 不被提交

---

**完成！你现在可以通过 GitHub 分享和管理项目代码了。**
