const fs = require('fs');
const path = require('path');

console.log('=== 开始修复参数命名 - 统一使用 snake_case ===');
console.log('');

const backupFiles = [];

function backupFile(filePath) {
  const backupPath = `${filePath}.backup.${Date.now()}`;
  fs.copyFileSync(filePath, backupPath);
  backupFiles.push(backupPath);
  console.log(`✓ 已备份: ${filePath}`);
  return backupPath;
}

// 修改 sandbox.rs - 完全使用 snake_case
console.log('1. 修改 src-tauri/src/sandbox.rs...');
const sandboxPath = path.join(__dirname, 'src-tauri', 'src', 'sandbox.rs');
backupFile(sandboxPath);

let sandboxContent = fs.readFileSync(sandboxPath, 'utf8');

// 修改所有 camelCase 为 snake_case
sandboxContent = sandboxContent.replace(/imagePath/g, 'image_path');
sandboxContent = sandboxContent.replace(/fileName/g, 'file_name');
sandboxContent = sandboxContent.replace(/baseUrl/g, 'base_url');

fs.writeFileSync(sandboxPath, sandboxContent, 'utf8');
console.log('✓ 已修改: src-tauri/src/sandbox.rs');
console.log('');

// 修改 ChatContext.tsx - 完全使用 snake_case
console.log('2. 修改 src/contexts/ChatContext.tsx...');
const chatContextPath = path.join(__dirname, 'src', 'contexts', 'ChatContext.tsx');
backupFile(chatContextPath);

let chatContextContent = fs.readFileSync(chatContextPath, 'utf8');

// 修改参数名
chatContextContent = chatContextContent.replace(/imagePath/g, 'image_path');
chatContextContent = chatContextContent.replace(/fileName/g, 'file_name');
chatContextContent = chatContextContent.replace(/baseUrl/g, 'base_url');

fs.writeFileSync(chatContextPath, chatContextContent, 'utf8');
console.log('✓ 已修改: src/contexts/ChatContext.tsx');
console.log('');

console.log('=== 修复完成 ===');
console.log('');
console.log('所有参数名现在都统一使用 snake_case:');
console.log('  - image_path');
console.log('  - file_name');
console.log('  - base_url');
console.log('');
console.log('备份的文件:');
backupFiles.forEach((file) => {
  console.log(`  - ${file}`);
});
console.log('');
console.log('请重启应用进行测试。');
