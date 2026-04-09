const fs = require('fs');
const path = require('path');

console.log('=== 修复 config 属性名 ===\n');

const backupFiles = [];

function backupFile(filePath) {
  const backupPath = `${filePath}.backup.${Date.now()}`;
  fs.copyFileSync(filePath, backupPath);
  backupFiles.push(backupPath);
  console.log(`✓ 已备份: ${path.basename(filePath)}`);
}

// 修复 ChatContext.tsx
console.log('1. 修复 ChatContext.tsx');
const chatPath = path.join(__dirname, 'src', 'contexts', 'ChatContext.tsx');
backupFile(chatPath);

let chatContent = fs.readFileSync(chatPath, 'utf8');

// 将 base_url 改回 baseUrl（针对 config 的属性访问）
chatContent = chatContent.replace(/config\.base_url/g, 'config.baseUrl');

fs.writeFileSync(chatPath, chatContent, 'utf8');
console.log('✓ 已修复: ChatContext.tsx');
console.log('');

console.log('=== 修复完成 ===');
console.log('');
console.log('已修复的内容:');
console.log('  - config.base_url -> config.baseUrl');
console.log('');
console.log('备份的文件:');
backupFiles.forEach((file) => {
  console.log(`  - ${file}`);
});
console.log('');
console.log('请重新编译前端: npm run build');
