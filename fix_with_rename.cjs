const fs = require('fs');
const path = require('path');

console.log('=== 使用 serde rename 属性修复 ===\n');

const backupFiles = [];

function backupFile(filePath) {
  const backupPath = `${filePath}.backup.${Date.now()}`;
  fs.copyFileSync(filePath, backupPath);
  backupFiles.push(backupPath);
  console.log(`✓ 已备份: ${path.basename(filePath)}`);
}

// 修复 sandbox.rs
console.log('1. 修改 src-tauri/src/sandbox.rs...');
const sandboxPath = path.join(__dirname, 'src-tauri', 'src', 'sandbox.rs');
backupFile(sandboxPath);

let sandboxContent = fs.readFileSync(sandboxPath, 'utf8');

// 为 test_image_processing 添加 serde rename 属性
sandboxContent = sandboxContent.replace(
  /pub async fn test_image_processing\(\s*image_path: String,\s*file_name: String,\s*\)/g,
  'pub async fn test_image_processing(\n  #[serde(rename = "image_path")] image_path: String,\n  #[serde(rename = "file_name")] file_name: String,\n)'
);

// 为 describe_image 添加 serde rename 属性
sandboxContent = sandboxContent.replace(
  /pub async fn describe_image\(\s*image_path: String,\s*file_name: String,\s*base_url: Option<String>,\s*model: Option<String>,\s*\)/g,
  'pub async fn describe_image(\n  #[serde(rename = "image_path")] image_path: String,\n  #[serde(rename = "file_name")] file_name: String,\n  #[serde(rename = "base_url")] base_url: Option<String>,\n  #[serde(rename = "model")] model: Option<String>,\n)'
);

fs.writeFileSync(sandboxPath, sandboxContent, 'utf8');
console.log('✓ 已修改: src-tauri/src/sandbox.rs');
console.log('');

console.log('=== 修复完成 ===');
console.log('');
console.log('已添加 #[serde(rename = "...")] 属性来明确指定参数名。');
console.log('');
console.log('备份的文件:');
backupFiles.forEach((file) => {
  console.log(`  - ${file}`);
});
console.log('');
console.log('请重启应用进行测试。');
