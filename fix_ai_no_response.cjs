const fs = require('fs');
const path = require('path');

console.log('=== SafeClaw AI 无响应修复脚本 ===');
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

// 创建新的完整文件内容
const newContent = `import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { FileInfo, Message } from '../types';
import { llmService } from '../services/llm';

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
      console.log('开始获取图片描述:', file.name);
      
      // 验证文件内容
      if (!file.content) {
        console.error('文件内容为空:', file.name);
        return '文件内容为空';
      }
      
      // 从 base64 内容中提取纯 base64 数据（移除 data:image/xxx;base64, 前缀）
      const base64Data = file.content.replace(/^data:image\\/[^;]+;base64,/, '') || '';
      
      if (base64Data.length === 0) {
        console.error('处理后的数据为空:', file.name);
        return '图片数据无效';
      }
      
      console.log('调用后端 describe_image 命令');
      const description = await invoke<string>('describe_image', {
        imageBase64: base64Data,
        fileName: file.name
      });
      
      console.log('获取到图片描述:', description.substring(0, 100) + '...');
      return description;
    } catch (error) {
      console.error('获取图片描述失败:', error);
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
      console.log('开始发送消息:', content);
      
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

      // 构建完整的用户消息内容
      let fullContent = content.trim();
      
      // 检查是否有图片文件需要描述
      const imageFiles = selectedFiles.filter(file => isImageFile(file));
      
      // 如果有图片，获取描述并更新用户消息
      if (imageFiles.length > 0) {
        setProgressText('正在分析图片...');
        
        for (let i = 0; i < imageFiles.length; i++) {
          const image = imageFiles[i];
          setProgress(((i + 1) / imageFiles.length) * 50);
          try {
            const description = await getImageDescription(image);
            fullContent += '\\n\\n[图片描述: ' + description + ']';
          } catch (error) {
            console.error('获取单张图片描述失败:', error);
            // 继续处理下一张图片，不影响主流程
          }
        }

        // 更新用户消息内容
        setMessages(prev => prev.map(msg => 
          msg.id === tempUserId ? { ...msg, content: fullContent } : msg
        ));
      }

      // 清空选择的文件
      setSelectedFiles([]);

      // 构建对话历史
      const chatHistory = messages.map(msg => ({
        role: msg.type === 'user' ? 'user' : 'assistant',
        content: msg.content
      }));
      
      // 添加当前用户消息到对话历史
      chatHistory.push({
        role: 'user',
        content: fullContent
      });

      // 调用对话模型
      setProgressText('AI 正在思考...');
      setProgress(75);
      
      try {
        const aiResponse = await llmService.chat(chatHistory);
        
        // 添加助手回复消息
        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          type: 'assistant',
          content: aiResponse,
          timestamp: new Date()
        };
        
        setMessages(prev => [...prev, assistantMessage]);
        console.log('AI 回复成功');
      } catch (error) {
        console.error('调用对话模型失败:', error);
        
        // 添加错误消息
        const errorMessage: Message = {
          id: (Date.now() + 1).toString(),
          type: 'assistant',
          content: 'AI 回复失败: ' + (error instanceof Error ? error.message : '未知错误'),
          timestamp: new Date()
        };
        
        setMessages(prev => [...prev, errorMessage]);
      }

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
console.log('修复内容:');
console.log('1. ✓ 添加 llmService 导入');
console.log('2. ✓ 修复 sendMessage 函数，添加调用对话模型的逻辑');
console.log('3. ✓ 确保图片描述获取不影响主流程');
console.log('4. ✓ 添加详细的错误捕获和日志');
console.log('5. ✓ 确保最终一定会调用 llmService.chat');
console.log('6. ✓ 已创建备份文件');
console.log('');
console.log('请重启应用以测试修复效果。');
