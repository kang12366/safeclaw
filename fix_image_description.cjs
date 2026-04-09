const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🔧 开始修复图片描述功能...');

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

// 检查视觉模型是否下载
function checkVisionModel() {
  console.log('\n🔍 检查视觉模型状态...');
  try {
    const result = execSync('ollama list', { encoding: 'utf8' });
    if (result.includes('llava') || result.includes('bakllava')) {
      console.log('✅ 视觉模型已下载');
      return true;
    } else {
      console.log('❌ 视觉模型未下载');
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

// 修改 sandbox.rs，增加超时设置和详细错误处理
function fixSandboxRs() {
  const sandboxPath = path.join(__dirname, 'src-tauri', 'src', 'sandbox.rs');
  
  if (!fs.existsSync(sandboxPath)) {
    console.log('❌ sandbox.rs 文件不存在');
    return false;
  }
  
  createBackup(sandboxPath);
  
  const newContent = `use tauri::{command, Runtime};
use std::time::Duration;

#[command]
pub async fn describe_image<R: Runtime>(
  image_data: String,
  file_name: String,
) -> Result<String, String> {
  println!("开始描述图片: {}", file_name);
  
  // 验证图片数据
  if image_data.trim().is_empty() {
    println!("图片数据为空");
    return Err("图片数据为空".to_string());
  }
  
  // 构建请求体
  let request_body = serde_json::json!({
    "model": "llava",
    "prompt": "描述这张图片的内容",
    "stream": false,
    "images": [image_data]
  });
  
  println!("请求体大小: {} 字节", serde_json::to_string(&request_body).unwrap().len());
  
  // 调用 Ollama API
  match reqwest::Client::new()
    .timeout(Duration::from_secs(30)) // 设置 30 秒超时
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
              Err("请先下载 llava 模型: ollama pull llava".to_string())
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
        Err("请先下载 llava 模型: ollama pull llava".to_string())
      } else if error_str.contains("timeout") {
        Err("请求超时，请检查 Ollama 服务是否正常运行".to_string())
      } else if error_str.contains("invalid image") || error_str.contains("image format") {
        Err("图片格式错误，请检查图片文件".to_string())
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

// 修改 ChatContext.tsx，增加详细日志
function fixChatContext() {
  const chatContextPath = path.join(__dirname, 'src', 'contexts', 'ChatContext.tsx');
  
  if (!fs.existsSync(chatContextPath)) {
    console.log('❌ ChatContext.tsx 文件不存在');
    return false;
  }
  
  createBackup(chatContextPath);
  
  let content = fs.readFileSync(chatContextPath, 'utf8');
  
  // 修复 getImageDescription 函数，增加详细日志
  const newGetImageDescription = `  // 获取图片描述
  const getImageDescription = async (file: FileInfo): Promise<string> => {
    // 检查缓存中是否已有描述
    const cached = imageDescriptions.find(desc => desc.fileId === file.name);
    if (cached) {
      log(\`使用缓存的图片描述: \${file.name}\`);
      return cached.description;
    }

    try {
      log(\`调用视觉模型描述图片: \${file.name}\`);
      
      // 验证文件内容
      if (!file.content) {
        log(\`文件内容为空: \${file.name}\`);
        return '文件内容为空';
      }
      
      // 从 base64 内容中提取纯 base64 数据（移除 data:image/xxx;base64, 前缀）
      const base64Data = file.content.replace(/^data:image\\/[^;]+;base64,/, '') || '';
      
      log(\`处理后的 base64 数据长度: \${base64Data.length} 字符\`);
      
      if (base64Data.length === 0) {
        log(\`处理后的数据为空: \${file.name}\`);
        return '图片数据无效';
      }
      
      log(\`调用后端 describe_image 命令\`);
      const description = await invoke<string>('describe_image', {
        imageData: base64Data,
        fileName: file.name
      });
      
      log(\`获取到图片描述: \${description.substring(0, 100)}...\`);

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
      log(\`错误详情: \${JSON.stringify(error)}\`);
      return error instanceof Error ? error.message : '无法获取图片描述';
    }
  };`;
  
  // 替换 getImageDescription 函数
  const oldGetImageDescriptionRegex = /  \/\/ 获取图片描述\n  const getImageDescription = async \(file: FileInfo\): Promise<string> => \{[\s\S]*?^\  \};/m;
  content = content.replace(oldGetImageDescriptionRegex, newGetImageDescription);
  
  fs.writeFileSync(chatContextPath, content);
  console.log('✅ 已修复 ChatContext.tsx');
  return true;
}

// 创建修复指南
function createFixGuide() {
  const guideContent = `# 图片描述功能修复指南

## 问题修复内容

1. **增强错误处理**：
   - 在后端添加 30 秒超时设置
   - 增加详细的错误日志和友好提示
   - 处理图片格式错误、模型未找到、服务未运行等情况

2. **增加调试日志**：
   - 在前端添加详细的日志输出
   - 记录请求体大小、响应状态等信息

3. **改进请求格式**：
   - 使用正确的请求体格式
   - 确保 base64 数据正确处理

## 使用步骤

1. **检查 Ollama 安装**：
   \`\`\`bash
   ollama --version
   \`\`\`

2. **下载视觉模型**：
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

1. 打开浏览器开发者工具（F12）
2. 上传一张图片并发送消息
3. 在控制台查看详细日志
4. AI 应该返回图片描述

## 常见问题排查

- **模型未下载**：运行 \`ollama pull llava\`
- **服务未运行**：运行 \`ollama serve\`
- **图片格式错误**：检查图片文件是否有效
- **请求超时**：检查 Ollama 服务是否正常运行

## 备份文件

- src-tauri/src/sandbox.rs.backup
- src/contexts/ChatContext.tsx.backup

如果修复后出现问题，可以恢复备份文件。
`;
  
  fs.writeFileSync(path.join(__dirname, 'IMAGE_DESCRIPTION_FIX_GUIDE.md'), guideContent);
  console.log('✅ 已创建修复指南: IMAGE_DESCRIPTION_FIX_GUIDE.md');
}

// 主函数
function main() {
  console.log('=' .repeat(50));
  console.log('SafeClaw 图片描述功能修复脚本');
  console.log('=' .repeat(50));
  
  // 检查 Ollama 安装和模型
  const ollamaInstalled = checkOllamaInstallation();
  const modelAvailable = ollamaInstalled && checkVisionModel();
  
  // 创建备份
  console.log('\n📁 创建备份文件...');
  createBackup(path.join(__dirname, 'src-tauri', 'src', 'sandbox.rs'));
  createBackup(path.join(__dirname, 'src', 'contexts', 'ChatContext.tsx'));
  
  // 修改文件
  console.log('\n🔧 修改文件...');
  fixSandboxRs();
  fixChatContext();
  
  // 创建修复指南
  createFixGuide();
  
  console.log('\n' + '=' .repeat(50));
  console.log('修复完成！');
  console.log('=' .repeat(50));
  console.log('\n下一步操作：');
  console.log('1. 确保 Ollama 已安装并运行');
  console.log('2. 下载 llava 模型: ollama pull llava');
  console.log('3. 启动 Ollama 服务: ollama serve');
  console.log('4. 重启应用: npm run tauri dev');
  console.log('5. 打开控制台查看详细日志');
  console.log('\n详细指南请查看: IMAGE_DESCRIPTION_FIX_GUIDE.md');
}

// 运行脚本
main();
