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

// 更新 package.json 添加 pdfjs-dist 依赖
function updatePackageJson() {
  const packagePath = path.join(__dirname, 'package.json');
  
  if (!fs.existsSync(packagePath)) {
    log(`文件不存在: ${packagePath}`, 'error');
    return false;
  }
  
  const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
  
  const requiredDependency = {
    "pdfjs-dist": "^5.5.207"
  };
  
  let updated = false;
  
  Object.entries(requiredDependency).forEach(([name, version]) => {
    if (!packageJson.dependencies || !packageJson.dependencies[name]) {
      if (!packageJson.dependencies) {
        packageJson.dependencies = {};
      }
      packageJson.dependencies[name] = version;
      updated = true;
      log(`已添加依赖: ${name}@${version}`, 'success');
    }
  });
  
  if (updated) {
    fs.writeFileSync(packagePath, JSON.stringify(packageJson, null, 2));
    log(`已更新 package.json`, 'success');
  } else {
    log(`依赖已存在于 package.json: pdfjs-dist`, 'info');
  }
  
  return true;
}

// 修改 FileUpload.tsx 添加 PDF 支持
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
  
  // 检查并添加 pdfjs-dist 导入
  const pdfImport = "import * as pdfjsLib from 'pdfjs-dist';";
  if (!content.includes(pdfImport)) {
    // 在其他导入之后添加
    const importEndIndex = content.indexOf('import styles');
    if (importEndIndex !== -1) {
      const stylesImportLineEnd = content.indexOf('\n', importEndIndex);
      content = content.substring(0, stylesImportLineEnd + 1) + pdfImport + '\n' + content.substring(stylesImportLineEnd + 1);
    } else {
      // 如果找不到 styles 导入，就在文件开头添加
      content = pdfImport + '\n' + content;
    }
    log('已添加 pdfjs-dist 导入', 'success');
  } else {
    log('pdfjs-dist 导入已存在', 'info');
  }
  
  // 确保浏览器环境下支持 PDF 文件的内容提取
  const browserPdfHandler = `      } else if (['pdf'].includes(ext)) {
        // PDF文件读取内容
        const reader = new FileReader();
        reader.onload = async (e) => {
          try {
            const arrayBuffer = e.target?.result as ArrayBuffer;
            const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
            let text = '';
            for (let i = 1; i <= pdf.numPages; i++) {
              const page = await pdf.getPage(i);
              const textContent = await page.getTextContent();
              text += textContent.items.map(item => (item as any).str).join(' ') + '\\n\\n';
            }
            console.log(\`成功读取PDF文件内容: \${file.name}\`);
            addFile({ ...fileInfo, content: text });
            if (onFileSelect) onFileSelect(fileInfo, text);
          } catch (err) {
            console.error(\`读取PDF文件失败: \${file.name}\`, err);
            addFile(fileInfo);
            if (onFileSelect) onFileSelect(fileInfo);
            showMessage('error', \`PDF文件 \${file.name} 读取失败\`);
          } finally {
            processedCount++;
            checkCompletion();
          }
        };
        reader.onerror = (e) => {
          console.error(\`读取PDF文件失败: \${file.name}\`, e);
          addFile(fileInfo);
          if (onFileSelect) onFileSelect(fileInfo);
          showMessage('error', \`PDF文件 \${file.name} 读取失败\`);
          processedCount++;
          checkCompletion();
        };
        reader.readAsArrayBuffer(file);`;
  
  // 检查是否已存在 PDF 处理逻辑
  if (!content.includes("['pdf'].includes(ext)")) {
    // 在图片处理逻辑之后添加 PDF 处理逻辑
    const imageHandlerEnd = content.indexOf("reader.readAsDataURL(file);", content.indexOf("['jpg', 'jpeg', 'png', 'gif', 'bmp'].includes(ext)"));
    if (imageHandlerEnd !== -1) {
      const insertPosition = content.indexOf('\n', imageHandlerEnd) + 1;
      content = content.substring(0, insertPosition) + browserPdfHandler + content.substring(insertPosition);
      log('已添加浏览器环境下的 PDF 处理逻辑', 'success');
    } else {
      log('未找到合适位置添加 PDF 处理逻辑', 'error');
    }
  } else {
    log('浏览器环境下的 PDF 处理逻辑已存在', 'info');
  }
  
  // 确保 Tauri 环境下支持 PDF 文件的内容提取
  const tauriPdfHandler = `            } else if (['.pdf'].includes(ext)) {
              // PDF文件读取内容
              try {
                const binaryContent = await tauriFs.readFile(filePath);
                const arrayBuffer = binaryContent.buffer;
                const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
                let text = '';
                for (let i = 1; i <= pdf.numPages; i++) {
                  const page = await pdf.getPage(i);
                  const textContent = await page.getTextContent();
                  text += textContent.items.map(item => (item as any).str).join(' ') + '\\n\\n';
                }
                console.log(\`成功读取PDF文件内容: \${basename(filePath)}\`);
                addFile({ ...fileInfo, content: text });
                if (onFileSelect) onFileSelect(fileInfo, text);
                successCount++;
              } catch (err) {
                console.error(\`读取PDF文件失败: \${basename(filePath)}\`, err);
                addFile(fileInfo);
                if (onFileSelect) onFileSelect(fileInfo);
                showMessage('error', \`PDF文件 \${basename(filePath)} 读取失败\`);
              }`;
  
  // 检查是否已存在 Tauri 环境下的 PDF 处理逻辑
  if (!content.includes("['.pdf'].includes(ext)")) {
    // 在图片处理逻辑之后添加 PDF 处理逻辑
    const tauriImageHandlerEnd = content.indexOf("successCount++;", content.indexOf("['.jpg', '.jpeg', '.png', '.gif', '.bmp'].includes(ext)"));
    if (tauriImageHandlerEnd !== -1) {
      const insertPosition = content.indexOf('\n', tauriImageHandlerEnd) + 1;
      content = content.substring(0, insertPosition) + tauriPdfHandler + content.substring(insertPosition);
      log('已添加 Tauri 环境下的 PDF 处理逻辑', 'success');
    } else {
      log('未找到合适位置添加 Tauri 环境下的 PDF 处理逻辑', 'error');
    }
  } else {
    log('Tauri 环境下的 PDF 处理逻辑已存在', 'info');
  }
  
  // 确保文件接受类型包含 .pdf
  const acceptAttribute = `accept=".txt,.md,.csv,.json,.xml,.html,.js,.ts,.css,.jpg,.jpeg,.png,.gif,.bmp,.pdf,.doc,.docx,.xls,.xlsx"`;
  
  if (!content.includes('.pdf')) {
    content = content.replace(
      /accept="[^"]*"/,
      acceptAttribute
    );
    log('已更新文件接受类型，添加 .pdf 支持', 'success');
  }
  
  // 写入修改后的内容
  fs.writeFileSync(filePath, content);
  log(`已更新文件: ${filePath}`, 'success');
  return true;
}

// 修改 FileCard.tsx 确保支持 PDF 预览
function modifyFileCard() {
  const filePath = path.join(__dirname, 'src', 'components', 'FileCard', 'FileCard.tsx');
  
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
  
  // 检查是否包含 PDF 文件类型识别
  if (!content.includes("['pdf', 'doc', 'docx', 'xls', 'xlsx'].includes(ext)")) {
    // 修改 getFileIcon 函数以包含 PDF
    content = content.replace(
      /\['txt', 'md', 'csv', 'json', 'xml', 'html', 'js', 'ts', 'css', 'py'\]\.includes\(ext\)\) {[\s\S]*?} else {[\s\S]*?}/,
      `['txt', 'md', 'csv', 'json', 'xml', 'html', 'js', 'ts', 'css', 'py'].includes(ext)) {
        return '📄';
      } else if (['pdf', 'doc', 'docx', 'xls', 'xlsx'].includes(ext)) {
        return '📎';
      } else {
        return '📁';
      }`
    );
    log('已更新 getFileIcon 函数，添加 PDF 支持', 'success');
  }
  
  // 检查是否包含文档文件类型检查函数
  if (!content.includes('isDocFile')) {
    // 添加 isDocFile 函数
    const isTextFileEnd = content.indexOf('};', content.indexOf('const isTextFile'));
    if (isTextFileEnd !== -1) {
      const insertPosition = isTextFileEnd + 2;
      const isDocFileFunction = `

  const isDocFile = (): boolean => {
    const ext = fileInfo.name.split('.').pop()?.toLowerCase() || '';
    return ['pdf', 'doc', 'docx', 'xls', 'xlsx'].includes(ext);
  };`;
      content = content.substring(0, insertPosition) + isDocFileFunction + content.substring(insertPosition);
      log('已添加 isDocFile 函数', 'success');
    }
  }
  
  // 检查预览逻辑是否支持文档文件
  if (!content.includes('isDocFile()')) {
    // 修改预览逻辑以支持文档文件
    content = content.replace(
      /isTextFile\(\) && fileInfo\.content &&/,
      '(isTextFile() || isDocFile()) && fileInfo.content &&'
    );
    log('已更新预览逻辑，添加文档文件支持', 'success');
  }
  
  // 检查无法预览的提示逻辑
  if (!content.includes('!isDocFile()')) {
    content = content.replace(
      /!isTextFile\(\) && !isImageFile\(\)/,
      '(!isTextFile() && !isImageFile() && !isDocFile())'
    );
    log('已更新无法预览提示逻辑', 'success');
  }
  
  // 写入修改后的内容
  fs.writeFileSync(filePath, content);
  log(`已更新文件: ${filePath}`, 'success');
  return true;
}

// 主函数
function main() {
  log('开始执行 PDF 预览功能添加脚本...');
  
  try {
    // 更新 package.json 添加依赖
    updatePackageJson();
    
    // 修改 FileUpload.tsx
    modifyFileUpload();
    
    // 修改 FileCard.tsx
    modifyFileCard();
    
    log('脚本执行完成！', 'success');
    log('请执行以下命令安装新依赖并测试:', 'info');
    log('npm install', 'info');
    log('npm run tauri dev', 'info');
    log('上传 PDF 文件应能预览其文本内容', 'info');
    
  } catch (error) {
    log(`脚本执行失败: ${error.message}`, 'error');
    process.exit(1);
  }
}

// 执行脚本
main();
