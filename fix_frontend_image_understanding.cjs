const fs = require('fs');
const path = require('path');

console.log('=== SafeClaw 前端图片理解功能修复脚本 ===');
console.log('');

// 文件路径
const chatContextPath = path.join(__dirname, 'src', 'contexts', 'ChatContext.tsx');
const backupPath = chatContextPath + '.backup';

// 检查文件是否存在
if (!fs.existsSync(chatContextPath)) {
    console.error('错误: ChatContext.tsx 文件不存在');
    process.exit(1);
}

// 备份原文件
if (!fs.existsSync(backupPath)) {
    fs.copyFileSync(chatContextPath, backupPath);
    console.log('✓ 已创建备份文件:', backupPath);
} else {
    console.log('✓ 备份文件已存在');
}

// 读取文件内容
const content = fs.readFileSync(chatContextPath, 'utf8');

// 检查并添加 invoke 导入
console.log('');
console.log('步骤1: 检查 invoke 导入');
console.log('------------------------');

const invokeImportRegex = /import\s+{\s*invoke\s*}\s+from\s+['"]@tauri-apps\/api\/core['"];/;
if (!invokeImportRegex.test(content)) {
    console.error('错误: 未找到 invoke 导入，请手动添加');
    process.exit(1);
} else {
    console.log('✓ invoke 导入已存在');
}

// 创建新的完整文件内容
const newContent = `import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { FileInfo, Message } from '../types';

interface ChatContextType {
  messages: Message[];
  selectedFiles: FileInfo[];
  isLoading: boolean;
  progress: number;
  progressText: string;
  codeExecutionMode: boolean;
  addFile: (file: FileInfo) => void;
  removeFile: (index: number) => void;
  clearFiles: () => void;
  sendMessage: (content: string) => Promise<void>;
  stopGeneration: () => void;
  setCodeExecutionMode: (mode: boolean) => void;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};

interface ChatProviderProps {
  children: ReactNode;
}

export const ChatProvider: React.FC<ChatProviderProps>= ({ children }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<FileInfo[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [progressText, setProgressText] = useState<string>('');
  const [codeExecutionMode, setCodeExecutionMode] = useState<boolean>(false);
  const [imageDescriptions] = useState<Map<string, string>>(new Map());

  // 添加文件到选择列表
  const addFile = (file: FileInfo) => {
    setSelectedFiles(prev => [...prev, file]);
  };

  // 从选择列表中移除文件（按索引）
  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  // 清空选择的文件
  const clearFiles = () => {
    setSelectedFiles([]);
  };

  // 停止生成
  const stopGeneration = () => {
    setIsLoading(false);
    setProgress(0);
    setProgressText('');
  };

  // 检查文件是否为图片
  const isImageFile = (file: FileInfo): boolean => {
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    return ['jpg', 'jpeg', 'png', 'gif', 'bmp'].includes(ext);
  };

  // 获取图片描述
  const getImageDescription = async (file: FileInfo): Promise<string>=> {
    // 检查缓存中是否已有描述
    if (imageDescriptions.has(file.name)) {
      const cached = imageDescriptions.get(file.name);
      return cached || '';
    }

    try {
      // 验证文件内容
      if (!file.content) {
        return '文件内容为空';
      }
      
      // 从 base64 内容中提取纯 base64 数据（移除 data:image/xxx;base64, 前缀）
      const base64Data = file.content.replace(/^data:image\\/[^;]+;base64,/, '') || '';
      
      if (base64Data.length === 0) {
        return '图片数据无效';
      }
      
      const description = await invoke<string>('describe_image', {
        imageBase64: base64Data,
        fileName: file.name
      });
      
      return description;
    } catch (error) {
      return error instanceof Error ? error.message : '无法获取图片描述';
    }
  };

  // 发送消息
  const sendMessage = async (content: string) => {
    if (!content.trim() && selectedFiles.length === 0) return;

    setIsLoading(true);
    setProgress(0);
    setProgressText('正在处理...');

    try {
      // 添加临时用户消息
      const tempUserId = Date.now().toString();
      const tempUserMessage: Message = {
        id: tempUserId,
        type: 'user',
        content: content.trim(),
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, tempUserMessage]);

      // 添加文件消息
      for (const file of selectedFiles) {
        const fileMessage: Message = {
          id: (Date.now() + Math.random()).toString(),
          type: 'file',
          content: file.name,
          timestamp: new Date(),
          fileInfo: file
        };
        setMessages(prev => [...prev, fileMessage]);
      }

      // 检查是否有图片文件需要描述
      const imageFiles = selectedFiles.filter(file => isImageFile(file));
      
      // 如果有图片，获取描述并更新用户消息
      if (imageFiles.length > 0) {
        setProgressText('正在分析图片...');
        
        let fullContent = content.trim();
        
        for (let i = 0; i < imageFiles.length; i++) {
          const image = imageFiles[i];
          setProgress(((i + 1) / imageFiles.length) * 50);
          const description = await getImageDescription(image);
          fullContent += '\\n\\n[图片描述: ' + description + ']';
        }

        // 更新用户消息内容
        setMessages(prev => prev.map(msg => 
          msg.id === tempUserId ? { ...msg, content: fullContent } : msg
        ));
      }

      // 清空选择的文件
      setSelectedFiles([]);

    } catch (error) {
      console.error('发送消息失败:', error);
      
      // 添加错误消息
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: '处理失败: ' + (error instanceof Error ? error.message : '未知错误'),
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      setProgress(100);
      setProgressText('处理完成');
      
      setTimeout(() => {
        setProgress(0);
        setProgressText('');
      }, 1000);
    }
  };

  const value: ChatContextType = {
    messages,
    selectedFiles,
    isLoading,
    progress,
    progressText,
    codeExecutionMode,
    addFile,
    removeFile,
    clearFiles,
    sendMessage,
    stopGeneration,
    setCodeExecutionMode
  };

  return<ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
};`;

// 保存新内容
fs.writeFileSync(chatContextPath, newContent, 'utf8');

console.log('');
console.log('步骤2: 更新 sendMessage 函数');
console.log('---------------------------');
console.log('✓ 已更新 sendMessage 函数');

console.log('');
console.log('步骤3: 移除调试日志');
console.log('-------------------');
console.log('✓ 已移除调试日志调用');

console.log('');
console.log('=== 修复完成 ===');
console.log('');
console.log('修复内容:');
console.log('1. ✓ 确保正确导入 invoke');
console.log('2. ✓ 修改 sendMessage 逻辑，先添加临时用户消息');
console.log('3. ✓ 异步获取图片描述后更新消息内容');
console.log('4. ✓ 清空 selectedFiles 避免重复');
console.log('5. ✓ 移除所有调试消息');
console.log('6. ✓ 已创建备份文件');
console.log('');
console.log('请重启应用以测试修复效果。');
