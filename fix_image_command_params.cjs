const fs = require('fs');
const path = require('path');

console.log('=== 开始修复图片命令参数名 ===');
console.log('');

const backupFiles = [];

// 备份文件函数
function backupFile(filePath) {
  const backupPath = `${filePath}.backup.${Date.now()}`;
  fs.copyFileSync(filePath, backupPath);
  backupFiles.push(backupPath);
  console.log(`✓ 已备份: ${filePath} -> ${backupPath}`);
  return backupPath;
}

// 修改 sandbox.rs
console.log('1. 修改 src-tauri/src/sandbox.rs...');
const sandboxPath = path.join(__dirname, 'src-tauri', 'src', 'sandbox.rs');
backupFile(sandboxPath);

let sandboxContent = fs.readFileSync(sandboxPath, 'utf8');

// 修改 test_image_processing 函数
sandboxContent = sandboxContent.replace(
  /pub async fn test_image_processing\(\s*image_path: String,\s*file_name: String,\s*\) -> Result<String, String> \{/g,
  'pub async fn test_image_processing(\n  imagePath: String,\n  fileName: String,\n) -> Result<String, String> {'
);

sandboxContent = sandboxContent.replace(
  /println!\("图片路径: \{\}", image_path\);/g,
  'println!("图片路径: {}", imagePath);'
);

sandboxContent = sandboxContent.replace(
  /println!\("文件名: \{\}", file_name\);/g,
  'println!("文件名: {}", fileName);'
);

sandboxContent = sandboxContent.replace(
  /if !std::path::Path::new\(&image_path\)\.exists\(\) \{/g,
  'if !std::path::Path::new(&imagePath).exists() {'
);

sandboxContent = sandboxContent.replace(
  /return Err\(format!\("文件不存在: \{\}", image_path\)\);/g,
  'return Err(format!("文件不存在: {}", imagePath));'
);

sandboxContent = sandboxContent.replace(
  /let metadata = fs::metadata\(&image_path\)/g,
  'let metadata = fs::metadata(&imagePath)'
);

sandboxContent = sandboxContent.replace(
  /Ok\(format!\("测试成功: 文件 \{\} 存在，大小 \{\} 字节", file_name, metadata.len\(\)\)\)/g,
  'Ok(format!("测试成功: 文件 {} 存在，大小 {} 字节", fileName, metadata.len()))'
);

// 修改 describe_image 函数
sandboxContent = sandboxContent.replace(
  /pub async fn describe_image\(\s*image_path: String,\s*file_name: String,\s*base_url: Option<String>,\s*model: Option<String>,\s*\) -> Result<String, String> \{/g,
  'pub async fn describe_image(\n  imagePath: String,\n  fileName: String,\n  baseUrl: Option<String>,\n  model: Option<String>,\n) -> Result<String, String> {'
);

sandboxContent = sandboxContent.replace(
  /println!\("开始描述图片: \{\}", file_name\);/g,
  'println!("开始描述图片: {}", fileName);'
);

sandboxContent = sandboxContent.replace(
  /println!\("图片路径: \{\}", image_path\);/g,
  'println!("图片路径: {}", imagePath);'
);

sandboxContent = sandboxContent.replace(
  /let file_path = image_path.clone\(\);/g,
  'let file_path = imagePath.clone();'
);

sandboxContent = sandboxContent.replace(
  /let ollama_url = base_url.unwrap_or_else/g,
  'let ollama_url = baseUrl.unwrap_or_else'
);

sandboxContent = sandboxContent.replace(
  /println!\("图片描述生成成功: \{\}", file_name\);/g,
  'println!("图片描述生成成功: {}", fileName);'
);

sandboxContent = sandboxContent.replace(
  /println!\("开始 OCR 识别图片: \{\}", file_name\);/g,
  'println!("开始 OCR 识别图片: {}", fileName);'
);

fs.writeFileSync(sandboxPath, sandboxContent, 'utf8');
console.log('✓ 已修改: src-tauri/src/sandbox.rs');
console.log('');

// 修改 ChatContext.tsx
console.log('2. 修改 src/contexts/ChatContext.tsx...');
const chatContextPath = path.join(__dirname, 'src', 'contexts', 'ChatContext.tsx');
backupFile(chatContextPath);

let chatContextContent = fs.readFileSync(chatContextPath, 'utf8');

// 修改 test_image_processing 调用
chatContextContent = chatContextContent.replace(
  /const testResult = await invoke<string>\('test_image_processing', \{\s*image_path: file\.content,\s*file_name: file\.name,\s*\}\);/g,
  "const testResult = await invoke<string>('test_image_processing', {\n        imagePath: file.content,\n        fileName: file.name,\n      });"
);

// 修改 describe_image 调用
chatContextContent = chatContextContent.replace(
  /const invokeParams = \{\s*image_path: file\.content,\s*file_name: file\.name,\s*base_url: config\.baseUrl,\s*model: 'llava:latest',\s*\};/g,
  "const invokeParams = {\n        imagePath: file.content,\n        fileName: file.name,\n        baseUrl: config.baseUrl,\n        model: 'llava:latest',\n      };"
);

fs.writeFileSync(chatContextPath, chatContextContent, 'utf8');
console.log('✓ 已修改: src/contexts/ChatContext.tsx');
console.log('');

// 检查 codeGen.ts 是否存在并修改
console.log('3. 检查 src/services/codeGen.ts...');
const codeGenPath = path.join(__dirname, 'src', 'services', 'codeGen.ts');
if (fs.existsSync(codeGenPath)) {
  backupFile(codeGenPath);
  let codeGenContent = fs.readFileSync(codeGenPath, 'utf8');
  
  // 查找是否有图片相关的调用
  const hasImageCall = codeGenContent.includes('describe_image') || 
                      codeGenContent.includes('test_image_processing');
  
  if (hasImageCall) {
    console.log('  发现图片相关调用，开始修改...');
    
    // 修改参数名
    codeGenContent = codeGenContent.replace(/image_path/g, 'imagePath');
    codeGenContent = codeGenContent.replace(/file_name/g, 'fileName');
    codeGenContent = codeGenContent.replace(/base_url/g, 'baseUrl');
    
    fs.writeFileSync(codeGenPath, codeGenContent, 'utf8');
    console.log('✓ 已修改: src/services/codeGen.ts');
  } else {
    console.log('  没有发现图片相关调用，跳过修改');
  }
} else {
  console.log('  文件不存在，跳过');
}
console.log('');

console.log('=== 修复完成 ===');
console.log('');
console.log('备份的文件:');
backupFiles.forEach((file) => {
  console.log(`  - ${file}`);
});
console.log('');
console.log('请重启应用进行测试:');
console.log('  1. 停止当前应用 (Ctrl+C)');
console.log('  2. 运行: npm run tauri dev');
console.log('');
console.log('如果需要回滚，可以使用备份文件。');
