const fs = require('fs');
const path = require('path');

console.log('=== 最终诊断 ===\n');

// 读取后端代码
const sandboxPath = path.join(__dirname, 'src-tauri', 'src', 'sandbox.rs');
const sandboxContent = fs.readFileSync(sandboxPath, 'utf8');

// 提取所有命令定义
console.log('1. 后端命令及其参数:');

const testImgMatch = sandboxContent.match(/pub async fn test_image_processing\([^)]+\)/);
if (testImgMatch) {
  console.log('\ntest_image_processing:');
  console.log(testImgMatch[0]);
}

const descImgMatch = sandboxContent.match(/pub async fn describe_image\([^)]+\)/);
if (descImgMatch) {
  console.log('\ndescribe_image:');
  console.log(descImgMatch[0]);
}

// 读取前端代码
const chatPath = path.join(__dirname, 'src', 'contexts', 'ChatContext.tsx');
const chatContent = fs.readFileSync(chatPath, 'utf8');

console.log('\n\n2. 前端调用:');

// 提取 test_image_processing 调用
const testInvoke = chatContent.match(/invoke<string>\('test_image_processing',\s*\{[^}]+\}/);
if (testInvoke) {
  console.log('\ntest_image_processing 调用:');
  console.log(testInvoke[0]);
}

// 提取 describe_image 调用参数
const descInvoke = chatContent.match(/const invokeParams = \{[^}]+\}/);
if (descInvoke) {
  console.log('\ndescribe_image 参数:');
  console.log(descInvoke[0]);
}

console.log('\n\n3. 问题分析:');
console.log('后端期望参数: image_path, file_name (snake_case)');
console.log('前端传递参数: image_path, file_name (snake_case)');
console.log('');
console.log('错误消息说: missing required key imagePath (camelCase)');
console.log('');
console.log('这表明 Tauri 在接收参数时可能进行了自动转换。');
console.log('可能的解决方案:');
console.log('1. 尝试在前端使用 camelCase (imagePath, fileName)');
console.log('2. 或在后端使用 #[serde(rename = "image_path")] 来明确指定参数名');
console.log('');
console.log('=== 诊断完成 ===');
