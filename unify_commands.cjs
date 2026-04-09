const fs = require('fs');
const path = require('path');

console.log('=== 统一命令注册 ===\n');

const backupFiles = [];

function backupFile(filePath) {
  const backupPath = `${filePath}.backup.${Date.now()}`;
  fs.copyFileSync(filePath, backupPath);
  backupFiles.push(backupPath);
  console.log(`✓ 已备份: ${path.basename(filePath)}`);
}

// 1. 修改 lib.rs - 移除命令注册
console.log('1. 修改 lib.rs - 移除所有命令注册');
const libPath = path.join(__dirname, 'src-tauri', 'src', 'lib.rs');
backupFile(libPath);

let libContent = fs.readFileSync(libPath, 'utf8');

// 移除所有 generate_handler! 中的命令
libContent = libContent.replace(
  /\.invoke_handler\(tauri::generate_handler!\[[\s\S]*?\]\)/g,
  '.invoke_handler(tauri::generate_handler![])'
);

fs.writeFileSync(libPath, libContent, 'utf8');
console.log('✓ 已修改: lib.rs (移除所有命令注册)');
console.log('');

// 2. 修改 main.rs - 确保所有命令都注册
console.log('2. 修改 main.rs - 确保所有命令都注册');
const mainPath = path.join(__dirname, 'src-tauri', 'src', 'main.rs');
backupFile(mainPath);

let mainContent = fs.readFileSync(mainPath, 'utf8');

// 检查是否需要添加 sandbox:: 前缀
// 将 test_image_processing 改为 sandbox::test_image_processing
mainContent = mainContent.replace(/,\s*test_image_processing,/g, ', sandbox::test_image_processing,');
mainContent = mainContent.replace(/,\s*describe_image,/g, ', sandbox::describe_image,');
mainContent = mainContent.replace(/,\s*ocr_image,/g, ', sandbox::ocr_image,');
mainContent = mainContent.replace(/,\s*open_temp_dir,/g, ', sandbox::open_temp_dir,');
mainContent = mainContent.replace(/,\s*get_temp_dir,/g, ', sandbox::get_temp_dir,');
mainContent = mainContent.replace(/,\s*execute_python,/g, ', sandbox::execute_python,');
mainContent = mainContent.replace(/,\s*proxy_fetch,/g, ', sandbox::proxy_fetch,');

fs.writeFileSync(mainPath, mainContent, 'utf8');
console.log('✓ 已修改: main.rs (添加 sandbox:: 前缀)');
console.log('');

console.log('=== 修复完成 ===');
console.log('');
console.log('修改内容:');
console.log('1. lib.rs: 移除了所有命令注册（不再注册任何命令）');
console.log('2. main.rs: 所有命令都使用 sandbox:: 前缀');
console.log('');
console.log('这样可以确保只有一个入口点注册命令，避免冲突。');
console.log('');
console.log('备份的文件:');
backupFiles.forEach((file) => {
  console.log(`  - ${file}`);
});
console.log('');
console.log('请重启应用进行测试。');
