// 数据库种子数据
// 运行：npx prisma db seed
// 或：npx tsx prisma/seed.ts

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 开始导入种子数据...\n");

  // 1. 创建管理员用户
  console.log("1. 创建管理员用户...");
  const admin = await prisma.user.upsert({
    where: { email: "admin@orouter.com" },
    update: {},
    create: {
      email: "admin@orouter.com",
      passwordHash: "$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/X4.VTtYA.qGZvKG6G", // 密码: admin123
      username: "admin",
      role: "admin",
      balance: 1000,
      status: "active",
    },
  });
  console.log(`   ✅ 管理员: ${admin.email}`);

  // 2. 创建测试用户
  console.log("2. 创建测试用户...");
  const user = await prisma.user.upsert({
    where: { email: "user@example.com" },
    update: {},
    create: {
      email: "user@example.com",
      passwordHash: "$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/X4.VTtYA.qGZvKG6G", // 密码: user123
      username: "testuser",
      role: "user",
      balance: 100,
      status: "active",
    },
  });
  console.log(`   ✅ 测试用户: ${user.email}`);

  // 3. 创建模型配置
  console.log("3. 创建模型配置...");
  const models = [
    {
      id: "gpt-4o",
      displayName: "GPT-4o",
      provider: "openai",
      category: "chat",
      inputPrice: 2.5,      // $/1M tokens
      outputPrice: 10.0,
      sellMultiplier: 1.3,  // 30% 利润
      contextLength: 128000,
      maxOutput: 4096,
      supportsVision: true,
      supportsTools: true,
      tags: JSON.stringify(["热门", "推荐"]),
    },
    {
      id: "gpt-4o-mini",
      displayName: "GPT-4o Mini",
      provider: "openai",
      category: "chat",
      inputPrice: 0.15,
      outputPrice: 0.6,
      sellMultiplier: 1.3,
      contextLength: 128000,
      maxOutput: 4096,
      supportsVision: true,
      supportsTools: true,
      tags: JSON.stringify(["便宜", "推荐"]),
    },
    {
      id: "claude-3-5-sonnet",
      displayName: "Claude 3.5 Sonnet",
      provider: "anthropic",
      category: "chat",
      inputPrice: 3.0,
      outputPrice: 15.0,
      sellMultiplier: 1.3,
      contextLength: 200000,
      supportsVision: true,
      supportsTools: true,
      tags: JSON.stringify(["热门"]),
    },
    {
      id: "gemini-1.5-pro",
      displayName: "Gemini 1.5 Pro",
      provider: "google",
      category: "chat",
      inputPrice: 1.25,
      outputPrice: 5.0,
      sellMultiplier: 1.3,
      contextLength: 1000000,
      supportsVision: true,
      supportsTools: true,
    },
    {
      id: "deepseek-chat",
      displayName: "DeepSeek V3",
      provider: "deepseek",
      category: "chat",
      inputPrice: 0.14,
      outputPrice: 0.28,
      sellMultiplier: 1.3,
      contextLength: 64000,
      tags: JSON.stringify(["便宜"]),
    },
  ];

  for (const model of models) {
    await prisma.modelConfig.upsert({
      where: { id: model.id },
      update: model,
      create: model,
    });
    console.log(`   ✅ 模型: ${model.displayName}`);
  }

  // 4. 创建示例渠道（需要手动填入真实的 API Key）
  console.log("4. 创建示例上游渠道（需手动配置 API Key）...");
  console.log("   ⚠️ 请手动在数据库中填入真实的 API Key");

  // 5. 创建示例公告
  console.log("5. 创建示例公告...");
  await prisma.announcement.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      title: "欢迎使用 ORouter",
      content: "欢迎使用 ORouter AI 模型聚合平台！\n\n这是一个开源项目，支持接入多种大模型。",
      type: "info",
      isPinned: true,
    },
  });
  console.log("   ✅ 公告已创建");

  // 6. 创建示例兑换码
  console.log("6. 创建示例兑换码...");
  await prisma.redeemCode.upsert({
    where: { code: "WELCOME2024" },
    update: {},
    create: {
      code: "WELCOME2024",
      amount: 10.0,  // 10元
      status: "unused",
    },
  });
  console.log("   ✅ 兑换码: WELCOME2024 (10元)");

  console.log("\n✅ 种子数据导入完成！");
  console.log("\n管理员账号:");
  console.log("  邮箱: admin@orouter.com");
  console.log("  密码: admin123");
  console.log("\n测试用户账号:");
  console.log("  邮箱: user@example.com");
  console.log("  密码: user123");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
