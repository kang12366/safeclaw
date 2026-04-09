const fs = require('fs');
const path = require('path');

console.log('=== 修复 describe_image 参数名 ===\n');

const sandboxPath = path.join(__dirname, 'src-tauri', 'src', 'sandbox.rs');
let content = fs.readFileSync(sandboxPath, 'utf8');

// 直接将 describe_image 的第一个参数从 image_base64 改为 imagePath
content = content.replace(
  /pub async fn describe_image\(\s*image_base64: String,/g,
  'pub async fn describe_image(\n  imagePath: String,'
);

fs.writeFileSync(sandboxPath, content, 'utf8');
console.log('✓ 已修复: sandbox.rs');
console.log('\ndescribe_image 现在使用 imagePath 参数');
