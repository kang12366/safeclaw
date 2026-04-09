const fs = require('fs');
const path = require('path');

// 日志函数
function log(message, type = 'info') {
  const timestamp = new Date().toLocaleString();
  const prefix = type === 'error' ? '❌' : type === 'success' ? '✅' : 'ℹ️';
  console.log(`[${timestamp}] ${prefix} ${message}`);
}

// 备份文件
function backupFile(filePath) {
  if (fs.existsSync(filePath)) {
    const backupPath = `${filePath}.backup`;
    fs.copyFileSync(filePath, backupPath);
    log(`已备份文件: ${filePath} -> ${backupPath}`, 'success');
    return true;
  }
  return false;
}

// 复制 worker 文件到 public 文件夹
function copyWorkerFile() {
  const sourcePath = path.join(__dirname, 'node_modules', 'pdfjs-dist', 'build', 'pdf.worker.min.mjs');
  const publicDir = path.join(__dirname, 'public');
  const destPath = path.join(publicDir, 'pdf.worker.min.mjs');
  
  // 检查源文件是否存在
  if (!fs.existsSync(sourcePath)) {
    log(`源文件不存在: ${sourcePath}`, 'error');
    return false;
  }
  
  // 创建 public 文件夹（如果不存在）
  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true });
    log(`已创建文件夹: ${publicDir}`, 'success');
  }
  
  // 复制文件
  fs.copyFileSync(sourcePath, destPath);
  log(`已复制文件: ${sourcePath} -> ${destPath}`, 'success');
  return true;
}

// 修改 FileUpload.tsx 更新 workerSrc
function modifyFileUpload() {
  const filePath = path.join(__dirname, 'src', 'components', 'FileUpload', 'FileUpload.tsx');
  
  if (!fs.existsSync(filePath)) {
    log(`文件不存在: ${filePath}`, 'error');
    return false;
  }
  
  // 备份文件
  if (!backupFile(filePath)) {
    log(`备份文件失败: ${filePath}`, 'error');
    return false;
  }
  
  let content = fs.readFileSync(filePath, 'utf8');
  
  // 查找现有的 pdfjsLib.GlobalWorkerOptions.workerSrc 配置并替换
  const oldWorkerConfig = /pdfjsLib\.GlobalWorkerOptions\.workerSrc\s*=\s*[^;]+;/;
  const newWorkerConfig = "pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';";
  
  if (oldWorkerConfig.test(content)) {
    content = content.replace(oldWorkerConfig, newWorkerConfig);
    log('已更新 workerSrc 配置为绝对路径', 'success');
  } else {
    // 如果没有找到现有的配置，在导入之后添加
    const importEndIndex = content.indexOf('import styles');
    if (importEndIndex !== -1) {
      const stylesImportLineEnd = content.indexOf('\n', importEndIndex);
      content = content.substring(0, stylesImportLineEnd + 1) + '\n' + newWorkerConfig + '\n' + content.substring(stylesImportLineEnd + 1);
      log('已添加 workerSrc 配置', 'success');
    } else {
      log('未找到合适位置添加 workerSrc 配置', 'error');
      return false;
    }
  }
  
  // 写入修改后的内容
  fs.writeFileSync(filePath, content);
  log(`已更新文件: ${filePath}`, 'success');
  return true;
}

// 主函数
function main() {
  log('开始执行 PDF worker 路径修复脚本...');
  
  try {
    // 复制 worker 文件到 public 文件夹
    copyWorkerFile();
    
    // 修改 FileUpload.tsx 更新 workerSrc
    modifyFileUpload();
    
    log('脚本执行完成！', 'success');
    log('PDF worker 路径已修复为绝对路径: /pdf.worker.min.mjs', 'info');
    log('请执行以下命令测试:', 'info');
    log('npm run tauri dev', 'info');
    
  } catch (error) {
    log(`脚本执行失败: ${error.message}`, 'error');
    process.exit(1);
  }
}

// 执行脚本
main();
