const fs = require('fs');
const path = require('path');

console.log('=== 修复 main.rs 中的命令注册 ===\n');

const mainPath = path.join(__dirname, 'src-tauri', 'src', 'main.rs');
const content = fs.readFileSync(mainPath, 'utf8');

// 查找并替换命令列表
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

  // 新的命令列表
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

  // 替换命令列表
  lines.splice(handlerStart + 1, handlerEnd - handlerStart - 1, ...newCommands);

  const newContent = lines.join('\n');
  fs.writeFileSync(mainPath, newContent, 'utf8');

  console.log('✓ 已修复 main.rs 中的命令列表');
  console.log('\n现在应该能成功编译了！');
} else {
  console.log('⚠ 无法找到 invoke_handler');
}
