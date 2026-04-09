const fs = require('fs');
const path = require('path');

console.log('=== 修复两个入口点的命令注册 ===\n');

const backupFiles = [];

function backupFile(filePath) {
  const backupPath = `${filePath}.backup.${Date.now()}`;
  fs.copyFileSync(filePath, backupPath);
  backupFiles.push(backupPath);
  console.log(`✓ 已备份: ${path.basename(filePath)}`);
}

// 所有需要注册的命名
const allCommands = [
  'sandbox::test_image_processing',
  'sandbox::describe_image',
  'sandbox::ocr_image',
  'sandbox::execute_python',
  'sandbox::proxy_fetch',
  'sandbox::open_temp_dir',
  'sandbox::get_temp_dir',
  'greet',
  'echo',
  'get_config',
  'set_config',
  'get_all_configs'
];

// 1. 修改 lib.rs
console.log('1. 修改 lib.rs - 统一命令注册');
const libPath = path.join(__dirname, 'src-tauri', 'src', 'lib.rs');
backupFile(libPath);

let libContent = fs.readFileSync(libPath, 'utf8');

// 生成新的 invoke_handler
const newHandler = `.invoke_handler(tauri::generate_handler![\n      ${allCommands.join(',\n      ')}\n    ])`;

libContent = libContent.replace(
  /\.invoke_handler\(tauri::generate_handler!\[[\s\S]*?\]\)/g,
  newHandler
);

fs.writeFileSync(libPath, libContent, 'utf8');
console.log('✓ 已修改: lib.rs');
console.log('');

// 2. 修改 main.rs
console.log('2. 修改 main.rs - 统一命令注册');
const mainPath = path.join(__dirname, 'src-tauri', 'src', 'main.rs');
backupFile(mainPath);

let mainContent = fs.readFileSync(mainPath, 'utf8');

// 确保所有 sandbox 命令都有 sandbox:: 前缀
const commandsWithPrefix = allCommands.map(cmd => {
  if (['greet', 'echo', 'get_config', 'set_config', 'get_all_configs'].includes(cmd)) {
    return cmd; // 这些是 main.rs 中定义的命令，不需要前缀
  }
  return cmd;
});

// 生成新的 invoke_handler
const newMainHandler = `.invoke_handler(tauri::generate_handler![\n            ${commandsWithPrefix.join(',\n            ')}\n        ])`;

mainContent = mainContent.replace(
  /\.invoke_handler\(tauri::generate_handler!\[[\s\S]*?\]\)/g,
  newMainHandler
);

fs.writeFileSync(mainPath, mainContent, 'utf8');
console.log('✓ 已修改: main.rs');
console.log('');

console.log('=== 修复完成 ===');
console.log('');
console.log('所有命令现在都在两个入口点注册:');
allCommands.forEach((cmd, i) => {
  console.log(`  ${i + 1}. ${cmd}`);
});
console.log('');
console.log('这样可以确保无论 Tauri 运行哪个入口点，命令都能正确调用。');
console.log('');
console.log('备份的文件:');
backupFiles.forEach((file) => {
  console.log(`  - ${file}`);
});
console.log('');
console.log('请重启应用进行测试。');
