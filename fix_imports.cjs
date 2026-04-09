const fs = require('fs');
const path = require('path');

console.log('=== 彻底修复 main.rs ===\n');

const mainPath = path.join(__dirname, 'src-tauri', 'src', 'main.rs');
let content = fs.readFileSync(mainPath, 'utf8');

// 直接替换整行
content = content.replace(
  /use sandbox::\{test_image_processing, describe_image, ocr_image, open_temp_dir, get_temp_dir\};\nuse sandbox::execute_python;\nuse sandbox::proxy_fetch;/g,
  'use sandbox::{test_image_processing, describe_image};\nuse sandbox::{execute_python, proxy_fetch};'
);

fs.writeFileSync(mainPath, content, 'utf8');
console.log('✓ 已修复导入语句');

console.log('\n修复完成！');
