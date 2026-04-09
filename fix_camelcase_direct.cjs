const fs = require('fs');
const path = require('path');

console.log('=== 回滚并改用 camelCase ===\n');

const backupFiles = [];

function backupFile(filePath) {
  const backupPath = `${filePath}.backup.${Date.now()}`;
  fs.copyFileSync(filePath, backupPath);
  backupFiles.push(backupPath);
  console.log(`✓ 已备份: ${path.basename(filePath)}`);
}

// 1. 修改 sandbox.rs - 使用 camelCase
console.log('1. 修改 src-tauri/src/sandbox.rs...');
const sandboxPath = path.join(__dirname, 'src-tauri', 'src', 'sandbox.rs');
backupFile(sandboxPath);

let sandboxContent = fs.readFileSync(sandboxPath, 'utf8');

// 移除所有 #[serde(...)] 属性
sandboxContent = sandboxContent.replace(/^#\[serde\([^\]]+\)\]\n/gm, '');

// 将 snake_case 参数改为 camelCase
sandboxContent = sandboxContent.replace(/image_path:/g, 'imagePath:');
sandboxContent = sandboxContent.replace(/file_name:/g, 'fileName:');
sandboxContent = sandboxContent.replace(/base_url:/g, 'baseUrl:');

fs.writeFileSync(sandboxPath, sandboxContent, 'utf8');
console.log('✓ 已修改: src-tauri/src/sandbox.rs');
console.log('');

// 2. 修改 ChatContext.tsx - 使用 camelCase
console.log('2. 修改 src/contexts/ChatContext.tsx...');
const chatPath = path.join(__dirname, 'src', 'contexts', 'ChatContext.tsx');
backupFile(chatPath);

let chatContent = fs.readFileSync(chatPath, 'utf8');

// 将 snake_case 参数改为 camelCase
chatContent = chatContent.replace(/image_path:/g, 'imagePath:');
chatContent = chatContent.replace(/file_name:/g, 'fileName:');
chatContent = chatContent.replace(/base_url:/g, 'baseUrl:');

fs.writeFileSync(chatPath, chatContent, 'utf8');
console.log('✓ 已修改: src/contexts/ChatContext.tsx');
console.log('');

console.log('=== 修复完成 ===');
console.log('');
console.log('所有参数现在都使用 camelCase:');
console.log('  - imagePath');
console.log('  - fileName');
console.log('  - baseUrl');
console.log('');
console.log('备份的文件:');
backupFiles.forEach((file) => {
  console.log(`  - ${file}`);
});
console.log('');
console.log('请重新编译前端和后端进行测试。');
