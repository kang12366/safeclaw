const fs = require('fs');
const path = require('path');

console.log('=== 修复 main.rs ===\n');

const mainPath = path.join(__dirname, 'src-tauri', 'src', 'main.rs');
const backupPath = `${mainPath}.backup.${Date.now()}`;
fs.copyFileSync(mainPath, backupPath);
console.log(`✓ 已备份: main.rs`);

let content = fs.readFileSync(mainPath, 'utf8');

// 修改导入语句
content = content.replace(
  /use sandbox::\{test_image_processing, describe_image, ocr_image, open_temp_dir, get_temp_dir\};/,
  'use sandbox::{test_image_processing, describe_image};'
);

content = content.replace(
  /use sandbox::execute_python;\nuse sandbox::proxy_fetch;/,
  'use sandbox::{execute_python, proxy_fetch};'
);

// 修改 invoke_handler 中的命令列表
content = content.replace(
  /\.invoke_handler\(tauri::generate_handler!\[\n            sandbox::test_image_processing,\n            sandbox::describe_image,\n            sandbox::ocr_image,\n            sandbox::execute_python,\n            sandbox::proxy_fetch,\n            sandbox::open_temp_dir,\n            sandbox::get_temp_dir,\n/,
  '.invoke_handler(tauri::generate_handler![\n            sandbox::test_image_processing,\n            sandbox::describe_image,\n            sandbox::execute_python,\n            sandbox::proxy_fetch,'
);

fs.writeFileSync(mainPath, content, 'utf8');
console.log('✓ 已修改: main.rs');
console.log('\n修复完成！');
console.log('请等待应用自动重新编译...');
