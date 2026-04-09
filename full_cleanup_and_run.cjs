const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('=== 完全清理和重启脚本 ===\n');

function runCommand(command, description) {
  console.log(`执行: ${description}...`);
  try {
    execSync(command, { stdio: 'inherit', cwd: process.cwd() });
    console.log(`✓ ${description} 完成\n`);
  } catch (error) {
    console.log(`⚠ ${description} 遇到问题（可能是正常的）\n`);
  }
}

// 1. 杀掉所有相关进程
console.log('1. 清理进程...');
runCommand('taskkill /F /IM safeclaw.exe 2>nul', '杀掉 safeclaw 进程');
runCommand('taskkill /F /IM node.exe 2>nul', '杀掉 node 进程');

// 等待一下
console.log('等待 3 秒...\n');
execSync('timeout /t 3 /nobreak >nul', { stdio: 'inherit' });

// 2. 删除缓存目录
console.log('2. 删除缓存目录...');
const dirsToDelete = [
  'src-tauri/target',
  'dist',
  '.vite'
];

dirsToDelete.forEach(dir => {
  const fullPath = path.join(process.cwd(), dir);
  if (fs.existsSync(fullPath)) {
    try {
      fs.rmSync(fullPath, { recursive: true, force: true });
      console.log(`✓ 已删除: ${dir}`);
    } catch (error) {
      console.log(`⚠ 删除 ${dir} 失败（可能是文件被占用）`);
    }
  } else {
    console.log(`  跳过（不存在）: ${dir}`);
  }
});

console.log('\n3. 检查前端参数...');

// 3. 检查前端代码
const chatContextPath = path.join(process.cwd(), 'src', 'contexts', 'ChatContext.tsx');
if (fs.existsSync(chatContextPath)) {
  let content = fs.readFileSync(chatContextPath, 'utf8');
  
  // 检查是否传递了正确的参数
  if (content.includes('image_base64:') && content.includes('file_name:')) {
    console.log('✓ 前端参数检查通过: image_base64, file_name');
  } else {
    console.log('⚠ 前端参数可能不正确');
    console.log('  当前代码包含:');
    const matches = content.match(/image\w+:/g) || [];
    console.log('  ', [...new Set(matches)].join(', '));
  }
}

console.log('\n4. 检查后端签名...');

// 4. 检查后端签名
const sandboxPath = path.join(process.cwd(), 'src-tauri', 'src', 'sandbox.rs');
if (fs.existsSync(sandboxPath)) {
  const content = fs.readFileSync(sandboxPath, 'utf8');
  const match = content.match(/pub async fn describe_image\([^)]+\)/);
  if (match) {
    console.log('✓ 后端 describe_image 签名:');
    console.log('  ', match[0].replace(/\s+/g, ' '));
  }
}

console.log('\n=== 清理完成 ===');
console.log('\n现在请手动运行: npm run tauri dev');
console.log('（或者我可以自动运行，但建议手动运行以确保清理完成）\n');

// 等待用户按 Enter
// console.log('按 Enter 键自动运行 npm run tauri dev...');
// execSync('pause >nul', { stdio: 'inherit' });

console.log('\n自动运行 npm run tauri dev...\n');
try {
  execSync('npm run tauri dev', { stdio: 'inherit', cwd: process.cwd() });
} catch (error) {
  console.log('\n⚠ 应用启动失败，请检查错误信息');
}
