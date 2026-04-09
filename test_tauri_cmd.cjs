const fs = require('fs');
const path = require('path');

console.log('=== 详细对比分析 ===\n');

// 读取后端代码
const sandboxPath = path.join(__dirname, 'src-tauri', 'src', 'sandbox.rs');
const sandboxContent = fs.readFileSync(sandboxPath, 'utf8');

// 提取 test_image_processing 函数的参数定义
const testImgMatch = sandboxContent.match(/pub async fn test_image_processing\([^)]+\)/);
if (testImgMatch) {
  console.log('后端 test_image_processing 函数签名:');
  console.log(testImgMatch[0]);
  console.log('');

  // 提取参数名
  const params = testImgMatch[0].match(/(\w+):/g) || [];
  console.log('后端期望的参数:');
  params.forEach((p, i) => {
    console.log(`  ${i + 1}. ${p.replace(':', '')}`);
  });
}

// 读取前端代码
const chatPath = path.join(__dirname, 'src', 'contexts', 'ChatContext.tsx');
const chatContent = fs.readFileSync(chatPath, 'utf8');

// 提取 test_image_processing 调用
const testInvokeMatch = chatContent.match(/invoke<string>\('test_image_processing',\s*\{[^}]+\}/);
if (testInvokeMatch) {
  console.log('\n前端 test_image_processing 调用:');
  console.log(testInvokeMatch[0]);
  console.log('');

  // 提取传递的参数
  const invokeContent = testInvokeMatch[0];
  const paramMatches = invokeContent.match(/(\w+):/g) || [];
  console.log('前端传递的参数:');
  paramMatches.forEach((p, i) => {
    console.log(`  ${i + 1}. ${p.replace(':', '')}`);
  });
}

console.log('\n=== 结论 ===');
console.log('如果参数名完全一致但仍然报错，可能是:');
console.log('1. 前端代码没有被重新加载（尝试强制刷新 Ctrl+Shift+R）');
console.log('2. 后端命令没有正确注册');
console.log('3. Tauri 缓存问题');
