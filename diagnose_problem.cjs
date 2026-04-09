const fs = require('fs');
const path = require('path');

console.log('=== 诊断 SafeClaw 图片理解问题 ===');
console.log('');

// 1. 检查 ChatContext.tsx
console.log('1. 检查 ChatContext.tsx 文件...');
const chatContextPath = path.join(__dirname, 'src', 'contexts', 'ChatContext.tsx');
if (fs.existsSync(chatContextPath)) {
  const content = fs.readFileSync(chatContextPath, 'utf8');
  console.log('   ✓ 文件存在');
  console.log('   查找 describe_image 调用...');
  
  const imageBase64Count = (content.match(/imageBase64/g) || []).length;
  const image_base64Count = (content.match(/image_base64/g) || []).length;
  
  console.log(`   imageBase64 出现次数: ${imageBase64Count}`);
  console.log(`   image_base64 出现次数: ${image_base64Count}`);
  
  if (imageBase64Count > 0) {
    console.log('   ❌ 发现 imageBase64，需要修改');
  } else if (image_base64Count > 0) {
    console.log('   ✓ 使用了正确的 image_base64');
  }
} else {
  console.log('   ✗ 文件不存在');
}

console.log('');

// 2. 检查 sandbox.rs
console.log('2. 检查 sandbox.rs 文件...');
const sandboxPath = path.join(__dirname, 'src-tauri', 'src', 'sandbox.rs');
if (fs.existsSync(sandboxPath)) {
  const content = fs.readFileSync(sandboxPath, 'utf8');
  console.log('   ✓ 文件存在');
  console.log('   查找 describe_image 函数定义...');
  
  const imageBase64Count = (content.match(/imageBase64/g) || []).length;
  const image_base64Count = (content.match(/image_base64/g) || []).length;
  const imagePathCount = (content.match(/imagePath/g) || []).length;
  
  console.log(`   imageBase64 出现次数: ${imageBase64Count}`);
  console.log(`   image_base64 出现次数: ${image_base64Count}`);
  console.log(`   imagePath 出现次数: ${imagePathCount}`);
  
  if (imagePathCount > 0) {
    console.log('   ❌ 发现 imagePath，需要修改');
  } else if (image_base64Count > 0) {
    console.log('   ✓ 使用了正确的 image_base64');
  }
} else {
  console.log('   ✗ 文件不存在');
}

console.log('');

// 3. 检查 lib.rs
console.log('3. 检查 lib.rs 文件...');
const libPath = path.join(__dirname, 'src-tauri', 'src', 'lib.rs');
if (fs.existsSync(libPath)) {
  const content = fs.readFileSync(libPath, 'utf8');
  console.log('   ✓ 文件存在');
  console.log('   内容:');
  console.log(content);
} else {
  console.log('   ✗ 文件不存在');
}

console.log('');

// 4. 检查 main.rs
console.log('4. 检查 main.rs 文件...');
const mainPath = path.join(__dirname, 'src-tauri', 'src', 'main.rs');
if (fs.existsSync(mainPath)) {
  const content = fs.readFileSync(mainPath, 'utf8');
  console.log('   ✓ 文件存在');
  console.log('   内容:');
  console.log(content.substring(0, 100));
} else {
  console.log('   ✗ 文件不存在');
}

console.log('');
console.log('=== 诊断完成 ===');
