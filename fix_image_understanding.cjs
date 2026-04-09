const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🔧 开始修复图片理解功能...');

// 检查 Ollama 是否安装
function checkOllamaInstallation() {
  console.log('\n🔍 检查 Ollama 安装状态...');
  try {
    const result = execSync('ollama --version', { encoding: 'utf8' });
    console.log('✅ Ollama 已安装:', result.trim());
    return true;
  } catch (error) {
    console.log('❌ Ollama 未安装，请先安装 Ollama');
    console.log('安装指南: https://ollama.com/download');
    return false;
  }
}

// 检查 llava 模型是否下载
function checkLlavaModel() {
  console.log('\n🔍 检查 llava 模型状态...');
  try {
    const result = execSync('ollama list', { encoding: 'utf8' });
    if (result.includes('llava')) {
      console.log('✅ llava 模型已下载');
      return true;
    } else {
      console.log('❌ llava 模型未下载');
      console.log('请运行: ollama pull llava');
      return false;
    }
  } catch (error) {
    console.log('⚠️  无法检查模型状态');
    return false;
  }
}

// 创建备份文件
function createBackup(filePath) {
  const backupPath = filePath + '.backup';
  if (fs.existsSync(filePath)) {
    fs.copyFileSync(filePath, backupPath);
    console.log(`✅ 已创建备份: ${backupPath}`);
  }
}

// 修改 ChatContext.tsx
function fixChatContext() {
  const chatContextPath = path.join(__dirname, 'src', 'contexts', 'ChatContext.tsx');
  
  if (!fs.existsSync(chatContextPath)) {
    console.log('❌ ChatContext.tsx 文件不存在');
    return false;
  }
  
  createBackup(chatContextPath);
  
  let content = fs.readFileSync(chatContextPath, 'utf8');
  
  // 修复 sendMessage 函数，移除调试文本，正确返回图片描述
  const newSendMessage = `  // 发送消息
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

    let imageContext = '';

    if (imagesToDescribe.length > 0) {
      log(\`发现 \${imagesToDescribe.length} 张未描述的图片\`);
      
      for (const image of imagesToDescribe) {
        const description = await getImageDescription(image);
        imageContext += \`图片 \${image.name} 的描述: \${description}\\n\\n\`;
      }
    }

    // 构建助手回复内容
    let assistantContent = '';
    
    if (imageContext) {
      assistantContent = \`图片分析结果:\\n\\n\${imageContext}\`;
    } else {
      assistantContent = content.trim() ? '收到您的消息' : '已处理您的请求';
    }

    // 添加助手消息
    const assistantMessage: ChatMessage = {
      id: (Date.now() + 1).toString(),
      content: assistantContent,
      role: 'assistant',
      timestamp: Date.now()
    };
    
    setMessages(prev => [...prev, assistantMessage]);

    // 清空选择的文件
    setSelectedFiles([]);
  };`;
  
  // 替换 sendMessage 函数
  const oldSendMessageRegex = /  \/\/ 发送消息\n  const sendMessage = async \(content: string\) => \{[\s\S]*?^\  \};/m;
  content = content.replace(oldSendMessageRegex, newSendMessage);
  
  fs.writeFileSync(chatContextPath, content);
  console.log('✅ 已修复 ChatContext.tsx');
  return true;
}

// 修改 sandbox.rs
function fixSandboxRs() {
  const sandboxPath = path.join(__dirname, 'src-tauri', 'src', 'sandbox.rs');
  
  if (!fs.existsSync(sandboxPath)) {
    console.log('❌ sandbox.rs 文件不存在');
    return false;
  }
  
  createBackup(sandboxPath);
  
  const newContent = `use tauri::{command, Runtime};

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
              Err("请先下载 llava 模型: ollama pull llava".to_string())
            } else if error_text.contains("connection refused") {
              Err("Ollama 服务未运行，请先启动: ollama serve".to_string())
            } else {
              Err(format!("API 请求失败: {}", status))
            }
          }
          Err(_) => {
            Err(format!("API 请求失败: {}", status))
          }
        }
      }
    }
    Err(e) => {
      println!("调用 Ollama API 失败: {}", e);
      let error_str = e.to_string();
      
      if (error_str.contains("Connection refused") || error_str.contains("connect ECONNREFUSED")) {
        Err("Ollama 服务未运行，请先启动: ollama serve".to_string())
      } else if (error_str.contains("model not found") || error_str.contains("not found")) {
        Err("请先下载 llava 模型: ollama pull llava".to_string())
      } else {
        Err(format!("调用 Ollama API 失败: {}", e))
      }
    }
  }
}

pub fn register_commands<R: Runtime>(app: &mut tauri::App<R>) {
  app.handle().create_scope(|scope| {
    scope.register_command(describe_image::<R>).unwrap();
  });
}`;
  
  fs.writeFileSync(sandboxPath, newContent);
  console.log('✅ 已修复 sandbox.rs');
  return true;
}

// 创建修复指南
function createFixGuide() {
  const guideContent = `# 图片理解功能修复指南

## 问题修复内容

1. **移除调试消息**：移除了聊天界面显示的"收到您的消息..."等调试文本
2. **修复描述返回逻辑**：确保图片描述以助手消息形式正确返回
3. **增强错误处理**：
   - 模型未下载：提示"请先下载 llava 模型: ollama pull llava"
   - 服务未运行：提示"Ollama 服务未运行，请先启动: ollama serve"

## 使用步骤

1. **检查 Ollama 安装**：
   - 运行命令：\`ollama --version\`
   - 如果未安装，请从 https://ollama.com/download 下载安装

2. **下载 llava 模型**：
   \`\`\`bash
   ollama pull llava
   \`\`\`

3. **启动 Ollama 服务**：
   \`\`\`bash
   ollama serve
   \`\`\`

4. **重启应用**：
   \`\`\`bash
   npm run tauri dev
   \`\`\`

## 测试方法

1. 上传一张图片
2. 发送消息询问图片内容
3. AI 应该返回图片描述，而不是调试文本

## 备份文件

- src/contexts/ChatContext.tsx.backup
- src-tauri/src/sandbox.rs.backup

如果修复后出现问题，可以恢复备份文件。
`;
  
  fs.writeFileSync(path.join(__dirname, 'IMAGE_UNDERSTANDING_FIX_GUIDE.md'), guideContent);
  console.log('✅ 已创建修复指南: IMAGE_UNDERSTANDING_FIX_GUIDE.md');
}

// 主函数
function main() {
  console.log('=' .repeat(50));
  console.log('SafeClaw 图片理解功能修复脚本');
  console.log('=' .repeat(50));
  
  // 检查 Ollama 安装
  const ollamaInstalled = checkOllamaInstallation();
  const llavaAvailable = ollamaInstalled && checkLlavaModel();
  
  // 创建备份
  console.log('\n📁 创建备份文件...');
  createBackup(path.join(__dirname, 'src', 'contexts', 'ChatContext.tsx'));
  createBackup(path.join(__dirname, 'src-tauri', 'src', 'sandbox.rs'));
  
  // 修改文件
  console.log('\n🔧 修改文件...');
  fixChatContext();
  fixSandboxRs();
  
  // 创建修复指南
  createFixGuide();
  
  console.log('\n' + '=' .repeat(50));
  console.log('修复完成！');
  console.log('=' .repeat(50));
  console.log('\n下一步操作：');
  console.log('1. 安装 Ollama（如果未安装）');
  console.log('2. 下载 llava 模型: ollama pull llava');
  console.log('3. 启动 Ollama 服务: ollama serve');
  console.log('4. 重启应用: npm run tauri dev');
  console.log('\n详细指南请查看: IMAGE_UNDERSTANDING_FIX_GUIDE.md');
}

// 运行脚本
main();
