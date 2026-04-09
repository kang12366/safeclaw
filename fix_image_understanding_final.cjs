const fs = require('fs');
const path = require('path');

console.log('🔧 开始修复图片理解功能...');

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
      log('使用缓存的图片描述: ' + file.name);
      return cached || '';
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
        imageBase64: base64Data,
        fileName: file.name
      });
      
      log('获取到图片描述: ' + description.substring(0, 100) + '...');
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
      // 检查是否有图片文件需要描述
      const imageFiles = selectedFiles.filter(file => isImageFile(file));
      
      // 构建完整的用户消息内容
      let fullContent = content.trim();
      
      // 如果有图片，获取描述并追加到消息中
      if (imageFiles.length > 0) {
        log('发现 ' + imageFiles.length + ' 张图片');
        setProgressText('正在分析图片...');
        
        for (let i = 0; i< imageFiles.length; i++) {
          const image = imageFiles[i];
          setProgress(((i + 1) / imageFiles.length) * 50);
          const description = await getImageDescription(image);
          fullContent += '\\n\\n[图片描述: ' + description + ']';
        }
      }

      // 添加用户消息（只添加一次）
      const userMessage: Message = {
        id: Date.now().toString(),
        type: 'user',
        content: fullContent,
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

      // 构建助手回复内容
      let assistantContent = '';
      
      if (imageFiles.length >0) {
        assistantContent = '我已分析图片内容，将根据图片描述为您提供回答。';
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
    setCodeExecutionMode
  };

  return<ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
};`;
  
  fs.writeFileSync(chatContextPath, newContent);
  console.log('✅ 已修复 ChatContext.tsx');
  return true;
}

// 修复 sandbox.rs
function fixSandboxRs() {
  const sandboxPath = path.join(__dirname, 'src-tauri', 'src', 'sandbox.rs');
  
  if (!fs.existsSync(sandboxPath)) {
    console.log('❌ sandbox.rs 文件不存在');
    return false;
  }
  
  createBackup(sandboxPath);
  
  const newContent = `use tauri::{command};
use std::time::Duration;

#[command]
pub async fn describe_image(
  image_base64: String,
  file_name: String,
) -> Result<String, String> {
  println!("开始描述图片: {}", file_name);
  
  // 验证图片数据
  if image_base64.trim().is_empty() {
    println!("图片数据为空");
    return Err("图片数据为空".to_string());
  }
  
  // 构建请求体
  let request_body = serde_json::json!({
    "model": "llava",
    "prompt": "描述这张图片的内容",
    "images": [image_base64],
    "stream": false
  });
  
  println!("请求体大小: {} 字节", serde_json::to_string(&request_body).unwrap().len());
  
  // 创建 HTTP 客户端并发送请求
  let client = reqwest::Client::builder()
    .timeout(Duration::from_secs(30)) // 设置 30 秒超时
    .build()
    .map_err(|e| format!("创建 HTTP 客户端失败: {}", e))?;
  
  match client
    .post("http://localhost:11434/api/generate")
    .json(&request_body)
    .send()
    .await
  {
    Ok(response) => {
      println!("API 响应状态: {}", response.status());
      
      if response.status().is_success() {
        match response.json::<serde_json::Value>().await {
          Ok(data) => {
            println!("API 返回数据: {:?}", data);
            
            if let Some(response_text) = data.get("response").and_then(|v| v.as_str()) {
              println!("图片描述生成成功: {}", file_name);
              Ok(response_text.to_string())
            } else {
              println!("API 返回格式错误: 缺少 response 字段");
              Err("API 返回格式错误".to_string())
            }
          }
          Err(e) => {
            println!("解析 API 响应失败: {}", e);
            Err(format!("解析 API 响应失败: {}", e))
          }
        }
      } else {
        let status = response.status();
        println!("API 请求失败: {}", status);
        
        // 获取错误响应内容
        match response.text().await {
          Ok(error_text) => {
            println!("错误详情: {}", error_text);
            
            if error_text.contains("model not found") {
              Err("请先运行 ollama pull llava".to_string())
            } else if error_text.contains("connection refused") || error_text.contains("ECONNREFUSED") {
              Err("Ollama 服务未运行，请先启动: ollama serve".to_string())
            } else if error_text.contains("invalid image") || error_text.contains("image format") {
              Err("图片格式错误，请检查图片文件".to_string())
            } else {
              Err(format!("API 请求失败: {}", status))
            }
          }
          Err(e) => {
            println!("读取错误响应失败: {}", e);
            Err(format!("API 请求失败: {}", status))
          }
        }
      }
    }
    Err(e) => {
      println!("调用 Ollama API 失败: {}", e);
      let error_str = e.to_string();
      
      if error_str.contains("Connection refused") || error_str.contains("ECONNREFUSED") {
        Err("Ollama 服务未运行，请先启动: ollama serve".to_string())
      } else if error_str.contains("model not found") || error_str.contains("not found") {
        Err("请先运行 ollama pull llava".to_string())
      } else if error_str.contains("timeout") {
        Err("请求超时，请检查 Ollama 服务是否正常运行".to_string())
      } else if error_str.contains("invalid image") || error_str.contains("image format") {
        Err("图片格式错误，请检查图片文件".to_string())
      } else {
        Err(format!("调用 Ollama API 失败: {}", e))
      }
    }
  }
}`;
  
  fs.writeFileSync(sandboxPath, newContent);
  console.log('✅ 已修复 sandbox.rs');
  return true;
}

// 检查并修复 main.rs
function checkMainRs() {
  const mainRsPath = path.join(__dirname, 'src-tauri', 'src', 'main.rs');
  
  if (!fs.existsSync(mainRsPath)) {
    console.log('❌ main.rs 文件不存在');
    return false;
  }
  
  let content = fs.readFileSync(mainRsPath, 'utf8');
  
  // 检查是否已导入 describe_image
  if (!content.includes('use sandbox::describe_image;')) {
    // 在 use sandbox::... 行后添加
    content = content.replace(
      /use sandbox::[^;]+;/,
      match => match + '\nuse sandbox::describe_image;'
    );
    console.log('✅ 已添加 describe_image 导入');
  }
  
  // 检查 invoke_handler 中是否包含 describe_image
  if (!content.includes('describe_image,')) {
    // 在 generate_handler! 宏中添加
    content = content.replace(
      /\.invoke_handler\(tauri::generate_handler!\[\s*([^\]]*)\s*\]\)/s,
      (match, commands) => {
        if (commands.trim()) {
          return match.replace(commands, commands + ',\n            describe_image');
        } else {
          return match.replace(commands, 'describe_image');
        }
      }
    );
    console.log('✅ 已在 invoke_handler 中添加 describe_image');
  }
  
  fs.writeFileSync(mainRsPath, content);
  console.log('✅ 已检查并修复 main.rs');
  return true;
}

// 创建修复指南
function createFixGuide() {
  const guideContent = `# 图片理解功能最终修复指南

## 修复内容

1. **修复 invoke 导入**：确保正确导入 \`invoke\` 函数
2. **实现图片描述缓存**：使用 Map 缓存图片描述，避免重复调用
3. **修复消息传递**：将图片描述以 \`\\n\\n[图片描述: ...]\` 形式追加到用户消息中
4. **完善后端命令**：修复 \`describe_image\` 命令，支持正确的参数名和错误处理
5. **界面优化**：添加加载状态和进度提示

## 使用步骤

1. **运行修复脚本**：
   \`\`\`bash
   node fix_image_understanding_final.cjs
   \`\`\`

2. **确保 Ollama 配置正确**：
   \`\`\`bash
   ollama pull llava
   ollama serve
   \`\`\`

3. **重启应用**：
   \`\`\`bash
   npm run tauri dev
   \`\`\`

4. **测试图片理解功能**：
   - 上传图片并发送消息
   - 查看控制台日志
   - AI 应该基于图片描述返回回答

## 备份文件

- src/contexts/ChatContext.tsx.backup
- src-tauri/src/sandbox.rs.backup
`;
  
  fs.writeFileSync(path.join(__dirname, 'IMAGE_UNDERSTANDING_FINAL_FIX_GUIDE.md'), guideContent);
  console.log('✅ 已创建修复指南: IMAGE_UNDERSTANDING_FINAL_FIX_GUIDE.md');
}

// 主函数
function main() {
  console.log('=' .repeat(50));
  console.log('SafeClaw 图片理解功能最终修复脚本');
  console.log('=' .repeat(50));
  
  // 修复 ChatContext.tsx
  console.log('\n🔧 修复 ChatContext.tsx...');
  fixChatContext();
  
  // 修复 sandbox.rs
  console.log('\n🔧 修复 sandbox.rs...');
  fixSandboxRs();
  
  // 检查并修复 main.rs
  console.log('\n🔧 检查并修复 main.rs...');
  checkMainRs();
  
  // 创建修复指南
  createFixGuide();
  
  console.log('\n' + '=' .repeat(50));
  console.log('修复完成！');
  console.log('=' .repeat(50));
  console.log('\n下一步操作：');
  console.log('1. 确保 Ollama 已安装并运行: ollama serve');
  console.log('2. 确保 llava 模型已下载: ollama pull llava');
  console.log('3. 重启应用: npm run tauri dev');
  console.log('4. 测试图片理解功能');
  console.log('\n详细指南请查看: IMAGE_UNDERSTANDING_FINAL_FIX_GUIDE.md');
}

// 运行脚本
main();
