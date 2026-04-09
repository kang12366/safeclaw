const fs = require('fs');
const path = require('path');

console.log('=== 修复 main.rs 中的导入和命令注册 ===\n');

const mainPath = path.join(__dirname, 'src-tauri', 'src', 'main.rs');
let content = fs.readFileSync(mainPath, 'utf8');

// 1. 修复导入语句
content = content.replace(
  /use sandbox::\{test_image_processing, describe_image, ocr_image, open_temp_dir, get_temp_dir\};\nuse sandbox::execute_python;\nuse sandbox::proxy_fetch;/,
  'use sandbox::{test_image_processing, describe_image};\nuse sandbox::{execute_python, proxy_fetch};'
);

// 2. 修复命令注册
const lines = content.split('\n');
let inInvokeHandler = false;
let handlerStart = -1;
let handlerEnd = -1;
let braceCount = 0;

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];

  if (line.includes('.invoke_handler(tauri::generate_handler![')) {
    inInvokeHandler = true;
    handlerStart = i;
    braceCount = 0;
  }

  if (inInvokeHandler) {
    braceCount += (line.match(/\[/g) || []).length;
    braceCount -= (line.match(/\]/g) || []).length;

    if (braceCount === 0 && line.includes(']')) {
      handlerEnd = i;
      break;
    }
  }
}

if (handlerStart !== -1 && handlerEnd !== -1) {
  console.log(`找到 invoke_handler 在第 ${handlerStart + 1} 到 ${handlerEnd + 1} 行`);

  const newCommands = [
    '            sandbox::test_image_processing,',
    '            sandbox::describe_image,',
    '            sandbox::execute_python,',
    '            sandbox::proxy_fetch,',
    '            greet,',
    '            echo,',
    '            get_config,',
    '            set_config,',
    '            get_all_configs'
  ];

  lines.splice(handlerStart + 1, handlerEnd - handlerStart - 1, ...newCommands);
  content = lines.join('\n');

  console.log('✓ 已修复导入语句');
  console.log('✓ 已修复命令列表');
} else {
  console.log('⚠ 无法找到 invoke_handler');
}

fs.writeFileSync(mainPath, content, 'utf8');
console.log('\n修复完成！');
