// ORouter 网关服务入口
// Fastify 高性能 API 代理服务

import Fastify from "fastify";
import cors from "@fastify/cors";
import dotenv from "dotenv";

dotenv.config();

const fastify = Fastify({
  logger: {
    level: "info",
    transport:
      process.env.NODE_ENV === "development"
        ? { target: "pino-pretty", options: { colorize: true } }
        : undefined,
  },
});

// 注册 CORS
await fastify.register(cors, {
  origin: true,
  credentials: true,
});

// 健康检查端点
fastify.get("/health", async () => {
  return { status: "ok", timestamp: new Date().toISOString() };
});

// TODO: 注册其他路由
// - 认证中间件
// - /v1/chat/completions
// - /v1/models

// 启动服务器
const PORT = parseInt(process.env.PORT || "8000");
const HOST = process.env.HOST || "0.0.0.0";

try {
  await fastify.listen({ port: PORT, host: HOST });
  fastify.log.info(`🚀 Gateway server running at http://${HOST}:${PORT}`);
} catch (err) {
  fastify.log.error(err);
  process.exit(1);
}

// 优雅关闭
process.on("SIGTERM", async () => {
  fastify.log.info("SIGTERM received, closing server...");
  await fastify.close();
  process.exit(0);
});

process.on("SIGINT", async () => {
  fastify.log.info("SIGINT received, closing server...");
  await fastify.close();
  process.exit(0);
});
