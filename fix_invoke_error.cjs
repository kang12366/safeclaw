const fs = require('fs');
const path = require('path');

console.log('🔧 开始修复 invoke 错误...');

// 创建备份文件
function createBackup(filePath) {
  const backupPath = filePath + '.backup';
  if (fs.existsSync(filePath)) {
    fs.copyFileSync(filePath, backupPath);
    console.log(`✅ 已创建备份: ${backupPath}`);
    return true;
  }
  return false;
}

// 修复 ChatContext.tsx 中的 invoke 调用
function fixChatContext() {
  const chatContextPath = path.join(__dirname, 'src', 'contexts', 'ChatContext.tsx');
  
  if (!fs.existsSync(chatContextPath)) {
    console.log('❌ ChatContext.tsx 文件不存在');
    return false;
  }
  
  createBackup(chatContextPath);
  
  let content = fs.readFileSync(chatContextPath, 'utf8');
  
  // 检查并修复导入语句
  const importPattern = /import\s+React[^;]+from\s+['"]react['"];/;
  const invokeImport = "\nimport { invoke } from '@tauri-apps/api/core';";
  
  if (!content.includes("import { invoke } from '@tauri-apps/api/core'")) {
    console.log('🔧 添加 invoke 导入语句');
    content = content.replace(importPattern, match => match + invokeImport);
  } else {
    console.log('✅ invoke 导入语句已存在');
  }
  
  // 检查并修复 invoke 调用
  const oldInvokePattern = /window\.__TAURI__\.invoke\(['"]describe_image['"]/g;
  if (content.match(oldInvokePattern)) {
    console.log('🔧 修复 invoke 调用方式');
    content = content.replace(oldInvokePattern, "invoke('describe_image'");
  } else {
    console.log('✅ invoke 调用方式正确');
  }
  
  fs.writeFileSync(chatContextPath, content);
  console.log('✅ 已修复 ChatContext.tsx');
  return true;
}

// 搜索并修复其他可能的 invoke 调用
function searchAndFixOtherFiles() {
  const srcDir = path.join(__dirname, 'src');
  if (!fs.existsSync(srcDir)) {
    console.log('❌ src 目录不存在');
    return;
  }
  
  const files = [];
  function walk(dir) {
    const items = fs.readdirSync(dir);
    for (const item of items) {
      const fullPath = path.join(dir, item);
      const stat = fs.statSync(fullPath);
      if (stat.isDirectory()) {
        walk(fullPath);
      } else if (['.ts', '.tsx', '.js', '.jsx'].includes(path.extname(fullPath))) {
        files.push(fullPath);
      }
    }
  }
  
  walk(srcDir);
  
  let fixedCount = 0;
  
  for (const filePath of files) {
    if (filePath.includes('ChatContext.tsx')) continue;
    
    let content = fs.readFileSync(filePath, 'utf8');
    
    // 检查是否使用了 window.__TAURI__.invoke
    if (content.includes('window.__TAURI__.invoke')) {
      createBackup(filePath);
      
      // 检查是否已导入 invoke
      if (!content.includes("import { invoke } from '@tauri-apps/api/core'")) {
        const importPattern = /import\s+React[^;]+from\s+['"]react['"];/;
        const invokeImport = "\nimport { invoke } from '@tauri-apps/api/core';";
        content = content.replace(importPattern, match => match + invokeImport);
      }
      
      // 替换 window.__TAURI__.invoke 为 invoke
      content = content.replace(/window\.__TAURI__\.invoke\(/g, 'invoke(');
      
      fs.writeFileSync(filePath, content);
      console.log(`✅ 已修复: ${filePath}`);
      fixedCount++;
    }
  }
  
  if (fixedCount === 0) {
    console.log('✅ 未发现其他需要修复的 invoke 调用');
  }
}

// 创建修复指南
function createFixGuide() {
  const guideContent = '# invoke 错误修复指南\n\n## 问题修复内容\n\n1. **修复导入语句**：确保正确导入 `invoke` 函数\n2. **修复调用方式**：使用 `invoke(\'describe_image\', {...})` 而不是 `window.__TAURI__.invoke`\n3. **检查其他文件**：搜索并修复其他可能的错误调用\n\n## 修复后的代码示例\n\n```typescript\n// 正确的导入方式\nimport { invoke } from \'@tauri-apps/api/core\';\n\n// 正确的调用方式\nconst result = await invoke(\'describe_image\', {\n  imageData: base64Data,\n  fileName: file.name\n});\n```\n\n## 使用步骤\n\n1. **运行修复脚本**：\n   ```bash\n   node fix_invoke_error.cjs\n   ```\n\n2. **重启应用**：\n   ```bash\n   npm run tauri dev\n   ```\n\n3. **测试图片理解功能**：\n   - 上传图片并发送消息\n   - 检查控制台是否还有 invoke 相关错误\n\n## 备份文件\n\n修复脚本会为所有修改的文件创建备份（添加 .backup 后缀）。如果修复后出现问题，可以恢复备份文件。\n';
  
  fs.writeFileSync(path.join(__dirname, 'INVOKE_FIX_GUIDE.md'), guideContent);
  console.log('✅ 已创建修复指南: INVOKE_FIX_GUIDE.md');
}

// 主函数
function main() {
  console.log('=' .repeat(50));
  console.log('SafeClaw invoke 错误修复脚本');
  console.log('=' .repeat(50));
  
  // 修复 ChatContext.tsx
  console.log('\n🔧 修复 ChatContext.tsx...');
  fixChatContext();
  
  // 搜索并修复其他文件
  console.log('\n🔍 搜索并修复其他文件...');
  searchAndFixOtherFiles();
  
  // 创建修复指南
  createFixGuide();
  
  console.log('\n' + '=' .repeat(50));
  console.log('修复完成！');
  console.log('=' .repeat(50));
  console.log('\n下一步操作：');
  console.log('1. 重启应用: npm run tauri dev');
  console.log('2. 测试图片理解功能');
  console.log('3. 检查控制台是否还有错误');
  console.log('\n详细指南请查看: INVOKE_FIX_GUIDE.md');
}

// 运行脚本
main();
