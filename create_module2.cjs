const fs = require('fs');
const path = require('path');

// 创建目录函数
function createDirectory(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
    console.log(`✓ 创建目录: ${dirPath}`);
  }
}

// 创建文件函数
function createFile(filePath, content) {
  const dir = path.dirname(filePath);
  createDirectory(dir);
  
  if (fs.existsSync(filePath)) {
    console.log(`⚠️ 文件已存在，覆盖: ${filePath}`);
  } else {
    console.log(`✓ 创建文件: ${filePath}`);
  }
  
  fs.writeFileSync(filePath, content, 'utf8');
}

// 备份文件函数
function backupFile(filePath) {
  if (fs.existsSync(filePath)) {
    const backupPath = filePath + '.backup';
    fs.copyFileSync(filePath, backupPath);
    console.log(`✓ 备份文件: ${filePath} -> ${backupPath}`);
  }
}

// 读取文件内容
function readFile(filePath) {
  if (fs.existsSync(filePath)) {
    return fs.readFileSync(filePath, 'utf8');
  }
  return null;
}

// 创建 LLM 服务
function createLLMService() {
  const content = `import { fetch } from '@tauri-apps/plugin-http';
import { Message } from '../types';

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
  provider: 'cloud',
  apiKey: '',
  baseUrl: 'https://api.deepseek.com',
  model: 'deepseek-chat',
  maxTokens: 2048,
  temperature: 0.7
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

  // 更新配置
  updateConfig(config: Partial<LLMConfig>) {
    this.config = { ...this.config, ...config };
  }

  // 获取当前配置
  getConfig(): LLMConfig {
    return { ...this.config };
  }

  // 检查 Ollama 服务是否可用
  async checkOllama(): Promise<boolean> {
    try {
      const response = await fetch('http://localhost:11434/api/tags', {
        method: 'GET',
        timeout: 5000
      });
      return response.status === 200;
    } catch (error) {
      console.log('Ollama 服务不可用:', error);
      return false;
    }
  }

  // 获取 Ollama 可用模型列表
  async getOllamaModels(): Promise<string[]> {
    try {
      const response = await fetch('http://localhost:11434/api/tags');
      const data = await response.json();
      return data.models?.map((model: any) => model.name) || [];
    } catch (error) {
      console.error('获取 Ollama 模型列表失败:', error);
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

    const formattedMessages = messages.map(msg => ({
      role: msg.type === 'user' ? 'user' : 'assistant',
      content: msg.content
    }));

    const requestBody = {
      model: model,
      messages: formattedMessages,
      max_tokens: this.config.maxTokens,
      temperature: this.config.temperature,
      stream: false
    };

    try {
      const response = await fetch(\`\${this.config.baseUrl}/v1/chat/completions\`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': \`Bearer \${this.config.apiKey}\`
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        throw new Error(\`API 请求失败: \${response.status} \${response.statusText}\`);
      }

      const data: CloudResponse = await response.json();
      return data.choices[0]?.message?.content || '抱歉，没有收到回复。';
    } catch (error) {
      console.error('云端模型调用失败:', error);
      throw new Error(\`模型调用失败: \${error.message}\`);
    }
  }

  // 使用 Ollama 本地模型
  private async chatWithOllama(messages: Message[], model: string): Promise<string> {
    const formattedMessages = messages.map(msg => ({
      role: msg.type === 'user' ? 'user' : 'assistant',
      content: msg.content
    }));

    const requestBody = {
      model: model,
      messages: formattedMessages,
      stream: false,
      options: {
        temperature: this.config.temperature
      }
    };

    try {
      const response = await fetch(\`\${this.config.baseUrl}/api/chat\`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        throw new Error(\`Ollama API 请求失败: \${response.status}\`);
      }

      const data: OllamaResponse = await response.json();
      return data.message?.content || '抱歉，没有收到回复。';
    } catch (error) {
      console.error('Ollama 模型调用失败:', error);
      throw new Error(\`Ollama 调用失败: \${error.message}\`);
    }
  }

  // 测试连接
  async testConnection(): Promise<boolean> {
    try {
      if (this.config.provider === 'ollama') {
        return await this.checkOllama();
      } else {
        // 简单的 API 测试
        const response = await fetch(\`\${this.config.baseUrl}/v1/models\`, {
          headers: {
            'Authorization': \`Bearer \${this.config.apiKey}\`
          }
        });
        return response.status === 200;
      }
    } catch (error) {
      return false;
    }
  }
}

// 创建全局实例
export const llmService = new LLMService();`;

  createFile('src/services/llm.ts', content);
}

// 创建聊天上下文
function createChatContext() {
  const content = `import React, { createContext, useContext, useReducer, ReactNode } from 'react';
import { Message } from '../types';
import { llmService, LLMConfig } from '../services/llm';

// 聊天状态接口
interface ChatState {
  messages: Message[];
  isLoading: boolean;
  error: string | null;
  currentModel: string;
}

// Action 类型
type ChatAction = 
  | { type: 'ADD_MESSAGE'; payload: Message }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'SET_MODEL'; payload: string }
  | { type: 'CLEAR_MESSAGES' }
  | { type: 'SET_MESSAGES'; payload: Message[] };

// 初始状态
const initialState: ChatState = {
  messages: [],
  isLoading: false,
  error: null,
  currentModel: 'deepseek-chat'
};

// Reducer 函数
function chatReducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case 'ADD_MESSAGE':
      // 保留最近 20 条消息
      const newMessages = [...state.messages, action.payload];
      if (newMessages.length > 20) {
        newMessages.splice(0, newMessages.length - 20);
      }
      return { ...state, messages: newMessages };
    
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    
    case 'SET_ERROR':
      return { ...state, error: action.payload };
    
    case 'SET_MODEL':
      return { ...state, currentModel: action.payload };
    
    case 'CLEAR_MESSAGES':
      return { ...state, messages: [] };
    
    case 'SET_MESSAGES':
      return { ...state, messages: action.payload };
    
    default:
      return state;
  }
}

// Context 接口
interface ChatContextType {
  state: ChatState;
  sendMessage: (content: string) => Promise<void>;
  clearMessages: () => void;
  updateLLMConfig: (config: Partial<LLMConfig>) => void;
  testConnection: () => Promise<boolean>;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

// Provider 组件
interface ChatProviderProps {
  children: ReactNode;
}

export const ChatProvider: React.FC<ChatProviderProps> = ({ children }) => {
  const [state, dispatch] = useReducer(chatReducer, initialState);

  // 发送消息
  const sendMessage = async (content: string) => {
    if (!content.trim()) return;

    // 添加用户消息
    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: content.trim(),
      timestamp: new Date()
    };
    
    dispatch({ type: 'ADD_MESSAGE', payload: userMessage });
    dispatch({ type: 'SET_LOADING', payload: true });
    dispatch({ type: 'SET_ERROR', payload: null });

    try {
      // 调用 LLM 服务
      const response = await llmService.chat([...state.messages, userMessage]);
      
      // 添加助手消息
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: response,
        timestamp: new Date()
      };
      
      dispatch({ type: 'ADD_MESSAGE', payload: assistantMessage });
    } catch (error) {
      console.error('发送消息失败:', error);
      dispatch({ type: 'SET_ERROR', payload: error.message });
      
      // 添加错误消息
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: \`抱歉，发生了错误: \${error.message}\`,
        timestamp: new Date()
      };
      
      dispatch({ type: 'ADD_MESSAGE', payload: errorMessage });
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  // 清空消息
  const clearMessages = () => {
    dispatch({ type: 'CLEAR_MESSAGES' });
  };

  // 更新 LLM 配置
  const updateLLMConfig = (config: Partial<LLMConfig>) => {
    llmService.updateConfig(config);
    if (config.model) {
      dispatch({ type: 'SET_MODEL', payload: config.model });
    }
  };

  // 测试连接
  const testConnection = async (): Promise<boolean> => {
    return await llmService.testConnection();
  };

  const contextValue: ChatContextType = {
    state,
    sendMessage,
    clearMessages,
    updateLLMConfig,
    testConnection
  };

  return (
    <ChatContext.Provider value={contextValue}>
      {children}
    </ChatContext.Provider>
  );
};

// Hook 使用
// Hook 使用
export const useChat = (): ChatContextType => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};`;

  createFile('src/contexts/ChatContext.tsx', content);
}

// 创建设置组件
function createSettingsComponent() {
  const content = `import React, { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { LLMConfig, defaultLLMConfig } from '../services/llm';
import { useChat } from '../contexts/ChatContext';
import styles from './Settings.module.css';

interface SettingsProps {
  isOpen: boolean;
  onClose: () => void;
}

const Settings: React.FC<SettingsProps> = ({ isOpen, onClose }) => {
  const { updateLLMConfig, testConnection } = useChat();
  const [config, setConfig] = useState<LLMConfig>(defaultLLMConfig);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<string>('');
  const [ollamaModels, setOllamaModels] = useState<string[]>([]);

  // 加载配置
  useEffect(() => {
    loadConfig();
  }, []);

  // 加载 Ollama 模型列表
  useEffect(() => {
    if (config.provider === 'ollama') {
      loadOllamaModels();
    }
  }, [config.provider]);

  const loadConfig = async () => {
    try {
      const savedConfig = await invoke<string>('get_config', { key: 'llm_config' });
      if (savedConfig) {
        const parsedConfig = JSON.parse(savedConfig);
        setConfig({ ...defaultLLMConfig, ...parsedConfig });
      }
    } catch (error) {
      console.log('加载配置失败，使用默认配置');
    }
  };

  const loadOllamaModels = async () => {
    try {
      const llmService = (await import('../services/llm')).llmService;
      const models = await llmService.getOllamaModels();
      setOllamaModels(models);
    } catch (error) {
      console.error('获取 Ollama 模型列表失败:', error);
    }
  };

  const handleConfigChange = (key: keyof LLMConfig, value: any) => {
    setConfig(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    try {
      await invoke('set_config', { 
        key: 'llm_config', 
        value: JSON.stringify(config) 
      });
      updateLLMConfig(config);
      onClose();
    } catch (error) {
      console.error('保存配置失败:', error);
    }
  };

  const handleTest = async () => {
    setIsTesting(true);
    setTestResult('');
    
    try {
      const success = await testConnection();
      setTestResult(success ? '连接测试成功！' : '连接测试失败');
    } catch (error) {
      setTestResult(\`测试失败: \${error.message}\`);
    } finally {
      setIsTesting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalContent} onClick={e => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h2>模型设置</h2>
          <button onClick={onClose} className={styles.closeButton}>×</button>
        </div>
        
        <div className={styles.settingsForm}>
          <div className={styles.formGroup}>
            <label>模型来源</label>
            <select 
              value={config.provider} 
              onChange={(e) => handleConfigChange('provider', e.target.value as 'cloud' | 'ollama')}
              className={styles.select}
            >
              <option value="cloud">云端模型</option>
              <option value="ollama">Ollama 本地</option>
            </select>
          </div>

          {config.provider === 'cloud' && (
            <>
              <div className={styles.formGroup}>
                <label>API Key</label>
                <input
                  type="password"
                  value={config.apiKey || ''}
                  onChange={(e) => handleConfigChange('apiKey', e.target.value)}
                  placeholder="请输入 API Key"
                  className={styles.input}
                />
              </div>
              
              <div className={styles.formGroup}>
                <label>API 地址</label>
                <input
                  type="text"
                  value={config.baseUrl}
                  onChange={(e) => handleConfigChange('baseUrl', e.target.value)}
                  placeholder="https://api.deepseek.com"
                  className={styles.input}
                />
              </div>
              
              <div className={styles.formGroup}>
                <label>模型名称</label>
                <input
                  type="text"
                  value={config.model}
                  onChange={(e) => handleConfigChange('model', e.target.value)}
                  placeholder="deepseek-chat"
                  className={styles.input}
                />
              </div>
            </>
          )}

          {config.provider === 'ollama' && (
            <>
              <div className={styles.formGroup}>
                <label>Ollama 地址</label>
                <input
                  type="text"
                  value={config.baseUrl}
                  onChange={(e) => handleConfigChange('baseUrl', e.target.value)}
                  placeholder="http://localhost:11434"
                  className={styles.input}
                />
              </div>
              
              <div className={styles.formGroup}>
                <label>选择模型</label>
                <select 
                  value={config.model} 
                  onChange={(e) => handleConfigChange('model', e.target.value)}
                  className={styles.select}
                >
                  <option value="">请选择模型</option>
                  {ollamaModels.map(model => (
                    <option key={model} value={model}>{model}</option>
                  ))}
                </select>
              </div>
            </>
          )}

          <div className={styles.formGroup}>
            <label>最大 Token 数</label>
            <input
              type="number"
              value={config.maxTokens}
              onChange={(e) => handleConfigChange('maxTokens', parseInt(e.target.value))}
              min="1"
              max="8192"
              className={styles.input}
            />
          </div>

          <div className={styles.formGroup}>
            <label>
              温度 (Temperature): {config.temperature}
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={config.temperature}
              onChange={(e) => handleConfigChange('temperature', parseFloat(e.target.value))}
              className={styles.slider}
            />
            <div className={styles.sliderLabels}>
              <span>精确</span>
              <span>创意</span>
            </div>
          </div>

          <div className={styles.testSection}>
            <button 
              onClick={handleTest} 
              disabled={isTesting}
              className={styles.testButton}
            >
              {isTesting ? '测试中...' : '测试连接'}
            </button>
            {testResult && (
              <span className={styles.testResult}>{testResult}</span>
            )}
          </div>

          <div className={styles.buttonGroup}>
            <button onClick={onClose} className={styles.cancelButton}>
              取消
            </button>
            <button onClick={handleSave} className={styles.saveButton}>
              保存
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;`;

  const cssContent = `.modalOverlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modalContent {
  background: white;
  border-radius: 8px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  width: 90%;
  max-width: 500px;
  max-height: 90vh;
  overflow-y: auto;
}

.modalHeader {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  border-bottom: 1px solid #e0e0e0;
}

.modalHeader h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: #2c3e50;
}

.closeButton {
  background: none;
  border: none;
  font-size: 24px;
  cursor: pointer;
  color: #666;
  padding: 0;
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.closeButton:hover {
  color: #333;
}

.settingsForm {
  padding: 20px;
}

.formGroup {
  margin-bottom: 20px;
}

.formGroup label {
  display: block;
  margin-bottom: 6px;
  font-weight: 500;
  color: #2c3e50;
  font-size: 14px;
}

.input, .select {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #ddd;
  border-radius: 6px;
  font-size: 14px;
  transition: border-color 0.3s;
}

.input:focus, .select:focus {
  outline: none;
  border-color: #3498db;
}

.slider {
  width: 100%;
  margin: 10px 0 5px 0;
}

.sliderLabels {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: #666;
}

.testSection {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 20px 0;
  padding: 15px;
  background-color: #f8f9fa;
  border-radius: 6px;
}

.testButton {
  padding: 8px 16px;
  background-color: #3498db;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
}

.testButton:disabled {
  background-color: #bdc3c7;
  cursor: not-allowed;
}

.testResult {
  font-size: 14px;
  color: #27ae60;
  font-weight: 500;
}

.buttonGroup {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 20px;
}

.cancelButton, .saveButton {
  padding: 10px 20px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
}

.cancelButton {
  background-color: #f8f9fa;
  color: #666;
}

.cancelButton:hover {
  background-color: #e9ecef;
}

.saveButton {
  background-color: #3498db;
  color: white;
}

.saveButton:hover {
  background-color: #2980b9;
}

@media (max-width: 768px) {
  .modalContent {
    width: 95%;
    margin: 20px;
  }
  
  .buttonGroup {
    flex-direction: column;
  }
}`;

  createFile('src/components/Settings/Settings.tsx', content);
  createFile('src/components/Settings/Settings.module.css', cssContent);
}

// 更新 Chat 组件
function updateChatComponent() {
  const content = `import React, { useState, useRef, useEffect } from 'react';
import { Message } from '../../types';
import { useChat } from '../../contexts/ChatContext';
import styles from './Chat.module.css';

interface ChatProps {
  onFileSelect: (fileInfo: any) => void;
}

const Chat: React.FC<ChatProps> = ({ onFileSelect }) => {
  const { state, sendMessage } = useChat();
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [state.messages]);

  const handleSend = async () => {
    if (inputValue.trim() && !state.isLoading) {
      await sendMessage(inputValue.trim());
      setInputValue('');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className={styles.chatContainer}>
      <div className={styles.messagesContainer}>
        {state.messages.map((message) => (
          <div
            key={message.id}
            className={\`\${styles.message} \${message.type === 'user' ? styles.userMessage : styles.assistantMessage}\`}
          >
            <div className={styles.messageContent}>
              {message.content}
              {message.fileInfo && (
                <div className={styles.fileInfo}>
                  已选择文件: {message.fileInfo.name}
                </div>
              )}
            </div>
            <div className={styles.timestamp}>
              {message.timestamp.toLocaleTimeString()}
            </div>
          </div>
        ))}
        
        {state.isLoading && (
          <div className={\`\${styles.message} \${styles.assistantMessage}\`}>
            <div className={styles.messageContent}>
              <div className={styles.thinking}>
                <span>正在思考</span>
                <div className={styles.thinkingDots}>
                  <span>.</span>
                  <span>.</span>
                  <span>.</span>
                </div>
              </div>
            </div>
          </div>
        )}
        
        {state.error && (
          <div className={styles.errorMessage}>
            {state.error}
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>
      
      <div className={styles.inputContainer}>
        <div className={styles.inputWrapper}>
          <textarea
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder={\`\${state.isLoading ? '正在处理中...' : '输入消息...'}\`}
            className={styles.textInput}
            rows={3}
            disabled={state.isLoading}
          />
          <button 
            onClick={handleSend} 
            className={styles.sendButton}
            disabled={state.isLoading || !inputValue.trim()}
          >
            {state.isLoading ? '发送中...' : '发送'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Chat;`;

  const cssAddition = `
/* 思考动画 */
.thinking {
  display: flex;
  align-items: center;
  gap: 4px;
  color: #666;
  font-style: italic;
}

.thinkingDots {
  display: flex;
  gap: 2px;
}

.thinkingDots span {
  animation: thinkingDot 1.4s infinite ease-in-out;
}

.thinkingDots span:nth-child(1) { animation-delay: -0.32s; }
.thinkingDots span:nth-child(2) { animation-delay: -0.16s; }

@keyframes thinkingDot {
  0%, 80%, 100% {
    transform: scale(0.8);
    opacity: 0.5;
  }
  40% {
    transform: scale(1);
    opacity: 1;
  }
}

/* 错误消息 */
.errorMessage {
  background-color: #fee;
  border: 1px solid #f5c6cb;
  color: #721c24;
  padding: 12px 16px;
  border-radius: 8px;
  margin: 10px 0;
  font-size: 14px;
}`;

  // 读取现有的 CSS 文件并添加新样式
  const cssPath = 'src/components/Chat/Chat.module.css';
  let existingCss = '';
  if (fs.existsSync(cssPath)) {
    existingCss = readFile(cssPath);
  }
  
  // 确保不重复添加样式
  if (!existingCss.includes('.thinking')) {
    createFile(cssPath, existingCss + cssAddition);
  }
  
  // 更新 Chat.tsx
  createFile('src/components/Chat/Chat.tsx', content);
}

// 更新 App.tsx
function updateAppTsx() {
  const content = `import React, { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { ChatProvider, useChat } from './contexts/ChatContext';
import Chat from './components/Chat/Chat';
import FileUpload from './components/FileUpload/FileUpload';
import ProgressBar from './components/ProgressBar/ProgressBar';
import QuickActions from './components/QuickActions/QuickActions';
import Settings from './components/Settings/Settings';
import { FileInfo, QuickAction } from './types';
import './styles.css';

// 主应用组件
function AppContent() {
  const { state, sendMessage, clearMessages } = useChat();
  const [progress, setProgress] = useState(0);
  const [greetMsg, setGreetMsg] = useState('');
  const [name, setName] = useState('');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // 初始化欢迎消息
  useEffect(() => {
    const welcomeMessage = {
      id: '1',
      type: 'assistant' as const,
      content: '欢迎使用 SafeClaw！我是您的智能助手，请问有什么可以帮助您的？',
      timestamp: new Date()
    };
    
    // 使用 ChatContext 的方法来设置初始消息
    clearMessages();
    // 注意：这里需要直接操作状态，因为 ChatContext 还没有提供设置初始消息的方法
    // 暂时保留这个欢迎消息的逻辑，后续可以优化
  }, []);

  // 模拟进度条动画
  const simulateProgress = () => {
    setProgress(0);
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + 5;
      });
    }, 100);
  };

  // 处理文件选择
  const handleFileSelect = (fileInfo: FileInfo) => {
    const fileMessage = {
      id: Date.now().toString(),
      type: 'user' as const,
      content: '已选择文件',
      fileInfo,
      timestamp: new Date()
    };
    
    // 使用 ChatContext 发送消息
    sendMessage(\`已选择文件: \${fileInfo.name}\`);
  };

  // 处理快捷按钮点击
  const handleQuickAction = (action: QuickAction) => {
    sendMessage(\`快捷操作：\${action.label}\`);
  };

  // 原有的 greet 功能
  async function greet() {
    try {
      setGreetMsg(await invoke('greet', { name }));
    } catch (error) {
      console.error('Greet error:', error);
    }
  }

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>SafeClaw - 智能助手</h1>
        <div className="header-controls">
          <div className="version-info">模块 2: 大模型集成</div>
          <button 
            onClick={() => setIsSettingsOpen(true)}
            className="settings-button"
          >
            ⚙️ 设置
          </button>
        </div>
      </header>

      <main className="app-main">
        <div className="layout-container">
          {/* 左侧会话列表（占位） */}
          <aside className="sidebar">
            <div className="sidebar-header">
              <h3>会话列表</h3>
            </div>
            <div className="conversation-list">
              <div className="conversation-item">
                <div className="conversation-title">默认会话</div>
                <div className="conversation-preview">欢迎使用 SafeClaw</div>
              </div>
              <div className="conversation-item">
                <div className="conversation-title">新会话</div>
                <div className="conversation-preview">点击开始新的对话</div>
              </div>
            </div>
          </aside>

          {/* 右侧聊天区域 */}
          <section className="chat-area">
            {/* 快捷操作区域 */}
            <QuickActions onActionClick={handleQuickAction} />
            
            {/* 聊天区域 */}
            <div className="chat-section">
              <Chat onFileSelect={handleFileSelect} />
            </div>

            {/* 文件上传区域 */}
            <div className="file-upload-section">
              <FileUpload onFileSelect={handleFileSelect} />
            </div>
          </section>
        </div>

        {/* 进度条区域 */}
        <div className="progress-section">
          <div className="progress-controls">
            <button onClick={simulateProgress} className="progress-button">
              模拟进度
            </button>
            <span className="progress-label">任务进度: {progress}%</span>
          </div>
          <ProgressBar progress={progress} />
        </div>

        {/* 原有的 greet 功能区域 */}
        <div className="greet-section">
          <div className="greet-container">
            <h3>测试后端通信</h3>
            <div className="input-group">
              <input
                id="greet-input"
                onChange={(e) => setName(e.currentTarget.value)}
                placeholder="输入名称..."
                className="input-field"
              />
              <button type="button" onClick={() => greet()} className="greet-button">
                打招呼
              </button>
            </div>
            <p>{greetMsg}</p>
          </div>
        </div>

        {/* 设置模态框 */}
        <Settings 
          isOpen={isSettingsOpen} 
          onClose={() => setIsSettingsOpen(false)} 
        />
      </main>
    </div>
  );
}

// 包装主应用
function App() {
  return (
    <ChatProvider>
      <AppContent />
    </ChatProvider>
  );
}

export default App;`;

  createFile('src/App.tsx', content);
}

// 更新样式文件
function updateStyles() {
  const cssAddition = `
/* 头部控制按钮 */
.header-controls {
  display: flex;
  align-items: center;
  gap: 15px;
}

.settings-button {
  background: rgba(255, 255, 255, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 6px;
  padding: 8px 12px;
  color: white;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.3s;
}

.settings-button:hover {
  background: rgba(255, 255, 255, 0.3);
  transform: translateY(-1px);
}

/* 加载状态 */
.loading {
  opacity: 0.6;
  pointer-events: none;
}

/* 错误状态 */
.error {
  color: #e74c3c;
  background-color: #fee;
  border: 1px solid #f5c6cb;
  padding: 10px;
  border-radius: 6px;
  margin: 10px 0;
}`;

  // 读取现有的 CSS 文件并添加新样式
  const cssPath = 'src/styles.css';
  let existingCss = '';
  if (fs.existsSync(cssPath)) {
    existingCss = readFile(cssPath);
  }
  
  // 确保不重复添加样式
  if (!existingCss.includes('.header-controls')) {
    createFile(cssPath, existingCss + cssAddition);
  }
}

// 主函数
function main() {
  console.log('🚀 开始创建 SafeClaw 模块 2：大模型集成与基础对话\n');
  
  try {
    // 备份原文件
    console.log('📋 备份现有文件...');
    backupFile('src/App.tsx');
    backupFile('src/components/Chat/Chat.tsx');
    backupFile('src/components/Chat/Chat.module.css');
    backupFile('src/styles.css');
    
    // 创建目录结构
    console.log('📁 创建目录结构...');
    createDirectory('src/services');
    createDirectory('src/contexts');
    createDirectory('src/components/Settings');
    
    // 创建 LLM 服务
    console.log('🤖 创建 LLM 服务...');
    createLLMService();
    
    // 创建聊天上下文
    console.log('💬 创建聊天上下文...');
    createChatContext();
    
    // 创建设置组件
    console.log('⚙️ 创建设置组件...');
    createSettingsComponent();
    
    // 更新 Chat 组件
    console.log('🔄 更新聊天组件...');
    updateChatComponent();
    
    // 更新 App.tsx
    console.log('🔄 更新主应用...');
    updateAppTsx();
    
    // 更新样式
    console.log('🎨 更新样式...');
    updateStyles();
    
    // 检查依赖
    console.log('\n📋 检查依赖配置...');
    const packageJsonPath = 'package.json';
    if (fs.existsSync(packageJsonPath)) {
      const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
      
      if (!packageJson.dependencies['@tauri-apps/plugin-http']) {
        console.log('⚠️  需要添加 @tauri-apps/plugin-http 依赖');
        console.log('   请运行: npm install @tauri-apps/plugin-http');
      }
    }
    
    console.log('\n✅ 模块 2 创建完成！');
    console.log('\n🎯 下一步操作:');
    console.log('1. 安装依赖: npm install @tauri-apps/plugin-http');
    console.log('2. 启动开发服务器: npm run tauri:dev');
    console.log('3. 访问 http://localhost:1420 查看效果');
    console.log('\n📁 创建的文件列表:');
    console.log('  • src/services/llm.ts');
    console.log('  • src/contexts/ChatContext.tsx');
    console.log('  • src/components/Settings/Settings.tsx');
    console.log('  • src/components/Settings/Settings.module.css');
    console.log('\n🔄 更新的文件:');
    console.log('  • src/components/Chat/Chat.tsx');
    console.log('  • src/components/Chat/Chat.module.css');
    console.log('  • src/App.tsx');
    console.log('  • src/styles.css');
    console.log('\n🔧 功能特性:');
    console.log('  • 支持云端模型（DeepSeek 等）和 Ollama 本地模型');
    console.log('  • 完整的设置界面，可配置模型参数');
    console.log('  • 聊天上下文管理，保留最近 20 条消息');
    console.log('  • 加载状态和错误处理');
    console.log('  • 连接测试功能');
    
  } catch (error) {
    console.error('❌ 创建过程中发生错误:', error);
    process.exit(1);
  }
}

// 运行脚本
if (require.main === module) {
  main();
}