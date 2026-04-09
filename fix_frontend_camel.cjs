const fs = require('fs');
const path = require('path');

console.log('=== 修改前端参数名为 camelCase ===\n');

const chatPath = path.join(__dirname, 'src', 'contexts', 'ChatContext.tsx');
const backupPath = `${chatPath}.backup.${Date.now()}`;
fs.copyFileSync(chatPath, backupPath);
console.log(`✓ 已备份: ChatContext.tsx`);

let content = fs.readFileSync(chatPath, 'utf8');

// 替换 test_image_processing 调用
content = content.replace(
  /const testResult = await invoke<string>\('test_image_processing',\s*\{\s*image_path: file\.content,\s*file_name: file\.name,\s*\}\);/g,
  `const testResult = await invoke<string>('test_image_processing', {
        imagePath: file.content,
        fileName: file.name,
      });`
);

// 替换 describe_image 的 invokeParams
content = content.replace(
  /const invokeParams = \{\s*image_path: file\.content,\s*file_name: file\.name,\s*base_url: config\.baseUrl,\s*model: 'llava:latest',\s*\};/g,
  `const invokeParams = {
        imagePath: file.content,
        fileName: file.name,
        baseUrl: config.baseUrl,
        model: 'llava:latest',
      };`
);

fs.writeFileSync(chatPath, content, 'utf8');
console.log('✓ 已修改: ChatContext.tsx');

console.log('\n修复完成！');
console.log('现在前端使用 camelCase: imagePath, fileName, baseUrl');
