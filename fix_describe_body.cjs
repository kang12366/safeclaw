const fs = require('fs');
const path = require('path');

console.log('=== 修复 describe_image 所有 image_base64 引用 ===\n');

const sandboxPath = path.join(__dirname, 'src-tauri', 'src', 'sandbox.rs');
let content = fs.readFileSync(sandboxPath, 'utf8');

// 将 describe_image 函数内的所有 image_base64 替换为 imagePath
// 只需要替换 describe_image 函数内的，不需要替换其他函数

const lines = content.split('\n');
let inDescribeImage = false;
let braceCount = 0;

for (let i = 0; i < lines.length; i++) {
  // 检测 describe_image 函数开始
  if (lines[i].includes('pub async fn describe_image(')) {
    inDescribeImage = true;
    braceCount = 0;
  }

  if (inDescribeImage) {
    // 替换 image_base64 为 imagePath
    lines[i] = lines[i].replace(/image_base64/g, 'imagePath');

    // 计算括号平衡来检测函数结束
    braceCount += (lines[i].match(/\{/g) || []).length;
    braceCount -= (lines[i].match(/\}/g) || []).length;

    if (braceCount === 0 && lines[i].includes('}')) {
      inDescribeImage = false;
    }
  }
}

content = lines.join('\n');
fs.writeFileSync(sandboxPath, content, 'utf8');
console.log('✓ 已修复: sandbox.rs');
console.log('\ndescribe_image 函数内的所有 image_base64 已改为 imagePath');
