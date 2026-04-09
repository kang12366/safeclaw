const fs = require('fs');
const path = require('path');

console.log('🔧 开始修复图片读取功能...');

// 创建备份文件
function createBackup(filePath) {
  const backupPath = filePath + '.backup';
  if (fs.existsSync(filePath)) {
    fs.copyFileSync(filePath, backupPath);
    console.log(`✅ 已创建备份: ${backupPath}`);
    return true;
  }
  return false;
}

// 修复 ChatContext.tsx
function fixChatContext() {
  const chatContextPath = path.join(__dirname, 'src', 'contexts', 'ChatContext.tsx');
  
  if (!fs.existsSync(chatContextPath)) {
    console.log('❌ ChatContext.tsx 文件不存在');
    return false;
  }
  
  createBackup(chatContextPath);
  
  const newContent = `import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { FileInfo, ImageDescription, Message } from '../types';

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
  imageDescriptions: ImageDescription[];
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
  const [imageDescriptions, setImageDescriptions] = useState<ImageDescription[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [progressText, setProgressText] = useState<string>('');
  const [codeExecutionMode, setCodeExecutionMode] = useState<boolean>(false);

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
    const cached = imageDescriptions.find(desc => desc.fileId === file.name);
    if (cached) {
      log('使用缓存的图片描述: ' + file.name);
      return cached.description;
    }

    try {
      log('调用视觉模型描述图片: ' + file.name);
      
      // 验证文件内容
      if (!file.content) {
        log('文件内容为空: ' + file.name);
        return '文件内容为空';
      }
      
      // 从 base64 内容中提取纯 base64 数据（移除 data:image/xxx;base64, 前缀）
      const base64Data = file.content.replace(/^data:image\\/[^;]+;base64,/, '') || '';
      
      log('处理后的 base64 数据长度: ' + base64Data.length + ' 字符');
      
      if (base64Data.length === 0) {
        log('处理后的数据为空: ' + file.name);
        return '图片数据无效';
      }
      
      log('调用后端 describe_image 命令');
      const description = await invoke<string>('describe_image', {
        imageData: base64Data,
        fileName: file.name
      });
      
      log('获取到图片描述: ' + description.substring(0, 100) + '...');

      // 保存到缓存
      const newDescription: ImageDescription = {
        fileId: file.name,
        description: description,
        timestamp: Date.now()
      };
      
      setImageDescriptions(prev => [...prev, newDescription]);
      log('图片描述已缓存: ' + file.name);
      return description;
    } catch (error) {
      log('获取图片描述失败: ' + error);
      log('错误详情: ' + JSON.stringify(error));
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
      // 添加用户消息
      const userMessage: Message = {
        id: Date.now().toString(),
        type: 'user',
        content: content,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, userMessage]);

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

      // 检查是否有未描述的图片
      const imagesToDescribe = selectedFiles.filter(file => 
        isImageFile(file) && 
        !imageDescriptions.some(desc => desc.fileId === file.name)
      );

      let imageContext = '';

      if (imagesToDescribe.length > 0) {
        log('发现 ' + imagesToDescribe.length + ' 张未描述的图片');
        setProgressText('正在分析图片...');
        
        for (let i = 0; i< imagesToDescribe.length; i++) {
          const image = imagesToDescribe[i];
          setProgress(((i + 1) / imagesToDescribe.length) * 50);
          const description = await getImageDescription(image);
          imageContext += '图片 ' + image.name + ' 的描述: ' + description + '\\n\\n';
        }
      }

      // 构建助手回复内容
      let assistantContent = '';
      
      if (imageContext) {
        assistantContent = '图片分析结果:\\n\\n' + imageContext;
      } else {
        assistantContent = content.trim() ? '收到您的消息' : '已处理您的请求';
      }

      // 添加助手消息
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: assistantContent,
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, assistantMessage]);

    } catch (error) {
      log('发送消息失败: ' + error);
      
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
      
      // 清空选择的文件
      setSelectedFiles([]);
      
      setTimeout(() => {
        setProgress(0);
        setProgressText('');
      }, 1000);
    }
  };

  // 简单的日志函数
  const log = (message: string) => {
    console.log('[ChatContext] ' + message);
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
    setCodeExecutionMode,
    imageDescriptions
  };

  return<ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
};`;
  
  fs.writeFileSync(chatContextPath, newContent);
  console.log('✅ 已修复 ChatContext.tsx');
  return true;
}

// 创建修复指南
function createFixGuide() {
  const guideContent = '# 图片读取功能修复指南\n\n## 问题修复内容\n\n1. **修复类型不匹配**：更新 ChatContext 使用 Message 类型而不是 ChatMessage 类型\n2. **添加缺失的状态和函数**：\n   - isLoading：加载状态\n   - progress：进度值\n   - progressText：进度文本\n   - codeExecutionMode：代码执行模式\n   - clearFiles：清空文件函数\n   - stopGeneration：停止生成函数\n   - setCodeExecutionMode：设置代码执行模式函数\n3. **修复消息处理逻辑**：正确处理文件消息和图片描述\n\n## 使用步骤\n\n1. **运行修复脚本**：\n   ```bash\n   node fix_image_reading.cjs\n   ```\n\n2. **重启应用**：\n   ```bash\n   npm run tauri dev\n   ```\n\n3. **测试图片理解功能**：\n   - 上传图片并发送消息\n   - 检查控制台日志\n   - AI 应该返回图片描述\n\n## 备份文件\n\n- src/contexts/ChatContext.tsx.backup\n\n如果修复后出现问题，可以恢复备份文件。\n';
  
  fs.writeFileSync(path.join(__dirname, 'IMAGE_READING_FIX_GUIDE.md'), guideContent);
  console.log('✅ 已创建修复指南: IMAGE_READING_FIX_GUIDE.md');
}

// 主函数
function main() {
  console.log('=' .repeat(50));
  console.log('SafeClaw 图片读取功能修复脚本');
  console.log('=' .repeat(50));
  
  // 修复 ChatContext.tsx
  console.log('\n🔧 修复 ChatContext.tsx...');
  fixChatContext();
  
  // 创建修复指南
  createFixGuide();
  
  console.log('\n' + '=' .repeat(50));
  console.log('修复完成！');
  console.log('=' .repeat(50));
  console.log('\n下一步操作：');
  console.log('1. 重启应用: npm run tauri dev');
  console.log('2. 测试图片理解功能');
  console.log('3. 检查控制台日志');
  console.log('\n详细指南请查看: IMAGE_READING_FIX_GUIDE.md');
}

// 运行脚本
main();
