// OpenAI 适配器
// 将 OpenRouter 格式的请求转发给 OpenAI API

import { request, type Dispatcher } from "undici";

interface Message {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
  name?: string;
  tool_calls?: any[];
  tool_call_id?: string;
}

interface ChatCompletionRequest {
  model: string;
  messages: Message[];
  temperature?: number;
  max_tokens?: number;
  top_p?: number;
  stream?: boolean;
  tools?: any[];
  tool_choice?: any;
}

export interface ChannelConfig {
  id: number;
  apiKey: string;
  baseUrl: string;
  costMultiplier: number;
}

export class OpenAIAdapter {
  private config: ChannelConfig;

  constructor(config: ChannelConfig) {
    this.config = config;
  }

  // 转发请求到 OpenAI
  async forward(
    requestBody: ChatCompletionRequest,
    onStream?: (chunk: string) => void
  ): Promise<{
    statusCode: number;
    headers: Record<string, string>;
    body: any;
    usage?: { prompt_tokens: number; completion_tokens: number; total_tokens: number };
  }> {
    const url = `${this.config.baseUrl}/v1/chat/completions`;

    try {
      const response = await request(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.config.apiKey}`,
        },
        body: JSON.stringify(requestBody),
      });

      // 如果是流式请求
      if (requestBody.stream) {
        return this.handleStream(response, onStream);
      }

      // 非流式请求
      const body = await response.body.json();
      return {
        statusCode: response.statusCode,
        headers: this.extractHeaders(response.headers),
        body,
        usage: body.usage,
      };
    } catch (error) {
      throw error;
    }
  }

  // 处理流式响应
  private async handleStream(
    response: Dispatcher.ResponseData,
    onStream?: (chunk: string) => void
  ) {
    const statusCode = response.statusCode;
    const headers = this.extractHeaders(response.headers);

    // 返回响应对象，让上层处理流
    return {
      statusCode,
      headers,
      body: null,
      stream: response.body,
    };
  }

  // 提取响应头
  private extractHeaders(headers: any): Record<string, string> {
    const result: Record<string, string> = {};
    for (const [key, value] of Object.entries(headers)) {
      if (typeof value === "string") {
        result[key] = value;
      }
    }
    return result;
  }

  // 计算 Token 数（简化版，实际应使用 tiktoken）
  countTokens(messages: Message[]): { input: number; output: number } {
    // TODO: 使用 tiktoken 库精确计算
    // 简化估算：每 4 个字符约 1 个 token
    let inputTokens = 0;
    for (const msg of messages) {
      inputTokens += Math.ceil(msg.content.length / 4);
    }

    // 输出 token 数在响应后才知道
    return { input: inputTokens, output: 0 };
  }
}
