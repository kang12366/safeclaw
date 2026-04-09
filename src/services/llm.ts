// 检查是否在 Tauri 环境中运行
declare global {
  interface Window {
    __TAURI__?: any;
    __TAURI_INTERNALS__?: any;
  }
}

const isTauriEnv = typeof window !== 'undefined' && (window.__TAURI__ !== undefined || window.__TAURI_INTERNALS__ !== undefined);

// 导入 Tauri API（仅在 Tauri 环境中使用）
import { invoke } from '@tauri-apps/api/core';
import { fetch as tauriFetch } from '@tauri-apps/plugin-http';

// 创建条件性的 fetch 函数
const fetch = isTauriEnv ? tauriFetch : window.fetch;

// 创建代理 fetch 函数
const proxyFetch = async (url: string, options: any = {}) => {
    console.log('=== proxyFetch 调用 ===');
    console.log('URL:', url);
    console.log('Options:', options);
    console.log('Tauri 环境:', isTauriEnv);
    
    if (isTauriEnv) {
        try {
            const method = options.method || 'GET';
            const body = options.body;
            console.log('调用 invoke proxy_fetch:', { url, method, body });
            
            const response = await invoke('proxy_fetch', {
                url,
                method,
                body
            });
            
            console.log('invoke 返回结果:', response);
            return {
                ok: true,
                text: async () => Promise.resolve(response as string),
                json: async () => {
                    try {
                        const parsed = JSON.parse(response as string);
                        console.log('JSON 解析成功:', parsed);
                        return parsed;
                    } catch (parseError) {
                        console.error('JSON 解析失败:', parseError);
                        throw parseError;
                    }
                }
            };
        } catch (error) {
            console.error('invoke 调用失败:', error);
            throw error;
        }
    } else {
        return fetch(url, options);
    }
};

// 消息类型（使用 role 字段，与 API 一致）
export interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

// LLM 配置接口
export interface LLMConfig {
  provider: 'cloud' | 'ollama';
  apiKey?: string;
  baseUrl: string;
  model: string;
  maxTokens: number;
  temperature: number;
}

// 默认配置
export const defaultLLMConfig: LLMConfig = {
  provider: 'ollama',
  apiKey: '',
  baseUrl: 'http://localhost:11434',
  model: 'deepseek-r1:8b',
  maxTokens: 2048,
  temperature: 0.7,
};

// 云端模型响应接口
interface CloudResponse {
  choices: Array<{
    message: {
      role: string;
      content: string;
    };
  }>;
}

// Ollama 响应接口
interface OllamaResponse {
  message: {
    role: string;
    content: string;
  };
}

// LLM 服务类
export class LLMService {
  private config: LLMConfig;

  constructor(config?: Partial<LLMConfig>) {
    this.config = { ...defaultLLMConfig, ...config };
  }

  // // 从后端加载配置
//   // // async loadConfig(): Promise<void> {
// // //     // 检查 Tauri 环境
// // //     if (!isTauriEnv) {
// // //         console.warn('不在 Tauri 环境中，跳过配置加载');
// // //         return;
// // //     }
//     try {
//       const provider = await invoke<string>('get_config', { key: 'llm_provider' });
//       const apiKey = await invoke<string>('get_config', { key: 'llm_api_key' });
//       const baseUrl = await invoke<string>('get_config', { key: 'llm_base_url' });
//       const model = await invoke<string>('get_config', { key: 'llm_model' });
//       const maxTokens = await invoke<string>('get_config', { key: 'llm_max_tokens' });
//       const temperature = await invoke<string>('get_config', { key: 'llm_temperature' });
// 
//       this.config.provider = (provider as any) || defaultLLMConfig.provider;
//       if (apiKey) this.config.apiKey = apiKey;
//       if (baseUrl) this.config.baseUrl = baseUrl;
//       if (model) this.config.model = model;
//       if (maxTokens) this.config.maxTokens = parseInt(maxTokens, 10);
//       if (temperature) this.config.temperature = parseFloat(temperature);
//     } catch (e) {
//       console.warn('Failed to load LLM config, using default', e);
//     }
//   }
// 
  // 保存配置到后端
  async saveConfig(config: LLMConfig): Promise<void> {
    // 检查 Tauri 环境
    if (!isTauriEnv) {
        console.warn('不在 Tauri 环境中，跳过配置保存');
        this.config = { ...config };
        return;
    }
    await invoke('set_config', { key: 'llm_provider', value: config.provider });
    if (config.apiKey) await invoke('set_config', { key: 'llm_api_key', value: config.apiKey });
    await invoke('set_config', { key: 'llm_base_url', value: config.baseUrl });
    await invoke('set_config', { key: 'llm_model', value: config.model });
    await invoke('set_config', { key: 'llm_max_tokens', value: config.maxTokens.toString() });
    await invoke('set_config', { key: 'llm_temperature', value: config.temperature.toString() });
    this.config = { ...config };
  }

  // 获取当前配置
  getConfig(): LLMConfig {
    return { ...this.config };
  }

  // 更新配置（仅内存）
  updateConfig(config: Partial<LLMConfig>) {
    this.config = { ...this.config, ...config };
  }

  // 检查 Ollama 服务是否可用
  async checkOllama(): Promise<boolean> {
    try {
      console.log('尝试连接 Ollama:', this.config.baseUrl);
      const response = await proxyFetch(`${this.config.baseUrl}/api/tags`, {
        method: 'GET',
      });
      console.log('Ollama 响应状态:', 'ok');
      return response.ok;
    } catch (error: any) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error('Ollama 服务连接失败:', errorMessage);
      return false;
    }
  }

  // 获取 Ollama 可用模型列表
  async getOllamaModels(): Promise<string[]> {
    try {
      console.log('获取 Ollama 模型列表:', this.config.baseUrl);
      const response = await proxyFetch(`${this.config.baseUrl}/api/tags`);
      console.log('模型列表响应状态:', 'ok');
      const data = await response.json();
      console.log('模型列表数据:', data);
      return data.models?.map((model: any) => model.name) || [];
    } catch (error: any) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error('获取 Ollama 模型列表失败:', errorMessage);
      return [];
    }
  }

  // 发送聊天消息
  async chat(messages: Message[], model?: string): Promise<string> {
    const currentModel = model || this.config.model;

    if (this.config.provider === 'ollama') {
      return this.chatWithOllama(messages, currentModel);
    } else {
      return this.chatWithCloud(messages, currentModel);
    }
  }

  // 使用云端模型
  private async chatWithCloud(messages: Message[], model: string): Promise<string> {
    if (!this.config.apiKey) {
      throw new Error('请配置 API Key');
    }

    const requestBody = {
      model: model,
      messages: messages,
      max_tokens: this.config.maxTokens,
      temperature: this.config.temperature,
      stream: false,
    };

    try {
      const response = await proxyFetch(`${this.config.baseUrl}/v1/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.config.apiKey}`,
        },
        body: JSON.stringify(requestBody),
      });

      const data: CloudResponse = await response.json();
      return data.choices[0]?.message?.content || '抱歉，没有收到回复。';
    } catch (error: any) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error('云端模型调用失败:', errorMessage);
      throw new Error(`模型调用失败: ${errorMessage}`);
    }
  }

  // 使用 Ollama 本地模型
  private async chatWithOllama(messages: Message[], model: string): Promise<string> {
    const requestBody = {
      model: model,
      messages: messages,
      stream: false,
      options: {
        temperature: this.config.temperature,
      },
    };

    try {
      const response = await proxyFetch(`${this.config.baseUrl}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const data: OllamaResponse = await response.json();
      return data.message?.content || '抱歉，没有收到回复。';
    } catch (error: any) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error('Ollama 模型调用失败:', errorMessage);
      throw new Error(`Ollama 调用失败: ${errorMessage}`);
    }
  }

  // 测试连接
  async testConnection(): Promise<boolean> {
    try {
      if (this.config.provider === 'ollama') {
        return await this.checkOllama();
      } else {
        // 简单测试：调用模型列表接口
        const response = await proxyFetch(`${this.config.baseUrl}/v1/models`, {
          headers: {
            Authorization: `Bearer ${this.config.apiKey}`,
          },
        });
        return response.ok;
      }
    } catch (error) {
      return false;
    }
  }
}

// 创建全局实例
export const llmService = new LLMService();