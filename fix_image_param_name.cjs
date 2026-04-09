const fs = require('fs');
const path = require('path');

// 要处理的文件列表
const filesToProcess = [
  'src-tauri/src/sandbox.rs',
  'src/contexts/ChatContext.tsx',
  'src/services/codeGen.ts'
];

// 备份目录
const backupDir = 'backup';

// 确保备份目录存在
if (!fs.existsSync(backupDir)) {
  fs.mkdirSync(backupDir, { recursive: true });
  console.log(`创建备份目录: ${backupDir}`);
}

// 处理每个文件
filesToProcess.forEach(filePath => {
  try {
    // 检查文件是否存在
    if (!fs.existsSync(filePath)) {
      console.log(`文件不存在: ${filePath}，跳过处理`);
      return;
    }

    // 读取文件内容
    console.log(`读取文件: ${filePath}`);
    const originalContent = fs.readFileSync(filePath, 'utf8');

    // 创建备份
    const backupPath = path.join(backupDir, `${path.basename(filePath)}.bak`);
    fs.writeFileSync(backupPath, originalContent);
    console.log(`已备份到: ${backupPath}`);

    // 替换参数名
    let modifiedContent = originalContent;
    let changesMade = false;

    // 统计替换次数
    const beforeCount = (originalContent.match(/imagePath/g) || []).length;
    if (beforeCount > 0) {
      modifiedContent = originalContent.replace(/imagePath/g, 'image_base64');
      const afterCount = (modifiedContent.match(/image_base64/g) || []).length;
      changesMade = true;
      console.log(`在 ${filePath} 中替换了 ${beforeCount} 处 'imagePath' 为 'image_base64'`);
    }

    // 写入修改后的内容
    if (changesMade) {
      fs.writeFileSync(filePath, modifiedContent);
      console.log(`已写入修改后的文件: ${filePath}`);
    } else {
      console.log(`文件 ${filePath} 中未发现 'imagePath'，无需修改`);
    }

  } catch (error) {
    console.error(`处理文件 ${filePath} 时出错:`, error.message);
  }
});

console.log('\n参数名统一完成！');
console.log('请重启应用以应用更改。');
