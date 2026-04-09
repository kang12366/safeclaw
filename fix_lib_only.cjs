const fs = require('fs');
const path = require('path');

console.log('=== 修复 lib.rs 命令注册 ===\n');

const backupFiles = [];

function backupFile(filePath) {
  const backupPath = `${filePath}.backup.${Date.now()}`;
  fs.copyFileSync(filePath, backupPath);
  backupFiles.push(backupPath);
  console.log(`✓ 已备份: ${path.basename(filePath)}`);
}

// 只在 sandbox 模块中的命名
const sandboxCommands = [
  'sandbox::test_image_processing',
  'sandbox::describe_image',
  'sandbox::ocr_image',
  'sandbox::execute_python',
  'sandbox::proxy_fetch',
  'sandbox::open_temp_dir',
  'sandbox::get_temp_dir'
];

// 1. 修改 lib.rs - 只注册 sandbox 模块的命令
console.log('1. 修改 lib.rs - 只注册 sandbox 模块的命令');
const libPath = path.join(__dirname, 'src-tauri', 'src', 'lib.rs');
backupFile(libPath);

let libContent = fs.readFileSync(libPath, 'utf8');

// 生成新的 invoke_handler - 只有 sandbox 模块的命令
const newHandler = `.invoke_handler(tauri::generate_handler![\n      ${sandboxCommands.join(',\n      ')}\n    ])`;

libContent = libContent.replace(
  /\.invoke_handler\(tauri::generate_handler!\[[\s\S]*?\]\)/g,
  newHandler
);

fs.writeFileSync(libPath, libContent, 'utf8');
console.log('✓ 已修改: lib.rs');
console.log('');

console.log('=== 修复完成 ===');
console.log('');
console.log('lib.rs 现在只注册 sandbox 模块的命令:');
sandboxCommands.forEach((cmd, i) => {
  console.log(`  ${i + 1}. ${cmd}`);
});
console.log('');
console.log('注意: main.rs 仍然注册所有命令（包括 greet, echo 等），');
console.log('这些命令在 main.rs 中定义，不在 sandbox 模块中。');
console.log('');
console.log('备份的文件:');
backupFiles.forEach((file) => {
  console.log(`  - ${file}`);
});
console.log('');
console.log('请重启应用进行测试。');
