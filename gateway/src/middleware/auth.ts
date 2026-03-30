// API Key 认证中间件
// 校验请求头中的 Authorization

import type { FastifyRequest, FastifyReply } from "fastify";
import crypto from "crypto";

// 扩展 Fastify 类型声明
declare module "fastify" {
  interface FastifyRequest {
    user?: {
      id: string;
      email: string;
      role: string;
    };
    apiKey?: {
      id: string;
      userId: string;
      quotaLimit: number;
      quotaUsed: number;
    };
  }
}

// 从数据库查询 API Key 信息
// TODO: 实现数据库查询
async function getApiKeyInfo(keyHash: string) {
  // 这里应该从 Prisma 查询 api_keys 表
  // 返回 { id, userId, status, quotaLimit, quotaUsed, ... }
  return null;
}

// 认证中间件
export async function authMiddleware(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const authHeader = request.headers.authorization;

  if (!authHeader) {
    return reply.status(401).send({
      error: {
        message: "Missing Authorization header",
        type: "authentication_error",
        code: "missing_auth",
      },
    });
  }

  // 支持 "Bearer sk-or-..." 格式
  const parts = authHeader.split(" ");
  if (parts.length !== 2 || parts[0] !== "Bearer") {
    return reply.status(401).send({
      error: {
        message: "Invalid Authorization header format. Expected: Bearer <api_key>",
        type: "authentication_error",
        code: "invalid_auth_format",
      },
    });
  }

  const apiKey = parts[1];

  // 验证 Key 格式
  if (!apiKey.startsWith("sk-or-")) {
    return reply.status(401).send({
      error: {
        message: "Invalid API key format",
        type: "authentication_error",
        code: "invalid_key_format",
      },
    });
  }

  // 计算 Key 的哈希
  const keyHash = crypto.createHash("sha256").update(apiKey).digest("hex");

  // 查询数据库
  const keyInfo = await getApiKeyInfo(keyHash);

  if (!keyInfo) {
    return reply.status(401).send({
      error: {
        message: "Invalid API key",
        type: "authentication_error",
        code: "invalid_key",
      },
    });
  }

  if (keyInfo.status !== "active") {
    return reply.status(403).send({
      error: {
        message: "API key is disabled",
        type: "authentication_error",
        code: "key_disabled",
      },
    });
  }

  // 检查是否过期
  if (keyInfo.expiresAt && new Date(keyInfo.expiresAt) < new Date()) {
    return reply.status(403).send({
      error: {
        message: "API key has expired",
        type: "authentication_error",
        code: "key_expired",
      },
    });
  }

  // 检查额度
  if (keyInfo.quotaLimit > 0 && keyInfo.quotaUsed >= keyInfo.quotaLimit) {
    return reply.status(429).send({
      error: {
        message: "API key quota exceeded",
        type: "rate_limit_error",
        code: "quota_exceeded",
      },
    });
  }

  // 附加到请求对象
  request.apiKey = keyInfo;

  // 还可以加载用户信息
  // request.user = await getUserById(keyInfo.userId);
}
