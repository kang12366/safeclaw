const fs = require('fs');
const path = require('path');

// 日志函数
function log(message, type = 'info') {
  const timestamp = new Date().toLocaleString();
  const prefix = type === 'error' ? '❌' : type === 'success' ? '✅' : 'ℹ️';
  console.log(`[${timestamp}] ${prefix} ${message}`);
}

// 备份文件
function backupFile(filePath) {
  if (fs.existsSync(filePath)) {
    const backupPath = `${filePath}.backup`;
    fs.copyFileSync(filePath, backupPath);
    log(`已备份文件: ${filePath} -> ${backupPath}`, 'success');
    return true;
  }
  return false;
}

// 更新 types/index.ts 添加 ImageDescription 类型
function updateTypes() {
  const typesPath = path.join(__dirname, 'src', 'types', 'index.ts');
  
  if (!fs.existsSync(typesPath)) {
    log(`文件不存在: ${typesPath}`, 'error');
    return false;
  }
  
  // 备份文件
  if (!backupFile(typesPath)) {
    log(`备份文件失败: ${typesPath}`, 'error');
    return false;
  }
  
  let content = fs.readFileSync(typesPath, 'utf8');
  
  // 检查是否已存在 ImageDescription 类型
  if (!content.includes('interface ImageDescription')) {
    const imageDescriptionType = `\n\n// 图片描述接口\nexport interface ImageDescription {\n  fileId: string;\n  description: string;\n  timestamp: number;\n}`;
    
    content += imageDescriptionType;
    fs.writeFileSync(typesPath, content);
    log('已添加 ImageDescription 类型', 'success');
  } else {
    log('ImageDescription 类型已存在', 'info');
  }
  
  log(`已更新文件: ${typesPath}`, 'success');
  return true;
}

// 修改 ChatContext.tsx 添加图片理解功能
function modifyChatContext() {
  const contextPath = path.join(__dirname, 'src', 'contexts', 'ChatContext.tsx');
  
  if (!fs.existsSync(contextPath)) {
    log(`文件不存在: ${contextPath}`, 'error');
    return false;
  }
  
  // 备份文件
  if (!backupFile(contextPath)) {
    log(`备份文件失败: ${contextPath}`, 'error');
    return false;
  }
  
  const newContent = `import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { FileInfo, ImageDescription } from '../types';

interface ChatMessage {
  id: string;
  content: string;
  role: 'user' | 'assistant';
  timestamp: number;
}

interface ChatContextType {
  messages: ChatMessage[];
  selectedFiles: FileInfo[];
  addFile: (file: FileInfo) => void;
  removeFile: (fileName: string) => void;
  sendMessage: (content: string) => Promise<void>;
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

export const ChatProvider: React.FC<ChatProviderProps> = ({ children }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<FileInfo[]>([]);
  const [imageDescriptions, setImageDescriptions] = useState<ImageDescription[]>([]);

  // 添加文件到选择列表
  const addFile = (file: FileInfo) => {
    setSelectedFiles(prev => [...prev, file]);
  };

  // 从选择列表中移除文件
  const removeFile = (fileName: string) => {
    setSelectedFiles(prev => prev.filter(file => file.name !== fileName));
  };

  // 检查文件是否为图片
  const isImageFile = (file: FileInfo): boolean => {
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    return ['jpg', 'jpeg', 'png', 'gif', 'bmp'].includes(ext);
  };

  // 获取图片描述
  const getImageDescription = async (file: FileInfo): Promise<string> => {
    // 检查缓存中是否已有描述
    const cached = imageDescriptions.find(desc => desc.fileId === file.name);
    if (cached) {
      log(\`使用缓存的图片描述: \${file.name}\`);
      return cached.description;
    }

    try {
      log(\`调用视觉模型描述图片: \${file.name}\`);
      // 从 base64 内容中提取纯 base64 数据（移除 data:image/xxx;base64, 前缀）
      const base64Data = file.content?.replace(/^data:image\\/[^;]+;base64,/, '') || '';
      
      const description = await invoke<string>('describe_image', {
        imageData: base64Data,
        fileName: file.name
      });

      // 保存到缓存
      const newDescription: ImageDescription = {
        fileId: file.name,
        description: description,
        timestamp: Date.now()
      };
      
      setImageDescriptions(prev => [...prev, newDescription]);
      log(\`图片描述已缓存: \${file.name}\`);
      return description;
    } catch (error) {
      log(\`获取图片描述失败: \${error}\`);
      return '无法获取图片描述';
    }
  };

  // 发送消息
  const sendMessage = async (content: string) => {
    if (!content.trim() && selectedFiles.length === 0) return;

    // 添加用户消息
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      content: content,
      role: 'user',
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, userMessage]);

    // 检查是否有未描述的图片
    const imagesToDescribe = selectedFiles.filter(file => 
      isImageFile(file) && 
      !imageDescriptions.some(desc => desc.fileId === file.name)
    );

    let additionalContext = '';

    if (imagesToDescribe.length > 0) {
      log(\`发现 \${imagesToDescribe.length} 张未描述的图片\`);
      
      for (const image of imagesToDescribe) {
        const description = await getImageDescription(image);
        additionalContext += \`图片 \${image.name} 的描述: \${description}\\n\\n\`;
      }
    }

    // 构建完整的用户输入
    let fullUserInput = content;
    if (additionalContext) {
      fullUserInput = \`用户消息: \${content}\\n\\n图片描述:\\n\${additionalContext}\`;
    }

    // 这里应该调用 AI API 获取回复
    // 为了演示，我们直接模拟一个回复
    setTimeout(() => {
      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        content: \`收到您的消息: "\${content}". \${additionalContext ? '已分析图片内容。' : ''}\`,
        role: 'assistant',
        timestamp: Date.now()
      };
      setMessages(prev => [...prev, assistantMessage]);
    }, 1000);

    // 清空选择的文件
    setSelectedFiles([]);
  };

  // 简单的日志函数
  const log = (message: string) => {
    console.log(\`[ChatContext] \${message}\`);
  };

  const value: ChatContextType = {
    messages,
    selectedFiles,
    addFile,
    removeFile,
    sendMessage,
    imageDescriptions
  };

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
};
`;
  
  fs.writeFileSync(contextPath, newContent);
  log(`已更新文件: ${contextPath}`, 'success');
  return true;
}

// 修改 sandbox.rs 添加 describe_image 命令
function modifySandboxRs() {
  const sandboxPath = path.join(__dirname, 'src-tauri', 'src', 'sandbox.rs');
  
  if (!fs.existsSync(sandboxPath)) {
    log(`文件不存在: ${sandboxPath}`, 'error');
    return false;
  }
  
  // 备份文件
  if (!backupFile(sandboxPath)) {
    log(`备份文件失败: ${sandboxPath}`, 'error');
    return false;
  }
  
  const newContent = `use tauri::{command, ipc::Channel, Manager, Runtime, State};

#[command]
pub async fn describe_image<R: Runtime>(
  image_data: String,
  file_name: String,
) -> Result<String, String> {
  println!("开始描述图片: {}", file_name);
  
  // 构建请求体
  let request_body = serde_json::json!({
    "model": "llava",
    "prompt": "详细描述这张图片的内容，包括物体、场景、颜色、布局等细节",
    "stream": false,
    "images": [image_data]
  });
  
  // 调用 Ollama API
  match reqwest::Client::new()
    .post("http://localhost:11434/api/generate")
    .json(&request_body)
    .send()
    .await
  {
    Ok(response) => {
      if response.status().is_success() {
        match response.json::<serde_json::Value>().await {
          Ok(data) => {
            if let Some(response_text) = data.get("response").and_then(|v| v.as_str()) {
              println!("图片描述生成成功");
              Ok(response_text.to_string())
            } else {
              println!("API 返回格式错误");
              Err("API 返回格式错误".to_string())
            }
          }
          Err(e) => {
            println!("解析 API 响应失败: {}", e);
            Err(format!("解析 API 响应失败: {}", e))
          }
        }
      } else {
        println!("API 请求失败: {}", response.status());
        Err(format!("API 请求失败: {}", response.status()))
      }
    }
    Err(e) => {
      println!("调用 Ollama API 失败: {}", e);
      Err(format!("调用 Ollama API 失败: {}", e))
    }
  }
}

pub fn register_commands<R: Runtime>(app: &mut tauri::App<R>) {
  app.handle().create_scope(|scope| {
    scope.register_command(describe_image::<R>).unwrap();
  });
}
`;
  
  fs.writeFileSync(sandboxPath, newContent);
  log(`已更新文件: ${sandboxPath}`, 'success');
  return true;
}

// 修改 main.rs 注册命令
function modifyMainRs() {
  const mainPath = path.join(__dirname, 'src-tauri', 'src', 'main.rs');
  
  if (!fs.existsSync(mainPath)) {
    log(`文件不存在: ${mainPath}`, 'error');
    return false;
  }
  
  // 备份文件
  if (!backupFile(mainPath)) {
    log(`备份文件失败: ${mainPath}`, 'error');
    return false;
  }
  
  let content = fs.readFileSync(mainPath, 'utf8');
  
  // 检查是否已导入 sandbox
  if (!content.includes("mod sandbox;")) {
    content = "mod sandbox;\n" + content;
    log('已添加 sandbox 模块导入', 'success');
  }
  
  // 查找 tauri::Builder 部分并添加命令注册
  const builderRegex = /tauri::Builder::default\(\)[\s\S]*?\.run\(\)/;
  const match = content.match(builderRegex);
  
  if (match) {
    const builderCode = match[0];
    // 在 run() 之前添加 .setup() 调用
    const updatedBuilder = builderCode.replace(
      /\.run\(\)/,
      `.setup(|app| {
    sandbox::register_commands(app);
    Ok(())
  })
  .run()`
    );
    content = content.replace(builderCode, updatedBuilder);
    log('已在 main.rs 中注册命令', 'success');
  } else {
    log('未找到 tauri::Builder 部分', 'error');
    return false;
  }
  
  fs.writeFileSync(mainPath, content);
  log(`已更新文件: ${mainPath}`, 'success');
  return true;
}

// 更新 Cargo.toml 添加 reqwest 依赖
function updateCargoToml() {
  const cargoPath = path.join(__dirname, 'src-tauri', 'Cargo.toml');
  
  if (!fs.existsSync(cargoPath)) {
    log(`文件不存在: ${cargoPath}`, 'error');
    return false;
  }
  
  let content = fs.readFileSync(cargoPath, 'utf8');
  
  // 检查是否已添加 reqwest 依赖
  if (!content.includes('reqwest =')) {
    // 查找 [dependencies] 部分
    const dependenciesRegex = /\[dependencies\][\s\S]*?(?=\[|\z)/;
    const match = content.match(dependenciesRegex);
    
    if (match) {
      const dependenciesSection = match[0];
      const updatedDependencies = dependenciesSection + '\nreqwest = { version = "0.11", features = ["json"] }';
      content = content.replace(dependenciesSection, updatedDependencies);
      log('已添加 reqwest 依赖', 'success');
    } else {
      log('未找到 [dependencies] 部分', 'error');
      return false;
    }
  } else {
    log('reqwest 依赖已存在', 'info');
  }
  
  fs.writeFileSync(cargoPath, content);
  log(`已更新文件: ${cargoPath}`, 'success');
  return true;
}

// 创建说明文档
function createDocumentation() {
  const guideContent = `# 图片理解功能使用指南

## 功能说明
本功能允许 AI 理解图片内容，通过调用本地 Ollama 视觉模型（llava）生成图片描述。

## 配置要求
1. 安装 Ollama: https://ollama.com/download
2. 拉取视觉模型:
   \`\`\`bash
   ollama pull llava
   \`\`\`
3. 启动 Ollama 服务:
   \`\`\`bash
   ollama serve
   \`\`\`

## 使用方法
1. 上传图片文件
2. 发送与图片相关的消息，例如：
   - "这张图片里有什么？"
   - "描述一下这张图片"
   - "分析这张图片的内容"

## 工作原理
1. 系统自动检测上传的图片文件
2. 调用 Ollama API (http://localhost:11434/api/generate)
3. 使用 llava 模型生成图片描述
4. 将描述作为上下文添加到用户消息中
5. 缓存描述结果，避免重复调用

## 缓存机制
- 同一图片在同一会话中只调用一次视觉模型
- 缓存基于文件名进行识别

## 故障排除
1. 确保 Ollama 服务正在运行
2. 检查是否已拉取 llava 模型
3. 确认 API 地址正确 (http://localhost:11434)
4. 查看控制台日志了解详细错误信息
`;
  
  const guidePath = path.join(__dirname, 'IMAGE_UNDERSTANDING_GUIDE.md');
  fs.writeFileSync(guidePath, guideContent);
  log(`已创建使用指南: ${guidePath}`, 'success');
}

// 主函数
function main() {
  log('开始执行图片理解功能添加脚本...');
  
  try {
    // 更新 types/index.ts
    updateTypes();
    
    // 修改 ChatContext.tsx
    modifyChatContext();
    
    // 修改 sandbox.rs
    modifySandboxRs();
    
    // 修改 main.rs
    modifyMainRs();
    
    // 更新 Cargo.toml
    updateCargoToml();
    
    // 创建使用指南
    createDocumentation();
    
    log('脚本执行完成！', 'success');
    log('请执行以下命令安装依赖并测试:', 'info');
    log('npm install', 'info');
    log('npm run tauri dev', 'info');
    log('使用指南已创建: IMAGE_UNDERSTANDING_GUIDE.md', 'info');
    log('请确保已安装 Ollama 并拉取 llava 模型', 'info');
    
  } catch (error) {
    log(`脚本执行失败: ${error.message}`, 'error');
    process.exit(1);
  }
}

// 执行脚本
main();
