// 频率限制中间件
// 基于 Redis 的滑动窗口限频

import type { FastifyRequest, FastifyReply } from "fastify";
import Redis from "ioredis";

// Redis 客户端（复用单例）
const redis = new Redis(process.env.REDIS_URL || "redis://localhost:6379");

interface RateLimitConfig {
  // 每分钟的请求限制
  rpm: number;
  // 每分钟的 Token 限制
  tpm: number;
}

// 获取限制的键值
function getRateLimitKey(identifier: string, window: string): string {
  const minute = Math.floor(Date.now() / 60000);
  return `ratelimit:${identifier}:${window}:${minute}`;
}

// 检查频率限制
export async function checkRateLimit(
  identifier: string,
  config: RateLimitConfig,
  tokens: number = 0
): Promise<{ allowed: boolean; retryAfter?: number }> {
  const rpmKey = getRateLimitKey(identifier, "rpm");
  const tpmKey = getRateLimitKey(identifier, "tpm");

  // 使用 Redis 事务
  const pipeline = redis.pipeline();
  pipeline.incr(rpmKey);
  pipeline.expire(rpmKey, 120); // 2 分钟后过期

  if (tokens > 0) {
    pipeline.incrby(tpmKey, tokens);
    pipeline.expire(tpmKey, 120);
  }

  const results = await pipeline.exec();
  const currentRpm = results?.[0]?.[1] as number;
  const currentTpm = tokens > 0 ? (results?.[2]?.[1] as number) : 0;

  if (currentRpm > config.rpm) {
    return { allowed: false, retryAfter: 60 };
  }

  if (config.tpm > 0 && currentTpm > config.tpm) {
    return { allowed: false, retryAfter: 60 };
  }

  return { allowed: true };
}

// Fastify 中间件
export async function rateLimitMiddleware(
  request: FastifyRequest,
  reply: FastifyReply,
  config: RateLimitConfig = { rpm: 60, tpm: 0 }
) {
  // 使用 API Key ID 作为限频标识
  const identifier = request.apiKey?.id || request.ip;

  const result = await checkRateLimit(identifier as string, config);

  if (!result.allowed) {
    return reply.status(429).send({
      error: {
        message: `Rate limit exceeded. Try again in ${result.retryAfter} seconds.`,
        type: "rate_limit_error",
        code: "rate_limit_exceeded",
      },
    });
  }

  // 添加限频响应头
  reply.header("X-RateLimit-Limit", config.rpm);
}
