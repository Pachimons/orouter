// 认证工具函数
// 包含密码哈希、JWT 生成/验证、API Key 生成

import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";

const JWT_SECRET = process.env.JWT_SECRET || "orouter-jwt-secret";
const SALT_ROUNDS = 12;

// ==================== 密码相关 ====================

// 密码哈希
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

// 密码验证
export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// ==================== JWT 相关 ====================

export interface JWTPayload {
  userId: string;
  email: string;
  role: string;
}

// 生成 JWT Token
export function generateToken(payload: JWTPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" });
}

// 验证 JWT Token
export function verifyToken(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JWTPayload;
  } catch {
    return null;
  }
}

// ==================== API Key 相关 ====================

// API Key 前缀
const API_KEY_PREFIX = "sk-or-";

// 生成 API Key（返回原始 Key 和哈希值）
export function generateApiKey(): { key: string; hash: string; prefix: string } {
  // 生成 48 字节的随机数据，编码为 base64url
  const randomBytes = crypto.randomBytes(48);
  const keyBody = randomBytes
    .toString("base64url")
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(0, 48);
  const key = `${API_KEY_PREFIX}${keyBody}`;

  // 对完整 Key 做 SHA-256 哈希存储
  const hash = crypto.createHash("sha256").update(key).digest("hex");

  // 前缀用于展示（如 sk-or-abc1...）
  const prefix = `${API_KEY_PREFIX}${keyBody.slice(0, 4)}...`;

  return { key, hash, prefix };
}

// 对 API Key 做哈希（用于查询时匹配）
export function hashApiKey(key: string): string {
  return crypto.createHash("sha256").update(key).digest("hex");
}
