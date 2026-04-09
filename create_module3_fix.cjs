const fs = require('fs');
const path = require('path');

// 日志函数
function log(message) {
    console.log(`[${new Date().toLocaleTimeString()}] ${message}`);
}

// 读取文件
function readFile(filePath) {
    if (fs.existsSync(filePath)) {
        return fs.readFileSync(filePath, 'utf8');
    }
    return null;
}

// 写入文件
function writeFile(filePath, content) {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filePath, content);
    log(`已创建/更新文件: ${filePath}`);
}

// 备份文件
function backupFile(filePath) {
    if (fs.existsSync(filePath)) {
        const backupPath = `${filePath}.backup`;
        fs.copyFileSync(filePath, backupPath);
        log(`已备份文件: ${filePath} -> ${backupPath}`);
    }
}

// 主函数
function main() {
    log('开始执行模块3修复脚本...');
    
    // 1. 修复类型定义
    fixTypes();
    
    // 2. 修复文件上传组件
    fixFileUpload();
    
    // 3. 创建/修复沙箱功能
    fixSandbox();
    
    // 4. 修复代码生成服务
    fixCodeGen();
    
    // 5. 修复ChatContext
    fixChatContext();
    
    // 6. 修复App.tsx
    fixApp();
    
    log('脚本执行完成！');
    log('请运行以下命令完成安装：');
    log('npm install @tauri-apps/plugin-dialog');
    log('npm run tauri dev');
}

// 修复类型定义
function fixTypes() {
    log('修复类型定义...');
    const typesPath = path.join(__dirname, 'src', 'types', 'index.ts');
    backupFile(typesPath);
    
    const content = `// 消息类型定义
export interface Message {
  id: string;
  type: 'user' | 'assistant';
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
}`;
    
    writeFile(typesPath, content);
}

// 修复文件上传组件
function fixFileUpload() {
    log('修复文件上传组件...');
    
    // 创建CSS文件
    const cssPath = path.join(__dirname, 'src', 'components', 'FileUpload', 'FileUpload.module.css');
    const cssContent = `.uploadButton {
  padding: 8px 16px;
  background-color: #007acc;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.uploadButton:hover {
  background-color: #005a9e;
}

.uploadButton:active {
  background-color: #004080;
}`;
    writeFile(cssPath, cssContent);
    
    // 创建TSX文件
    const tsxPath = path.join(__dirname, 'src', 'components', 'FileUpload', 'FileUpload.tsx');
    backupFile(tsxPath);
    
    const tsxContent = `import React from 'react';
import { open } from '@tauri-apps/plugin-dialog';
import { readTextFile, readBinaryFile } from '@tauri-apps/api/fs';
import { FileInfo } from '../../types';
import styles from './FileUpload.module.css';

interface FileUploadProps {
  onFileSelect: (fileInfo: FileInfo, content?: string) => void;
}

const FileUpload: React.FC<FileUploadProps> = ({ onFileSelect }) => {
  const handleFileSelect = async () => {
    try {
      const result = await open({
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

      if (result && Array.isArray(result)) {
        for (const filePath of result) {
          try {
            const fileInfo: FileInfo = {
              name: path.basename(filePath),
              size: (await readBinaryFile(filePath)).length,
              type: 'file',
              path: filePath
            };

            // 根据文件类型读取内容
            const ext = path.extname(filePath).toLowerCase();
            if (['.txt', '.md', '.csv', '.json', '.xml', '.html', '.js', '.ts', '.css'].includes(ext)) {
              const content = await readTextFile(filePath);
              onFileSelect(fileInfo, content);
            } else if (['.jpg', '.jpeg', '.png', '.gif', '.bmp'].includes(ext)) {
              const binaryContent = await readBinaryFile(filePath);
              const base64Content = btoa(String.fromCharCode(...new Uint8Array(binaryContent)));
              const contentType = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 
                                ext === '.png' ? 'image/png' :
                                ext === '.gif' ? 'image/gif' : 'image/bmp';
              const content = \`data:\${contentType};base64,\${base64Content}\`;
              onFileSelect(fileInfo, content);
            } else {
              onFileSelect(fileInfo);
            }
          } catch (error) {
            console.error('读取文件失败:', error);
            const fileInfo: FileInfo = {
              name: path.basename(filePath),
              size: 0,
              type: 'file',
              path: filePath
            };
            onFileSelect(fileInfo);
          }
        }
      }
    } catch (error) {
      console.error('文件选择失败:', error);
    }
  };

  return (
    <button onClick={handleFileSelect} className={styles.uploadButton}>
      📎 上传文件
    </button>
  );
};

export default FileUpload;`;
    
    writeFile(tsxPath, tsxContent);
}

// 修复沙箱功能
function fixSandbox() {
    log('修复沙箱功能...');
    
    // 创建sandbox.rs
    const sandboxPath = path.join(__dirname, 'src-tauri', 'src', 'sandbox.rs');
    backupFile(sandboxPath);
    
    const sandboxContent = `use std::fs;
use std::process::{Command, Stdio};
use std::path::Path;
use tauri::{AppHandle, Manager};

// 文件数据结构体
#[derive(serde::Deserialize)]
pub struct FileData {
    name: String,
    content: String,
}

// 验证Python代码安全性
fn validate_python_code(code: &str) -> Result<(), String> {
    // 检查危险模式
    let dangerous_patterns = [
        "os.system(",
        "subprocess.",
        "eval(",
        "exec(",
        "compile(",
        "import subprocess",
        "import sys",
        "import socket",
        "import requests",
        "import urllib",
        "import http",
    ];
    
    for pattern in dangerous_patterns.iter() {
        if code.contains(pattern) {
            return Err(format!("检测到危险代码模式: {}", pattern));
        }
    }
    
    Ok(())
}

// 执行Python代码
#[tauri::command]
pub async fn execute_python(app_handle: AppHandle, code: String, files: Vec<FileData>) -> Result<String, String> {
    // 验证代码安全性
    validate_python_code(&code)?;
    
    // 创建临时目录
    let temp_dir = app_handle.path()
        .app_data_dir()
        .map_err(|e| format!("获取应用数据目录失败: {}", e))?
        .join("temp");
    
    fs::create_dir_all(&temp_dir)
        .map_err(|e| format!("创建临时目录失败: {}", e))?;
    
    // 写入上传的文件到临时目录
    for file in &files {
        let file_path = temp_dir.join(&file.name);
        fs::write(&file_path, &file.content)
            .map_err(|e| format!("写入文件失败: {} - {}", file.name, e))?;
    }
    
    // 写入Python代码文件
    let script_path = temp_dir.join("script.py");
    fs::write(&script_path, &code)
        .map_err(|e| format!("写入脚本文件失败: {}", e))?;
    
    // 设置环境变量
    let mut env = std::env::vars().collect::<Vec<_>>();
    env.push(("PYTHONPATH".to_string(), temp_dir.to_string_lossy().to_string()));
    
    // 执行Python代码
    let output = Command::new("python")
        .arg(&script_path)
        .env_clear()
        .envs(env)
        .current_dir(&temp_dir)
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .output()
        .map_err(|e| format!("执行Python失败: {}", e))?;
    
    // 读取输出
    let stdout = String::from_utf8_lossy(&output.stdout).to_string();
    let stderr = String::from_utf8_lossy(&output.stderr).to_string();
    
    if output.status.success() {
        Ok(stdout)
    } else {
        Err(format!("Python执行错误: {}", stderr))
    }
}`;
    
    writeFile(sandboxPath, sandboxContent);
    
    // 更新main.rs
    const mainPath = path.join(__dirname, 'src-tauri', 'src', 'main.rs');
    backupFile(mainPath);
    
    let mainContent = readFile(mainPath);
    if (mainContent) {
        // 添加mod sandbox
        if (!mainContent.includes('mod sandbox;')) {
            mainContent = mainContent.replace('fn main() {', 'mod sandbox;\n\nfn main() {');
        }
        
        // 添加execute_python到invoke_handler
        if (!mainContent.includes('execute_python')) {
            mainContent = mainContent.replace(
                'tauri::generate_handler![',
                'tauri::generate_handler![\n            sandbox::execute_python,'
            );
        }
        
        writeFile(mainPath, mainContent);
    }
}

// 修复代码生成服务
function fixCodeGen() {
    log('修复代码生成服务...');
    
    const codeGenPath = path.join(__dirname, 'src', 'services', 'codeGen.ts');
    backupFile(codeGenPath);
    
    const codeGenContent = `import { llmService, Message } from './llm';

export class CodeGenService {
    async generateCode(prompt: string, requirements: string = ''): Promise<string> {
        const systemPrompt = \`你是一个安全的Python代码生成助手。请生成符合以下要求的Python代码：
        
安全要求：
- 只能导入白名单模块：os, os.path, shutil, docx, openpyxl, PIL, pdfplumber, csv, json, math, re, datetime
- 禁止使用系统命令、网络请求
- 允许文件系统操作（读取上传的文件，写入到D盘或应用数据目录）
- 代码必须是自包含的，不需要额外的依赖
- 返回的代码必须是完整的、可执行的

\${requirements ? \`用户需求：\\n\${requirements}\\n\\n\` : ''}
请只返回Python代码，不要包含任何解释或额外文本。\`;

        const messages: Message[] = [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: prompt }
        ];

        try {
            const code = await llmService.chat(messages);
            return this.extractCode(code);
        } catch (error) {
            console.error('代码生成失败:', error);
            throw error;
        }
    }

    validateCode(code: string): boolean {
        const allowedModules = [
            'os',
            'os.path',
            'shutil',
            'docx',
            'openpyxl',
            'PIL',
            'pdfplumber',
            'csv',
            'json',
            'math',
            're',
            'datetime'
        ];

        const blockedPatterns = [
            'import subprocess',
            'import sys',
            'import glob',
            'import tempfile',
            'import threading',
            'import multiprocessing',
            'import socket',
            'import requests',
            'import urllib',
            'import http',
            'eval(',
            'exec(',
            'compile('
        ];

        for (const pattern of blockedPatterns) {
            if (code.includes(pattern)) {
                return false;
            }
        }

        const importRegex = /import\\s+([\\w.]+)|from\\s+([\\w.]+)\\s+import/g;
        let match;
        while ((match = importRegex.exec(code)) !== null) {
            const module = match[1] || match[2];
            const baseModule = module.split('.')[0];
            if (!allowedModules.some(m => m.startsWith(baseModule)) && !baseModule.startsWith('_')) {
                return false;
            }
        }

        return true;
    }

    private extractCode(response: string): string {
        const codeBlockRegex = /\`\`\`[a-zA-Z]*\\n([\\s\\S]*?)\\n\`\`\`/;
        const match = response.match(codeBlockRegex);
        if (match) {
            return match[1].trim();
        }
        return response.trim();
    }

    async fixCode(code: string, error: string): Promise<string> {
        const systemPrompt = \`这是一段有错误的Python代码：
        
\${code}

错误信息：
\${error}

请修复这段代码，保持相同的功能，但解决错误。请只返回修复后的Python代码。\`;

        const messages: Message[] = [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: '请修复这段代码' }
        ];

        try {
            const fixedCode = await llmService.chat(messages);
            return this.extractCode(fixedCode);
        } catch (error) {
            console.error('代码修复失败:', error);
            throw error;
        }
    }
}

export const codeGenService = new CodeGenService();`;
    
    writeFile(codeGenPath, codeGenContent);
}

// 修复ChatContext
function fixChatContext() {
    log('修复ChatContext...');
    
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
  handleFileSelect: (fileInfo: FileInfo, content?: string) => void;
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
    if (selectedFiles.length > 0) {
      messageContent += '\\n\\n上传的文件：';
      selectedFiles.forEach((file, index) => {
        messageContent += \`\\n\\n=== 文件 \${index + 1}: \${file.name} ===\`;
        if (file.content) {
          // 检测是否为图片的base64编码
          if (file.content.startsWith('data:image/')) {
            // 图片文件，只显示文件名，不显示base64内容
            messageContent += '\\n（图片文件，内容已处理）';
          } else {
            // 文本文件，显示内容
            messageContent += \`\\n\\n\`\`\`\\n\${file.content}\\n\`\`\`\`;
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
        // 添加当前用户输入
        history.push({ role: 'user', content: messageContent });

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
          content: \`执行失败: \${(error as Error).message}\`,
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

  // 处理文件选择
  const handleFileSelect = (fileInfo: FileInfo, content?: string) => {
    const fileWithContent: FileWithContent = {
      ...fileInfo,
      content
    };
    setSelectedFiles(prev => [...prev, fileWithContent]);
    // 只保存文件信息，不立即发送消息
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
        content: \`生成的代码：\\n\`\`\`python\\n\${code}\\n\`\`\`\`,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, codeMsg]);

      // 如果有上传的文件，显示文件信息
      if (selectedFiles.length > 0) {
        const fileInfoMsg: FrontendMessage = {
          id: Date.now().toString(),
          type: 'assistant',
          content: \`将访问以下文件：\\n\${selectedFiles.map(f => \`- \${f.name}\`).join('\\n')}\`,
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
      const confirmed = window.confirm(\`确认执行以下代码？\\n\\n\${code}\\n\\n将访问的文件：\\n\${selectedFiles.map(f => \`- \${f.name}\`).join('\\n')}\`);
      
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
            setProgressText(\`执行出错，尝试修复（\${retryCount}/3）...\`);
            
            // 尝试修复代码
            const fixMsg: FrontendMessage = {
              id: Date.now().toString(),
              type: 'assistant',
              content: \`执行出错，尝试修复（\${retryCount}/3）：\${error.message}\`,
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
              content: \`修复后的代码：\\n\`\`\`python\\n\${currentCode}\\n\`\`\`\`,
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
        content: \`执行结果：\\n\`\`\`\\n\${result}\\n\`\`\`\`,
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
          content: \`代码执行失败：\${error.message}\`,
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, errorMsg]);
        setProgress(0);
        setProgressText('');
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
    <ChatContext.Provider value={{ messages, isLoading, sendMessage, stopGeneration, clearMessages, codeExecutionMode, setCodeExecutionMode, handleFileSelect, selectedFiles, progress, progressText }}>
      {children}
    </ChatContext.Provider>
  );
};`;
    
    writeFile(chatContextPath, chatContextContent);
}

// 修复App.tsx
function fixApp() {
    log('修复App.tsx...');
    
    const appPath = path.join(__dirname, 'src', 'App.tsx');
    backupFile(appPath);
    
    const appContent = `import { useState } from 'react';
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
  const { sendMessage, handleFileSelect } = useChat();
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

export default App;`;
    
    writeFile(appPath, appContent);
}

// 运行脚本
if (require.main === module) {
    main();
}

module.exports = { main };