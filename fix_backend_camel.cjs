const fs = require('fs');
const path = require('path');

console.log('=== 统一后端参数名为 camelCase ===\n');

const sandboxPath = path.join(__dirname, 'src-tauri', 'src', 'sandbox.rs');
const backupPath = `${sandboxPath}.backup.${Date.now()}`;
fs.copyFileSync(sandboxPath, backupPath);
console.log(`✓ 已备份: sandbox.rs`);

let content = fs.readFileSync(sandboxPath, 'utf8');

// 替换 test_image_processing 参数
content = content.replace(
  /pub async fn test_image_processing\(\s*image_path: String,\s*file_name: String,\s*\)/g,
  'pub async fn test_image_processing(\n  imagePath: String,\n  fileName: String,\n)'
);

// 替换所有使用 image_path 和 file_name 的地方
content = content.replace(/image_path/g, 'imagePath');
content = content.replace(/file_name/g, 'fileName');

fs.writeFileSync(sandboxPath, content, 'utf8');
console.log('✓ 已修改: sandbox.rs');

console.log('\n修复完成！');
console.log('后端现在使用 camelCase 参数: imagePath, fileName');
