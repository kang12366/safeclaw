const fs = require('fs');
const path = require('path');

console.log('=== 最小化修复 - lib.rs ===\n');

const backupFiles = [];

function backupFile(filePath) {
  const backupPath = `${filePath}.backup.${Date.now()}`;
  fs.copyFileSync(filePath, backupPath);
  backupFiles.push(backupPath);
  console.log(`✓ 已备份: ${path.basename(filePath)}`);
}

// lib.rs - 只注册 3 个核心命令
console.log('修改 lib.rs - 只注册核心命令');
const libPath = path.join(__dirname, 'src-tauri', 'src', 'lib.rs');
backupFile(libPath);

let libContent = fs.readFileSync(libPath, 'utf8');

// 简化为只注册最核心的3个命令
const minimalCommands = [
  'sandbox::test_image_processing',
  'sandbox::describe_image',
  'sandbox::execute_python'
];

const newHandler = `.invoke_handler(tauri::generate_handler![\n      ${minimalCommands.join(',\n      ')}\n    ])`;

libContent = libContent.replace(
  /\.invoke_handler\(tauri::generate_handler!\[[\s\S]*?\]\)/g,
  newHandler
);

fs.writeFileSync(libPath, libContent, 'utf8');
console.log('✓ 已修改: lib.rs');
console.log('');

console.log('=== 修复完成 ===');
console.log('');
console.log('lib.rs 现在只注册3个核心命令:');
minimalCommands.forEach((cmd, i) => {
  console.log(`  ${i + 1}. ${cmd}`);
});
console.log('');
console.log('其他命令（ocr_image, proxy_fetch, open_temp_dir, get_temp_dir）已移除。');
console.log('');
console.log('备份的文件:');
backupFiles.forEach((file) => {
  console.log(`  - ${file}`);
});
console.log('');
console.log('请重启应用进行测试。');
