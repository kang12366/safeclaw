#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// 备份文件函数
function backupFile(filePath) {
  if (fs.existsSync(filePath)) {
    const backupPath = filePath + '.backup';
    fs.copyFileSync(filePath, backupPath);
    console.log(`✅ 已备份文件: ${filePath} -> ${backupPath}`);
  }
}

// 创建目录函数
function ensureDirectory(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
    console.log(`✅ 创建目录: ${dirPath}`);
  }
}

// 日志函数
function log(message) {
  console.log(`\n${message}`);
}

log('开始实现文件卡片展示和AI文件内容分析功能...');

// 1. 更新类型定义
log('1. 更新类型定义...');
const typesPath = path.join(__dirname, 'src', 'types', 'index.ts');
backupFile(typesPath);

const typesContent = `// 消息类型定义
export interface Message {
  id: string;
  type: 'user' | 'assistant' | 'file';
  content: string;
  timestamp: Date;
  fileInfo?: FileInfo;
}

// 文件信息类型定义
export interface FileInfo {
  name: string;
  size: number;
  type: string;
  path: string;
  content?: string;
}

// 会话类型定义
export interface Conversation {
  id: string;
  title: string;
  lastMessage: string;
  timestamp: Date;
}

// 进度条属性类型
export interface ProgressBarProps {
  progress: number; // 0-100
  height?: number;
  color?: string;
}

// 快捷按钮类型
export interface QuickAction {
  id: string;
  label: string;
  description: string;
  icon?: string;
}
`;

fs.writeFileSync(typesPath, typesContent);
console.log('✅ 更新了类型定义');

// 2. 创建FileCard组件
log('2. 创建FileCard组件...');
const fileCardDir = path.join(__dirname, 'src', 'components', 'FileCard');
ensureDirectory(fileCardDir);

const fileCardTsx = `import React, { useState } from 'react';
import { FileInfo } from '../../types';
import styles from './FileCard.module.css';

interface FileCardProps {
  fileInfo: FileInfo;
}

const FileCard: React.FC<FileCardProps> = ({ fileInfo }) => {
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const getFileIcon = () => {
    const ext = fileInfo.name.split('.').pop()?.toLowerCase() || '';
    if (['jpg', 'jpeg', 'png', 'gif', 'bmp'].includes(ext)) {
      return '🖼️';
    } else if (['txt', 'md', 'csv', 'json', 'xml', 'html', 'js', 'ts', 'css', 'py'].includes(ext)) {
      return '📄';
    } else if (['pdf', 'doc', 'docx', 'xls', 'xlsx'].includes(ext)) {
      return '📎';
    } else {
      return '📁';
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handlePreview = () => {
    setIsPreviewOpen(true);
  };

  const handleClosePreview = () => {
    setIsPreviewOpen(false);
  };

  return (
    <>
      <div className={styles.fileCard} onClick={handlePreview}>
        <div className={styles.fileIcon}>{getFileIcon()}</div>
        <div className={styles.fileInfo}>
          <div className={styles.fileName}>{fileInfo.name}</div>
          <div className={styles.fileSize}>{formatFileSize(fileInfo.size)}</div>
        </div>
      </div>

      {isPreviewOpen && (
        <div className={styles.previewModal} onClick={handleClosePreview}>
          <div className={styles.previewContent} onClick={(e) => e.stopPropagation()}>
            <button className={styles.closeButton} onClick={handleClosePreview}>
              ✕
            </button>
            <h3>{fileInfo.name}</h3>
            
            {fileInfo.content && (() => {
              const ext = fileInfo.name.split('.').pop()?.toLowerCase() || '';
              if (['jpg', 'jpeg', 'png', 'gif', 'bmp'].includes(ext)) {
                return <img src={fileInfo.content} alt={fileInfo.name} className={styles.previewImage} />;
              } else if (['txt', 'md', 'csv', 'json', 'xml', 'html', 'js', 'ts', 'css', 'py'].includes(ext)) {
                return <pre className={styles.previewText}>{fileInfo.content}</pre>;
              } else {
                return <div className={styles.previewError}>无法预览此文件类型</div>;
              }
            })()}
          </div>
        </div>
      )}
    </>
  );
};

export default FileCard;
`;

fs.writeFileSync(path.join(fileCardDir, 'FileCard.tsx'), fileCardTsx);
console.log('✅ 创建了FileCard.tsx组件');

const fileCardCss = `.fileCard {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background-color: white;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
  margin: 8px 0;
}

.fileCard:hover {
  border-color: #3498db;
  box-shadow: 0 2px 8px rgba(52, 152, 219, 0.1);
}

.fileIcon {
  font-size: 24px;
}

.fileInfo {
  flex: 1;
}

.fileName {
  font-size: 14px;
  font-weight: 500;
  color: #333;
  margin-bottom: 4px;
}

.fileSize {
  font-size: 12px;
  color: #666;
}

.previewModal {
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

.previewContent {
  background-color: white;
  border-radius: 8px;
  padding: 20px;
  max-width: 80vw;
  max-height: 80vh;
  overflow: auto;
  position: relative;
}

.closeButton {
  position: absolute;
  top: 10px;
  right: 10px;
  background: none;
  border: none;
  font-size: 20px;
  cursor: pointer;
  color: #666;
}

.closeButton:hover {
  color: #333;
}

.previewImage {
  max-width: 100%;
  max-height: 60vh;
  border-radius: 4px;
}

.previewText {
  white-space: pre-wrap;
  word-wrap: break-word;
  font-family: monospace;
  font-size: 14px;
  line-height: 1.4;
  max-height: 60vh;
  overflow-y: auto;
  padding: 10px;
  background-color: #f8f9fa;
  border-radius: 4px;
}

.previewError {
  color: #e74c3c;
  text-align: center;
  padding: 20px;
}
`;

fs.writeFileSync(path.join(fileCardDir, 'FileCard.module.css'), fileCardCss);
console.log('✅ 创建了FileCard.module.css样式文件');

// 3. 修改ChatContext
log('3. 修改ChatContext...');
const chatContextPath = path.join(__dirname, 'src', 'contexts', 'ChatContext.tsx');
backupFile(chatContextPath);

const chatContextContent = `// src/contexts/ChatContext.tsx
import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { Message as FrontendMessage } from '../types';
import { Message as LLMMessage, llmService } from '../services/llm';
import { codeGenService } from '../services/codeGen';
import { invoke } from '@tauri-apps/api/core';
import { FileInfo } from '../types';

interface FileWithContent extends FileInfo {
  content?: string;
}

interface ChatContextType {
  messages: FrontendMessage[];
  isLoading: boolean;
  sendMessage: (content: string) => Promise<void>;
  stopGeneration: () => void;
  clearMessages: () => void;
  codeExecutionMode: boolean;
  setCodeExecutionMode: (mode: boolean) => void;
  addFile: (fileInfo: FileInfo, content?: string) => void;
  removeFile: (index: number) => void;
  clearFiles: () => void;
  selectedFiles: FileWithContent[];
  progress: number;
  progressText: string;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) throw new Error('useChat must be used within ChatProvider');
  return context;
};

interface Props {
  children: ReactNode;
}

export const ChatProvider: React.FC<Props> = ({ children }) => {
  const [messages, setMessages] = useState<FrontendMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [codeExecutionMode, setCodeExecutionMode] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<FileWithContent[]>([]);
  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState('');
  const [shouldStop, setShouldStop] = useState(false);

  // 初始化：加载 LLM 配置（可选）
  useEffect(() => {
    const loadConfig = async () => {
      try {
        await llmService.loadConfig();
      } catch (e) {
        console.warn('Failed to load config, using default', e);
      }
    };
    // 延迟500ms，等待 Tauri 后端初始化
    const timer = setTimeout(() => {
      loadConfig();
    }, 500);
    return () => clearTimeout(timer);
  }, []);

  // 添加欢迎消息（保持不变）
  useEffect(() => {
    setMessages([
      {
        id: Date.now().toString(),
        type: 'assistant',
        content: '欢迎使用 SafeClaw！我是您的智能助手，请问有什么可以帮助您的？',
        timestamp: new Date(),
      },
    ]);
  }, []);

  // 停止生成函数
  const stopGeneration = () => {
    setShouldStop(true);
    setIsLoading(false);
    setProgress(0);
    setProgressText('');
    setSelectedFiles([]);
  };

  const sendMessage = async (content: string) => {
    if (!content.trim() && selectedFiles.length === 0) return;

    // 重置停止标志
    setShouldStop(false);

    // 构建消息内容，包含文件信息和内容
    let messageContent = content.trim();
    
    // 添加文件消息
    selectedFiles.forEach((file, index) => {
      const fileMessage: FrontendMessage = {
        id: Date.now().toString() + '_file_' + index,
        type: 'file',
        content: '',
        timestamp: new Date(),
        fileInfo: file
      };
      setMessages(prev => [...prev, fileMessage]);
    });

    if (messageContent) {
      // 构建包含文件内容的完整消息
      if (selectedFiles.length > 0) {
        messageContent += '\\n\\n上传的文件内容：';
        selectedFiles.forEach((file, index) => {
          messageContent += '\\n\\n=== 文件 ' + (index + 1) + ': ' + file.name + ' ===';
          if (file.content) {
            // 检测是否为图片的base64编码
            if (file.content.startsWith('data:image/')) {
              // 图片文件，只显示文件名，不显示base64内容
              messageContent += '\\n（图片文件，内容已处理）';
            } else {
              // 文本文件，显示内容
              messageContent += '\\n\\n' + '```' + '\\n' + file.content + '\\n' + '```';
            }
          } else {
            messageContent += '\\n（无法读取文件内容）';
          }
        });
      }

      // 添加用户消息
      const userMsg: FrontendMessage = {
        id: Date.now().toString(),
        type: 'user',
        content: messageContent,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, userMsg]);
    }
    
    setIsLoading(true);

    try {
      if (shouldStop) return;

      if (codeExecutionMode || content.trim().startsWith('/exec')) {
        // 代码执行模式
        const codePrompt = content.trim().replace(/^\\/exec\\s*/, '');
        await executeCode(codePrompt);
      } else {
        // 普通对话模式
        // 构建 LLM 需要的历史消息（只包含 role 和 content）
        const history: LLMMessage[] = messages.map(msg => ({
          role: msg.type === 'user' ? 'user' : 'assistant',
          content: msg.content,
        }));
        
        // 添加当前用户输入（如果有）
        if (messageContent) {
          history.push({ role: 'user', content: messageContent });
        }

        // 调用 LLM 服务
        const reply = await llmService.chat(history);

        if (shouldStop) return;

        // 添加助手回复
        const assistantMsg: FrontendMessage = {
          id: Date.now().toString(),
          type: 'assistant',
          content: reply,
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, assistantMsg]);
      }
    } catch (error) {
      if (!shouldStop) {
        console.error('执行失败:', error);
        // 添加错误提示消息
        const errorMsg: FrontendMessage = {
          id: Date.now().toString(),
          type: 'assistant',
          content: '执行失败: ' + (error as Error).message,
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, errorMsg]);
      }
    } finally {
      if (!shouldStop) {
        setIsLoading(false);
        // 发送完成后清空选中的文件
        setSelectedFiles([]);
      }
    }
  };

  // 添加文件
  const addFile = (fileInfo: FileInfo, content?: string) => {
    const fileWithContent: FileWithContent = {
      ...fileInfo,
      content
    };
    setSelectedFiles(prev => [...prev, fileWithContent]);
  };

  // 删除单个文件
  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  // 清空所有文件
  const clearFiles = () => {
    setSelectedFiles([]);
  };

  // 执行代码
  const executeCode = async (prompt: string) => {
    try {
      setProgress(10);
      setProgressText('正在生成处理代码...');
      
      if (shouldStop) {
        setProgress(0);
        setProgressText('');
        return;
      }
      
      // 生成代码
      const code = await codeGenService.generateCode(prompt);
      
      if (shouldStop) {
        setProgress(0);
        setProgressText('');
        return;
      }
      
      setProgress(30);
      setProgressText('验证代码安全性...');
      
      // 验证代码安全性
      if (!codeGenService.validateCode(code)) {
        const errorMsg: FrontendMessage = {
          id: Date.now().toString(),
          type: 'assistant',
          content: '代码验证失败：检测到潜在的安全风险',
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, errorMsg]);
        setProgress(0);
        setProgressText('');
        return;
      }

      if (shouldStop) {
        setProgress(0);
        setProgressText('');
        return;
      }

      // 显示生成的代码
      const codeMsg: FrontendMessage = {
        id: Date.now().toString(),
        type: 'assistant',
        content: '生成的代码：\\n' + '```python\\n' + code + '\\n' + '```',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, codeMsg]);

      // 如果有上传的文件，显示文件信息
      if (selectedFiles.length > 0) {
        const fileInfoMsg: FrontendMessage = {
          id: Date.now().toString(),
          type: 'assistant',
          content: '将访问以下文件：\\n' + selectedFiles.map(f => '- ' + f.name).join('\\n'),
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, fileInfoMsg]);
      }

      setProgress(50);
      setProgressText('等待用户确认...');
      
      if (shouldStop) {
        setProgress(0);
        setProgressText('');
        return;
      }
      
      // 用户确认
      const confirmed = window.confirm('确认执行以下代码？\\n\\n' + code + '\\n\\n将访问的文件：\\n' + selectedFiles.map(f => '- ' + f.name).join('\\n'));
      
      if (!confirmed) {
        const cancelMsg: FrontendMessage = {
          id: Date.now().toString(),
          type: 'assistant',
          content: '用户取消了代码执行',
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, cancelMsg]);
        setProgress(0);
        setProgressText('');
        return;
      }

      setProgress(70);
      setProgressText('正在执行代码处理文件...');

      if (shouldStop) {
        setProgress(0);
        setProgressText('');
        return;
      }

      // 执行代码（最多重试3次）
      let result = '';
      let currentCode = code;
      let retryCount = 0;

      while (retryCount < 3) {
        try {
          // 准备文件数据（文件名和内容）
          const fileData = selectedFiles.map(f => ({
            name: f.name,
            content: f.content || ''
          }));
          result = await invoke('execute_python', {
            code: currentCode,
            files: fileData
          });
          break;
        } catch (error: any) {
          if (shouldStop) {
            setProgress(0);
            setProgressText('');
            return;
          }
          
          retryCount++;
          if (retryCount < 3) {
            setProgress(75);
            setProgressText('执行出错，尝试修复（' + retryCount + '/3）...');
            
            // 尝试修复代码
            const fixMsg: FrontendMessage = {
              id: Date.now().toString(),
              type: 'assistant',
              content: '执行出错，尝试修复（' + retryCount + '/3）：' + error.message,
              timestamp: new Date(),
            };
            setMessages(prev => [...prev, fixMsg]);
            
            currentCode = await codeGenService.fixCode(currentCode, error.message);
            
            if (shouldStop) {
              setProgress(0);
              setProgressText('');
              return;
            }
            
            const fixedCodeMsg: FrontendMessage = {
              id: Date.now().toString(),
              type: 'assistant',
              content: '修复后的代码：\\n' + '```python\\n' + currentCode + '\\n' + '```',
              timestamp: new Date(),
            };
            setMessages(prev => [...prev, fixedCodeMsg]);
          } else {
            throw error;
          }
        }
      }

      if (shouldStop) {
        setProgress(0);
        setProgressText('');
        return;
      }

      setProgress(100);
      setProgressText('处理完成！');

      // 显示执行结果
      const resultMsg: FrontendMessage = {
        id: Date.now().toString(),
        type: 'assistant',
        content: '执行结果：\\n' + '```\\n' + result + '\\n' + '```',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, resultMsg]);

      // 延迟重置进度
      setTimeout(() => {
        if (!shouldStop) {
          setProgress(0);
          setProgressText('');
        }
      }, 2000);

    } catch (error: any) {
      if (!shouldStop) {
        console.error('代码执行失败:', error);
        const errorMsg: FrontendMessage = {
          id: Date.now().toString(),
          type: 'assistant',
          content: '代码执行失败：' + error.message,
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, errorMsg]);
        setProgress(0);
        setProgressText('');
      }
    } finally {
      if (!shouldStop) {
        // 执行完成后清空选中的文件
        setSelectedFiles([]);
      }
    }
  };

  const clearMessages = () => {
    setMessages([]);
    // 可选：清空后重新添加欢迎消息
    setMessages([
      {
        id: Date.now().toString(),
        type: 'assistant',
        content: '欢迎使用 SafeClaw！我是您的智能助手，请问有什么可以帮助您的？',
        timestamp: new Date(),
      },
    ]);
  };

  return (
    <ChatContext.Provider value={{ messages, isLoading, sendMessage, stopGeneration, clearMessages, codeExecutionMode, setCodeExecutionMode, addFile, removeFile, clearFiles, selectedFiles, progress, progressText }}>
      {children}
    </ChatContext.Provider>
  );
};
`;

fs.writeFileSync(chatContextPath, chatContextContent);
console.log('✅ 修改了ChatContext.tsx');

// 4. 修改FileUpload组件
log('4. 修改FileUpload组件...');
const fileUploadPath = path.join(__dirname, 'src', 'components', 'FileUpload', 'FileUpload.tsx');
backupFile(fileUploadPath);

const fileUploadContent = `import React, { useRef, useState } from 'react';
import { FileInfo } from '../../types';
import styles from './FileUpload.module.css';

interface FileUploadProps {
  onFileSelect: (fileInfo: FileInfo, content?: string) => void;
}

// 检查是否在 Tauri 环境中运行
const isTauriEnv = typeof window !== 'undefined' && 
  (window.__TAURI__ !== undefined || window.__TAURI_INTERNALS__ !== undefined);

// 动态导入 Tauri 插件（仅在 Tauri 环境中）
let tauriDialog: any = null;
let tauriFs: any = null;

if (isTauriEnv) {
  import('@tauri-apps/plugin-dialog').then(module => {
    tauriDialog = module;
  });
  import('@tauri-apps/plugin-fs').then(module => {
    tauriFs = module;
  });
}

const FileUpload: React.FC<FileUploadProps> = ({ onFileSelect }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // 显示消息提示
  const showMessage = (type: 'error' | 'success', message: string, duration: number = 3000) => {
    if (type === 'error') {
      setErrorMessage(message);
      setSuccessMessage('');
    } else {
      setSuccessMessage(message);
      setErrorMessage('');
    }
    
    setTimeout(() => {
      if (type === 'error') {
        setErrorMessage('');
      } else {
        setSuccessMessage('');
      }
    }, duration);
  };

  // 处理浏览器环境下的文件选择
  const handleBrowserFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setIsLoading(true);
    setErrorMessage('');
    setSuccessMessage('');

    const filesToProcess = Array.from(files);
    let processedCount = 0;

    filesToProcess.forEach(file => {
      const fileInfo: FileInfo = {
        name: file.name,
        size: file.size,
        type: file.type || 'file',
        path: file.name // 在浏览器中只有文件名
      };

      // 只对纯文本文件读取内容，避免二进制文件出现乱码
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      const textExtensions = ['txt', 'md', 'csv', 'json', 'xml', 'html', 'js', 'ts', 'css', 'py', 'java', 'c', 'cpp', 'h', 'go', 'rb', 'php', 'sql'];
      
      if (textExtensions.includes(ext)) {
        // 文本文件读取内容
        const reader = new FileReader();
        reader.onload = (e) => {
          const content = e.target?.result as string;
          console.log('成功读取文本文件内容: ' + file.name);
          onFileSelect(fileInfo, content);
          processedCount++;
          checkCompletion();
        };
        reader.onerror = (e) => {
          console.error('读取文本文件失败: ' + file.name, e);
          onFileSelect(fileInfo);
          showMessage('error', '文件 ' + file.name + ' 读取失败');
          processedCount++;
          checkCompletion();
        };
        reader.readAsText(file);
      } else if (['jpg', 'jpeg', 'png', 'gif', 'bmp'].includes(ext)) {
        // 图片文件读取为Base64
        const reader = new FileReader();
        reader.onload = (e) => {
          const content = e.target?.result as string;
          console.log('成功读取图片文件: ' + file.name);
          onFileSelect(fileInfo, content);
          processedCount++;
          checkCompletion();
        };
        reader.onerror = (e) => {
          console.error('读取图片文件失败: ' + file.name, e);
          onFileSelect(fileInfo);
          showMessage('error', '图片文件 ' + file.name + ' 读取失败');
          processedCount++;
          checkCompletion();
        };
        reader.readAsDataURL(file);
      } else {
        // 二进制文件（如Word、PDF等）只传递文件信息，不读取内容
        console.log('添加二进制文件: ' + file.name);
        onFileSelect(fileInfo);
        processedCount++;
        checkCompletion();
      }
    });

    // 检查是否所有文件都处理完成
    const checkCompletion = () => {
      if (processedCount === filesToProcess.length) {
        setIsLoading(false);
        showMessage('success', '成功上传 ' + filesToProcess.length + ' 个文件');
      }
    };
  };

  // 处理 Tauri 环境下的文件选择
  const handleTauriFileSelect = async () => {
    if (!tauriDialog || !tauriFs) {
      showMessage('error', 'Tauri 插件未加载，请重启应用');
      return;
    }

    try {
      setIsLoading(true);
      setErrorMessage('');
      setSuccessMessage('');

      const result = await tauriDialog.open({
        multiple: true,
        filters: [
          {
            name: 'All Files',
            extensions: ['*']
          },
          {
            name: 'Text Files',
            extensions: ['txt', 'md', 'csv', 'json', 'xml', 'html', 'js', 'ts', 'css']
          },
          {
            name: 'Images',
            extensions: ['jpg', 'jpeg', 'png', 'gif', 'bmp']
          },
          {
            name: 'Documents',
            extensions: ['pdf', 'doc', 'docx', 'xls', 'xlsx']
          }
        ]
      });

      if (result && Array.isArray(result) && result.length > 0) {
        let successCount = 0;
        
        for (const filePath of result) {
          try {
            // 手动实现basename函数
            const basename = (path: string) => {
              const parts = path.split(/[\\/]/);
              return parts[parts.length - 1];
            };
            
            // 手动实现extname函数
            const extname = (path: string) => {
              const lastDotIndex = path.lastIndexOf('.');
              return lastDotIndex !== -1 ? path.slice(lastDotIndex) : '';
            };
            
            // 获取文件信息
            const fileInfo: FileInfo = {
              name: basename(filePath),
              size: 0,
              type: 'file',
              path: filePath
            };

            // 根据文件类型读取内容，避免二进制文件出现乱码
            const ext = extname(filePath).toLowerCase();
            const textExtensions = ['.txt', '.md', '.csv', '.json', '.xml', '.html', '.js', '.ts', '.css', '.py', '.java', '.c', '.cpp', '.h', '.go', '.rb', '.php', '.sql'];
            
            if (textExtensions.includes(ext)) {
              // 文本文件读取内容
              const content = await tauriFs.readTextFile(filePath);
              console.log('成功读取文本文件内容: ' + basename(filePath));
              onFileSelect(fileInfo, content);
              successCount++;
            } else if (['.jpg', '.jpeg', '.png', '.gif', '.bmp'].includes(ext)) {
              // 图片文件读取为Base64
              const binaryContent = await tauriFs.readFile(filePath);
              const base64Content = btoa(String.fromCharCode(...new Uint8Array(binaryContent)));
              const contentType = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 
                                ext === '.png' ? 'image/png' :
                                ext === '.gif' ? 'image/gif' : 'image/bmp';
              const content = 'data:' + contentType + ';base64,' + base64Content;
              console.log('成功读取图片文件: ' + basename(filePath));
              onFileSelect(fileInfo, content);
              successCount++;
            } else {
              // 二进制文件（如Word、PDF等）只传递文件信息，不读取内容
              console.log('添加二进制文件: ' + basename(filePath));
              onFileSelect(fileInfo);
              successCount++;
            }
          } catch (error) {
            console.error('读取文件失败: ' + filePath, error);
            // 手动实现basename函数
            const basename = (path: string) => {
              const parts = path.split(/[\\/]/);
              return parts[parts.length - 1];
            };
            const fileInfo: FileInfo = {
              name: basename(filePath),
              size: 0,
              type: 'file',
              path: filePath
            };
            onFileSelect(fileInfo);
            showMessage('error', '文件 ' + basename(filePath) + ' 读取失败');
          }
        }
        
        setIsLoading(false);
        showMessage('success', '成功上传 ' + successCount + ' 个文件');
      } else {
        setIsLoading(false);
      }
    } catch (error) {
      setIsLoading(false);
      console.error('文件选择失败:', error);
      showMessage('error', '文件选择失败，请重试');
    }
  };

  // 统一的文件选择处理函数
  const handleFileSelect = () => {
    if (isTauriEnv) {
      handleTauriFileSelect();
    } else {
      // 确保文件输入框重置，以便可以再次选择文件
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      // 触发浏览器文件选择
      fileInputRef.current?.click();
    }
  };

  return (
    <div className={styles.fileUploadContainer}>
      <button 
        onClick={handleFileSelect} 
        className={styles.uploadButton}
        disabled={isLoading}
      >
        {isLoading ? '⏳ 上传中...' : '📎 上传文件'}
      </button>
      
      {/* 消息提示 */}
      {errorMessage && (
        <div className={styles.errorMessage}>
          ❌ {errorMessage}
        </div>
      )}
      
      {successMessage && (
        <div className={styles.successMessage}>
          ✅ {successMessage}
        </div>
      )}
      
      {/* 隐藏的文件输入（用于浏览器环境） */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        style={{ display: 'none' }}
        onChange={handleBrowserFileSelect}
        accept=".txt,.md,.csv,.json,.xml,.html,.js,.ts,.css,.jpg,.jpeg,.png,.gif,.bmp,.pdf,.doc,.docx,.xls,.xlsx"
      />
    </div>
  );
};

export default FileUpload;
`;

fs.writeFileSync(fileUploadPath, fileUploadContent);
console.log('✅ 修改了FileUpload.tsx');

// 5. 修改Chat组件，添加FileCard渲染
log('5. 修改Chat组件，添加FileCard渲染...');
const chatPath = path.join(__dirname, 'src', 'components', 'Chat', 'Chat.tsx');
backupFile(chatPath);

const chatContent = `import React, { useState, useRef, useEffect } from 'react';
import { useChat } from '../../contexts/ChatContext';
import FileUpload from '../FileUpload/FileUpload';
import FileCard from '../FileCard/FileCard';
import styles from './Chat.module.css';

const Chat: React.FC = () => {
  const { messages, isLoading, sendMessage, stopGeneration, codeExecutionMode, setCodeExecutionMode, addFile, removeFile, clearFiles, selectedFiles, progress, progressText } = useChat();
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if ((inputValue.trim() || selectedFiles.length > 0) && !isLoading) {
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
      <div className={styles.modeToggle}>
        <button
          className={styles.modeButton + ' ' + (codeExecutionMode ? styles.active : '')}
          onClick={() => setCodeExecutionMode(!codeExecutionMode)}
        >
          {codeExecutionMode ? '代码执行模式' : '普通对话模式'}
        </button>
      </div>
      <div className={styles.messagesContainer}>
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={styles.message + ' ' + (msg.type === 'user' ? styles.userMessage : msg.type === 'assistant' ? styles.assistantMessage : styles.fileMessage)}
          >
            {msg.type === 'file' && msg.fileInfo ? (
              <FileCard fileInfo={msg.fileInfo} />
            ) : (
              <div className={styles.messageContent}>{msg.content}</div>
            )}
          </div>
        ))}
        {isLoading && (
          <div className={styles.message + ' ' + styles.assistantMessage}>
            <div className={styles.messageContent}>正在思考...</div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      <div className={styles.inputContainer}>
        <div className={styles.inputWrapper}>
          {/* 显示进度条 */}
          {progress > 0 && (
            <div className={styles.progressContainer}>
              <div className={styles.progressText}>{progressText}</div>
              <div className={styles.progressBar}>
                <div 
                  className={styles.progressFill} 
                  style={{ width: progress + '%' }}
                />
              </div>
            </div>
          )}
          
          {/* 显示已上传的文件 */}
          {selectedFiles.length > 0 && (
            <div className={styles.selectedFiles}>
              <div className={styles.selectedFilesHeader}>
                <strong>已上传文件：</strong>
                <button 
                  onClick={clearFiles}
                  className={styles.clearFilesButton}
                  title="清空所有文件"
                >
                  🗑️ 清空
                </button>
              </div>
              <ul>
                {selectedFiles.map((file, index) => (
                  <li key={index} className={styles.fileItem}>
                    <span className={styles.fileName}>{file.name}</span>
                    <button
                      onClick={() => removeFile(index)}
                      className={styles.removeFileButton}
                      title="删除此文件"
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          
          <textarea
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder={isLoading ? '正在处理中...' : '输入消息...'}
            className={styles.textInput}
            rows={3}
            disabled={isLoading}
          />
          <div className={styles.buttonGroup}>
            <FileUpload onFileSelect={addFile} />
            {isLoading ? (
              <button
                onClick={stopGeneration}
                className={styles.sendButton + ' ' + styles.stopButton}
              >
                停止思考
              </button>
            ) : (
              <button
                onClick={handleSend}
                className={styles.sendButton}
                disabled={!inputValue.trim() && selectedFiles.length === 0}
              >
                发送
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Chat;
`;

fs.writeFileSync(chatPath, chatContent);
console.log('✅ 修改了Chat.tsx');

// 6. 更新Chat组件的CSS，添加文件消息样式
log('6. 更新Chat组件的CSS...');
const chatCssPath = path.join(__dirname, 'src', 'components', 'Chat', 'Chat.module.css');
backupFile(chatCssPath);

const chatCssContent = `.chatContainer {
  display: flex;
  flex-direction: column;
  height: 100%;
  background-color: #f8f9fa;
}

.messagesContainer {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.message {
  display: flex;
  flex-direction: column;
  max-width: 70%;
  animation: fadeIn 0.3s ease-in;
}

.userMessage {
  align-self: flex-end;
}

.assistantMessage {
  align-self: flex-start;
}

.fileMessage {
  align-self: center;
  max-width: 80%;
}

.messageContent {
  padding: 12px 16px;
  border-radius: 18px;
  word-wrap: break-word;
  white-space: pre-wrap;
  line-height: 1.4;
}

.userMessage .messageContent {
  background-color: #3498db;
  color: white;
  border-bottom-right-radius: 4px;
}

.assistantMessage .messageContent {
  background-color: white;
  color: #333;
  border: 1px solid #e0e0e0;
  border-bottom-left-radius: 4px;
}

.fileInfo {
  margin-top: 8px;
  padding: 8px;
  background-color: rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  font-size: 12px;
  font-style: italic;
}

.timestamp {
  font-size: 11px;
  color: #999;
  margin-top: 4px;
  margin-left: 16px;
  margin-right: 16px;
}

.inputContainer {
  padding: 20px;
  border-top: 1px solid #e0e0e0;
  background-color: white;
}

.inputWrapper {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.buttonGroup {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}

.selectedFiles {
  margin-bottom: 12px;
  padding: 12px;
  background-color: #f8f9fa;
  border-radius: 8px;
  border: 1px solid #e0e0e0;
}

.selectedFilesHeader {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.selectedFiles ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

.fileItem {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px;
  background-color: white;
  border-radius: 6px;
  margin-bottom: 4px;
  border: 1px solid #e0e0e0;
}

.fileName {
  font-size: 14px;
  color: #333;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.removeFileButton {
  background: none;
  border: none;
  color: #e74c3c;
  cursor: pointer;
  font-size: 16px;
  padding: 4px 8px;
  border-radius: 4px;
  transition: all 0.2s ease;
}

.removeFileButton:hover {
  background-color: #fee;
}

.clearFilesButton {
  background: none;
  border: 1px solid #ddd;
  color: #666;
  cursor: pointer;
  font-size: 12px;
  padding: 4px 8px;
  border-radius: 4px;
  transition: all 0.2s ease;
}

.clearFilesButton:hover {
  background-color: #fee;
  border-color: #e74c3c;
  color: #e74c3c;
}

/* 进度条样式 */
.progressContainer {
  margin-bottom: 12px;
}

.progressText {
  font-size: 14px;
  color: #666;
  margin-bottom: 8px;
}

.progressBar {
  width: 100%;
  height: 8px;
  background-color: #e0e0e0;
  border-radius: 4px;
  overflow: hidden;
}

.progressFill {
  height: 100%;
  background-color: #3498db;
  border-radius: 4px;
  transition: width 0.3s ease;
}

.textInput {
  flex: 1;
  padding: 12px 16px;
  border: 1px solid #ddd;
  border-radius: 8px;
  resize: none;
  font-family: inherit;
  font-size: 14px;
  outline: none;
  transition: border-color 0.3s;
}

.textInput:focus {
  border-color: #3498db;
}

.sendButton {
  padding: 12px 24px;
  background-color: #3498db;
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  transition: background-color 0.3s;
}

.sendButton:hover {
  background-color: #2980b9;
}

.sendButton:disabled {
  background-color: #bdc3c7;
  cursor: not-allowed;
}

.stopButton {
  background-color: #e74c3c;
}

.stopButton:hover {
  background-color: #c0392b;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (max-width: 768px) {
  .message {
    max-width: 85%;
  }
  
  .messagesContainer {
    padding: 12px;
  }
  
  .inputContainer {
    padding: 12px;
  }
}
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
}

/* 模式切换按钮 */
.modeToggle {
  display: flex;
  justify-content: center;
  margin: 1rem 0;
}

.modeButton {
  padding: 0.5rem 1rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  background-color: #f5f5f5;
  cursor: pointer;
  font-size: 0.9rem;
  transition: all 0.2s ease;
}

.modeButton:hover {
  background-color: #e0e0e0;
}

.modeButton.active {
  background-color: #007acc;
  color: white;
  border-color: #007acc;
}
`;

fs.writeFileSync(chatCssPath, chatCssContent);
console.log('✅ 更新了Chat.module.css');

// 7. 修改App.tsx
log('7. 修改App.tsx...');
const appPath = path.join(__dirname, 'src', 'App.tsx');
backupFile(appPath);

const appContent = `import { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { ChatProvider, useChat } from './contexts/ChatContext';
import Chat from './components/Chat/Chat';
import ProgressBar from './components/ProgressBar/ProgressBar';
import QuickActions from './components/QuickActions/QuickActions';
import Settings from './components/Settings/Settings';
import { QuickAction } from './types';
import './styles.css';

// 主应用组件
function AppContent() {
  const { sendMessage } = useChat();
  const [progress, setProgress] = useState(0);
  const [greetMsg, setGreetMsg] = useState('');
  const [name, setName] = useState('');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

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

  // 处理快捷按钮点击
  const handleQuickAction = (action: QuickAction) => {
    sendMessage('快捷操作：' + action.label);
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
          <div className="version-info">模块 3: 受限安全沙箱</div>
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
              <Chat />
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

        {/* 原有的 greet 功能区域（可选，保留用于测试后端） */}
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

export default App;
`;

fs.writeFileSync(appPath, appContent);
console.log('✅ 修改了App.tsx');

log('完成！所有文件已更新。');
log('请执行以下命令测试：');
log('npm install');
log('npm run tauri dev');
