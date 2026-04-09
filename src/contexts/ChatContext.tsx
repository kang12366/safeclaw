import React, { createContext, useContext, useState, ReactNode, useCallback } from 'react';
import { invoke } from '@tauri-apps/api/core';
import * as dialog from '@tauri-apps/plugin-dialog';
import { FileInfo, Message } from '../types';
import { llmService } from '../services/llm';
import { codeGenService } from '../services/codeGen';
import path from 'path';

// 检查是否在 Tauri 环境中运行
function isTauriEnvironment(): boolean {
    return typeof window !== 'undefined' && 
        (window.__TAURI__ !== undefined || window.__TAURI_INTERNALS__ !== undefined);
}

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
  clearMessages: () => void;
  sendMessage: (content: string) => Promise<void>;
  stopGeneration: () => void;
  setCodeExecutionMode: (mode: boolean) => void;
  executeCode: (code: string, prompt: string) => Promise<void>;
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
  const addFile = useCallback((file: FileInfo) => {
    console.log('=== addFile 被调用 ===');
    console.log('添加的文件:', file);
    console.log('文件扩展名:', file.name.split('.').pop()?.toLowerCase());
    // 检查是否已存在相同文件
    setSelectedFiles(prev => {
      console.log('添加前的 selectedFiles 数量:', prev.length);
      const exists = prev.some(existing => 
        existing.name === file.name && existing.size === file.size
      );
      if (exists) {
        console.log(`文件已存在: ${file.name}`);
        return prev;
      }
      const newFiles = [...prev, file];
      console.log('添加后的 selectedFiles 数量:', newFiles.length);
      return newFiles;
    });
  }, []);

  // 从选择列表中移除文件（按索引）
  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  // 清空选择的文件
  const clearFiles = () => {
    setSelectedFiles([]);
  };

  // 清空聊天记录
  const clearMessages = () => {
    setMessages([]);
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
    const isImage = ['jpg', 'jpeg', 'png', 'gif', 'bmp'].includes(ext);
    console.log('isImageFile 检查:', {
      file_name: file.name,
      extension: ext,
      isImage: isImage
    });
    return isImage;
  };

  // 获取图片描述
  const getImageDescription = async (file: FileInfo): Promise<string> => {
    console.log('=== 开始获取图片描述 ===');
    console.log('文件名:', file.name);
    console.log('文件完整信息:', file);
    
    // 检查缓存中是否已有描述
    if (imageDescriptions.has(file.name)) {
      const cached = imageDescriptions.get(file.name);
      console.log('使用缓存的图片描述');
      return cached || '';
    }

    try {
      console.log('验证文件路径');
      
      // 验证文件路径
      if (!file.content) {
        console.error('文件路径为空');
        return '文件路径为空';
      }
      
      console.log('文件路径:', file.content);
      
      // 检查 Tauri 环境
      console.log('检查 Tauri 环境:', isTauriEnvironment());
      if (!isTauriEnvironment()) {
          console.log('不在Tauri环境中，无法获取图片描述');
          return '请在Tauri窗口环境中使用图片识别功能';
      }
      
      // 获取 LLM 配置
      const config = llmService.getConfig();
      console.log('使用 Ollama 配置:', config);
      
      console.log('=== 先调用测试函数 ===');
      const testResult = await invoke<string>('test_image_processing', {
        imagePath: file.content,
        fileName: file.name,
      });
      console.log('测试函数结果:', testResult);
      
      console.log('=== 再调用 describe_image_with_ocr 命令 ===');
      console.log('文件信息:', file);
      console.log('file.content 类型:', typeof file.content);
      console.log('file.content 长度:', file.content ? file.content.length : 0);
      console.log('file.content 前 100 字符:', file.content ? file.content.substring(0, 100) : '空');
      
      const invokeParams = {
        imagePath: file.content,
        fileName: file.name,
        baseUrl: config.baseUrl,
        model: 'llava:latest',
      };
      console.log('传递的参数:', invokeParams);
      
      console.log('开始调用 invoke...');
      const description = await invoke<string>('describe_image_with_ocr', invokeParams);
      console.log('获取到图片描述:', description);
      return description;
    } catch (error) {
      console.error('获取图片描述失败:', error);
      console.error('错误详情:', JSON.stringify(error, null, 2));
      return error instanceof Error ? error.message : '无法获取图片描述';
    }
  };

  // 执行代码
  const executeCode = async (code: string, _prompt: string) => {
    console.log('=== 开始执行代码 ===');
    console.log('执行代码:', code);
    
    try {
      // 分析代码操作摘要
      const action = codeGenService.analyzeCodeAction(code);
      
      // 弹出确认对话框
      const confirmed = await dialog.confirm(`即将${action}，是否继续？`);
      
      if (!confirmed) {
        console.log('用户取消代码执行');
        const cancelMessage: Message = {
          id: (Date.now() + 1).toString(),
          type: 'assistant',
          content: '代码执行已取消',
          timestamp: new Date()
        };
        setMessages(prev => [...prev, cancelMessage]);
        return;
      }
      
      // 添加代码执行消息
      const codeMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: '```python\n' + code + '\n```',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, codeMessage]);
      
      // 执行代码（最多重试3次）
      let result = '';
      let currentCode = code;
      let retryCount = 0;
      const maxRetries = 3;
      
      while (retryCount < maxRetries) {
        try {
          console.log(`执行代码，尝试 ${retryCount + 1}/${maxRetries}`);
          // 检查 Tauri 环境
          if (!isTauriEnvironment()) {
            throw new Error('必须在 Tauri 环境中执行代码');
          }
          result = await invoke('execute_python', { code: currentCode });
          console.log('代码执行成功:', result);
          break;
        } catch (error) {
          retryCount++;
          console.error(`代码执行失败 (${retryCount}/${maxRetries}):`, error);
          
          // 获取完整的错误信息
          let errorMessage = '';
          if (error instanceof Error) {
            errorMessage = error.message;
            console.error('错误详情:', error.stack);
          } else {
            errorMessage = String(error);
          }
          
          if (retryCount >= maxRetries) {
            // 抛出包含完整错误信息的异常
            throw new Error(`代码执行失败: ${errorMessage}`);
          }
          
          // 尝试修复代码
          console.log('尝试修复代码...');
          try {
            currentCode = await codeGenService.fixCode(currentCode, errorMessage);
            console.log('代码修复成功');
          } catch (fixError) {
            console.error('代码修复失败:', fixError);
            throw new Error(`代码修复失败: ${fixError instanceof Error ? fixError.message : String(fixError)}`);
          }
        }
      }
      
      // 添加执行结果消息
      let resultContent = '代码执行成功！\n\n';
      
      // 解析生成的文件路径
      const filePathMatch = result.match(/生成文件路径:\s*(.+)/);
      let generatedFilePath = null;
      
      if (filePathMatch && filePathMatch[1]) {
        generatedFilePath = filePathMatch[1].trim();
        console.log('解析到生成的文件路径:', generatedFilePath);
      }
      
      // 如果是教学辅助相关的代码（包含成绩统计），显示下载提示
      if (_prompt.includes('成绩') || _prompt.includes('教学辅助') || _prompt.includes('统计') || generatedFilePath) {
        if (generatedFilePath) {
          resultContent += '📊 统计结果已生成！\n\n';
          resultContent += '\n\n💾 文件信息：\n';
          resultContent += '生成的文件：' + path.basename(generatedFilePath) + '\n';
          resultContent += '文件路径：' + generatedFilePath + '\n\n';
          
          // 添加下载按钮提示
          resultContent += '\n\n🖱️ 操作选项：\n';
          resultContent += '• 点击下方按钮打开文件所在目录\n';
          resultContent += '• 或手动前往沙箱临时目录查看文件\n\n';
          
          // 尝试打开临时目录
          try {
            await invoke('open_temp_dir');
            resultContent += '✅ 已为您打开文件所在目录\n';
          } catch (error) {
            console.error('打开临时目录失败:', error);
            resultContent += '⚠️ 无法自动打开目录，请手动前往沙箱临时目录查看\n';
          }
        } else {
          resultContent += '代码执行成功，但未找到生成的文件路径\n\n';
          resultContent += '请检查代码是否正确输出了文件路径\n';
        }
      } else {
        // 普通代码执行结果
        resultContent += result + '\n\n';
        
        // 如果代码涉及文件操作，提示用户文件位置
        if (code.includes('open(') || code.includes('write') || code.includes('save') || code.includes('file') || code.includes('mkdir')) {
          try {
            const tempDir = await invoke('get_temp_dir');
            resultContent += '\n\n📁 文件保存位置：\n';
            resultContent += '生成的文件保存在：' + tempDir;
          } catch (error) {
            console.error('获取临时目录失败:', error);
            resultContent += '\n\n📁 文件保存位置提示：\n';
            resultContent += '生成的文件保存在沙箱临时目录中。\n';
            resultContent += '在 Windows 上：%APPDATA%\\SafeClaw\\temp\n';
            resultContent += '在 macOS 上：~/Library/Application Support/SafeClaw/temp\n';
            resultContent += '在 Linux 上：~/.config/safeclaw/temp';
          }
        }
      }
      
      const resultMessage: Message = {
        id: (Date.now() + 2).toString(),
        type: 'assistant',
        content: resultContent,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, resultMessage]);
      
    } catch (error) {
      console.error('代码执行最终失败:', error);
      console.error('错误堆栈:', error instanceof Error ? error.stack : null);
      
      // 添加详细的错误消息
      let errorContent = '代码执行遇到问题：\n\n';
      
      if (error instanceof Error) {
        errorContent += '错误信息: ' + error.message + '\n\n';
        if (error.stack) {
          errorContent += '错误详情:\n```\n' + error.stack + '\n```\n';
        }
      } else {
        errorContent += '错误信息: ' + String(error) + '\n';
      }
      
      errorContent += '\n请检查代码逻辑或查看控制台日志获取更多信息。';
      
      const errorMessage: Message = {
        id: (Date.now() + 2).toString(),
        type: 'assistant',
        content: errorContent,
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, errorMessage]);
    }
  };

  // 发送消息
  const sendMessage = async (content: string) => {
    console.log('=== 发送消息调试信息 ===');
    console.log('LLM 配置:', llmService.getConfig());
    console.log('使用的 base_url:', llmService.getConfig().baseUrl);
    console.log('选择的文件数量:', selectedFiles.length);
    console.log('=== 开始 sendMessage ===');
    console.log('用户输入:', content);
    console.log('选择的文件数量:', selectedFiles.length);
    console.log('代码执行模式:', codeExecutionMode);

    if (!content.trim() && selectedFiles.length === 0) {
      console.log('内容为空且无文件，直接返回');
      return;
    }

    setIsLoading(true);
    setProgress(0);
    setProgressText('正在处理...');

    // 确保最终会调用对话模型的标志
    let shouldCallChat = true;

    try {
      // 添加临时用户消息
      const tempUserId = Date.now().toString();
      const tempUserMessage: Message = {
        id: tempUserId,
        type: 'user',
        content: content.trim(),
        timestamp: new Date()
      };
      
      console.log('添加临时用户消息，ID:', tempUserId);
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
        console.log('添加文件消息:', file.name);
        setMessages(prev => [...prev, fileMessage]);
      }

      // 构建完整的用户消息内容
      let fullContent = content.trim();
      
      // 检查是否有图片文件需要描述
      const imageFiles = selectedFiles.filter(file => isImageFile(file));
      console.log('图片文件数量:', imageFiles.length);
      
      // 如果有图片，获取描述并更新用户消息
      if (imageFiles.length > 0) {
        console.log('开始处理图片描述');
        console.log('图片文件详情:', imageFiles);
        setProgressText('正在分析图片...');
        
        for (let i = 0; i < imageFiles.length; i++) {
          const image = imageFiles[i];
          console.log('处理第', i + 1, '张图片:', image.name);
          console.log('图片文件信息:', image);
          setProgress(((i + 1) / imageFiles.length) * 50);
          try {
            console.log('开始调用 getImageDescription');
            const description = await getImageDescription(image);
            console.log('获取到图片描述:', description);
            fullContent += '\n\n[图片描述: ' + description + ']';
            console.log('成功获取图片描述，已追加到内容');
          } catch (error) {
            console.error('获取单张图片描述失败:', error);
            console.error('错误详情:', JSON.stringify(error, null, 2));
            // 继续处理下一张图片，不影响主流程
            console.log('继续处理下一张图片');
          }
        }

        // 更新用户消息内容
        console.log('更新用户消息内容，添加图片描述');
        setMessages(prev => prev.map(msg => 
          msg.id === tempUserId ? { ...msg, content: fullContent } : msg
        ));
      }

      // 检查是否需要调用对话模型
      if (codeExecutionMode || fullContent.startsWith('/exec')) {
        console.log('代码执行模式或使用 /exec 命令，准备生成代码');
        shouldCallChat = false;
        
        // 处理 /exec 命令
        if (fullContent.startsWith('/exec')) {
          fullContent = fullContent.substring(5).trim();
        }
        
        // 收集文件内容
        let fileContents = '';
        let uploadFilePath = '';
        let uploadFileName = '';
        for (const file of selectedFiles) {
          if (file.content) {
            fileContents += `文件名: ${file.name}\n内容:\n${file.content}\n\n`;
            // 保存第一个文件的路径信息用于教学辅助
            if (!uploadFilePath && (file.name.endsWith('.xlsx') || file.name.endsWith('.xls'))) {
              // 如果内容包含"文件路径:"，则提取路径
              if (file.content.includes('文件路径:')) {
                const pathMatch = file.content.match(/文件路径:\s*(.+)/);
                if (pathMatch && pathMatch[1]) {
                  uploadFilePath = pathMatch[1].trim();
                }
              } else {
                uploadFilePath = file.content;
              }
              uploadFileName = file.name;
            }
          }
        }
        
        // 清空选择的文件
        console.log('清空选择的文件');
        setSelectedFiles([]);
        
        // 生成代码（所有功能都使用AI生成，包括教学辅助）
        setProgressText('正在生成代码...');
        setProgress(75);
        
        try {
          const code = await codeGenService.generateCode(fullContent, selectedFiles, fileContents, uploadFilePath || selectedFiles[0]?.content || '', uploadFileName || selectedFiles[0]?.name || '');
          console.log('代码生成成功');
          
          // 静态规则校验
          if (!codeGenService.validateCode(code)) {
            throw new Error('代码违反安全规则');
          }
          
          // 执行代码
          await executeCode(code, fullContent);
          
        } catch (error) {
          console.error('代码生成或执行失败:', error);
          
          const errorMessage: Message = {
            id: (Date.now() + 1).toString(),
            type: 'assistant',
            content: `代码处理失败: ${error instanceof Error ? error.message : '未知错误'}`,
            timestamp: new Date()
          };
          
          setMessages(prev => [...prev, errorMessage]);
        }
      }

      // 调用对话模型（普通对话模式）
      if (shouldCallChat) {
        console.log('=== 准备调用对话模型 ===');
        
        // 构建对话历史（使用最新的消息状态）
        const currentMessages = [...messages];
        currentMessages.push({
          id: tempUserId,
          type: 'user',
          content: fullContent,
          timestamp: new Date()
        });
        
        const chatHistory = currentMessages.map(msg => ({
          role: msg.type === 'user' ? ('user' as const) : ('assistant' as const),
          content: msg.content
        }));
        
        console.log('对话历史长度:', chatHistory.length);
        console.log('最后一条消息内容:', chatHistory[chatHistory.length - 1].content.substring(0, 100) + '...');

        // 调用对话模型
        setProgressText('AI 正在思考...');
        setProgress(75);
        
        console.log('调用 llmService.chat');
        try {
          const aiResponse = await llmService.chat(chatHistory);
          console.log('AI 回复成功:', aiResponse.substring(0, 100) + '...');
          
          // 添加助手回复消息
          const assistantMessage: Message = {
            id: (Date.now() + 1).toString(),
            type: 'assistant',
            content: aiResponse,
            timestamp: new Date()
          };
          
          setMessages(prev => [...prev, assistantMessage]);
          console.log('助手消息已添加到界面');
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
          console.log('错误消息已添加到界面');
        }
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
      console.log('=== sendMessage 执行完成 ===');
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
    clearMessages,
    sendMessage,
    stopGeneration,
    setCodeExecutionMode,
    executeCode
  };

  return<ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
};
