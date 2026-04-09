const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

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

// 修改 FileUpload.tsx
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
  
  // 检查是否已经导入了所需的库
  const requiredImports = [
    "import * as pdfjsLib from 'pdfjs-dist';",
    "import mammoth from 'mammoth';",
    "import * as XLSX from 'xlsx';"
  ];
  
  requiredImports.forEach(imp => {
    if (!content.includes(imp)) {
      content = imp + '\n' + content;
    }
  });
  
  // 确保浏览器环境下支持 .docx, .pdf, .xlsx 文件的内容提取
  const browserDocxHandler = `      } else if (['docx'].includes(ext)) {
        // DOCX文件读取内容
        const reader = new FileReader();
        reader.onload = async (e) => {
          try {
            const arrayBuffer = e.target?.result as ArrayBuffer;
            const result = await mammoth.extractRawText({ arrayBuffer });
            console.log(\`成功读取DOCX文件内容: \${file.name}\`);
            addFile({ ...fileInfo, content: result.value });
            if (onFileSelect) onFileSelect(fileInfo, result.value);
          } catch (err) {
            console.error(\`读取DOCX文件失败: \${file.name}\`, err);
            addFile(fileInfo);
            if (onFileSelect) onFileSelect(fileInfo);
            showMessage('error', \`DOCX文件 \${file.name} 读取失败\`);
          } finally {
            processedCount++;
            checkCompletion();
          }
        };
        reader.onerror = (e) => {
          console.error(\`读取DOCX文件失败: \${file.name}\`, e);
          addFile(fileInfo);
          if (onFileSelect) onFileSelect(fileInfo);
          showMessage('error', \`DOCX文件 \${file.name} 读取失败\`);
          processedCount++;
          checkCompletion();
        };
        reader.readAsArrayBuffer(file);`;
  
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
  
  const browserXlsxHandler = `      } else if (['xlsx'].includes(ext)) {
        // XLSX文件读取内容
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const arrayBuffer = e.target?.result as ArrayBuffer;
            const workbook = XLSX.read(arrayBuffer, { type: 'array' });
            let text = '';
            
            workbook.SheetNames.forEach(sheetName => {
              const worksheet = workbook.Sheets[sheetName];
              const csv = XLSX.utils.sheet_to_csv(worksheet);
              text += \`=== 工作表: \${sheetName} ===\\n\${csv}\\n\\n\`;
            });
            
            console.log(\`成功读取XLSX文件内容: \${file.name}\`);
            addFile({ ...fileInfo, content: text });
            if (onFileSelect) onFileSelect(fileInfo, text);
          } catch (err) {
            console.error(\`读取XLSX文件失败: \${file.name}\`, err);
            addFile(fileInfo);
            if (onFileSelect) onFileSelect(fileInfo);
            showMessage('error', \`XLSX文件 \${file.name} 读取失败\`);
          } finally {
            processedCount++;
            checkCompletion();
          }
        };
        reader.onerror = (e) => {
          console.error(\`读取XLSX文件失败: \${file.name}\`, e);
          addFile(fileInfo);
          if (onFileSelect) onFileSelect(fileInfo);
          showMessage('error', \`XLSX文件 \${file.name} 读取失败\`);
          processedCount++;
          checkCompletion();
        };
        reader.readAsArrayBuffer(file);`;
  
  // 确保 Tauri 环境下支持 .docx, .pdf, .xlsx 文件的内容提取
  const tauriDocxHandler = `            } else if (['.docx'].includes(ext)) {
              // DOCX文件读取内容
              try {
                const binaryContent = await tauriFs.readFile(filePath);
                const arrayBuffer = binaryContent.buffer;
                const result = await mammoth.extractRawText({ arrayBuffer });
                console.log(\`成功读取DOCX文件内容: \${basename(filePath)}\`);
                addFile({ ...fileInfo, content: result.value });
                if (onFileSelect) onFileSelect(fileInfo, result.value);
                successCount++;
              } catch (err) {
                console.error(\`读取DOCX文件失败: \${basename(filePath)}\`, err);
                addFile(fileInfo);
                if (onFileSelect) onFileSelect(fileInfo);
                showMessage('error', \`DOCX文件 \${basename(filePath)} 读取失败\`);
              }`;
  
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
  
  const tauriXlsxHandler = `            } else if (['.xlsx'].includes(ext)) {
              // XLSX文件读取内容
              try {
                const binaryContent = await tauriFs.readFile(filePath);
                const arrayBuffer = binaryContent.buffer;
                const workbook = XLSX.read(arrayBuffer, { type: 'array' });
                let text = '';
                
                workbook.SheetNames.forEach(sheetName => {
                  const worksheet = workbook.Sheets[sheetName];
                  const csv = XLSX.utils.sheet_to_csv(worksheet);
                  text += \`=== 工作表: \${sheetName} ===\\n\${csv}\\n\\n\`;
                });
                
                console.log(\`成功读取XLSX文件内容: \${basename(filePath)}\`);
                addFile({ ...fileInfo, content: text });
                if (onFileSelect) onFileSelect(fileInfo, text);
                successCount++;
              } catch (err) {
                console.error(\`读取XLSX文件失败: \${basename(filePath)}\`, err);
                addFile(fileInfo);
                if (onFileSelect) onFileSelect(fileInfo);
                showMessage('error', \`XLSX文件 \${basename(filePath)} 读取失败\`);
              }`;
  
  // 确保文件接受类型包含 .docx, .pdf, .xlsx
  const acceptAttribute = `accept=".txt,.md,.csv,.json,.xml,.html,.js,.ts,.css,.jpg,.jpeg,.png,.gif,.bmp,.pdf,.doc,.docx,.xls,.xlsx"`;
  
  if (!content.includes(acceptAttribute)) {
    content = content.replace(
      /accept="[^"]*"/,
      acceptAttribute
    );
  }
  
  // 写入修改后的内容
  fs.writeFileSync(filePath, content);
  log(`已更新文件: ${filePath}`, 'success');
  return true;
}

// 修改 FileCard.tsx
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
  
  const newContent = `import React, { useState } from 'react';
import { FileInfo } from '../../types';
import styles from './FileCard.module.css';

interface FileCardProps {
  fileInfo: FileInfo;
}

const FileCard: React.FC<FileCardProps> = ({ fileInfo }) => {
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const getFileIcon = () => {
    const ext = fileInfo.name.split('.').pop()?.toLowerCase() || '';
    if (['jpg', 'jpeg', 'png', 'gif', 'bmp'].includes(ext)) {
      return '🖼️';
    } else if (['txt', 'md', 'csv', 'json', 'xml', 'html', 'js', 'ts', 'css', 'py'].includes(ext)) {
      return '📄';
    } else if (['pdf', 'doc', 'docx', 'xls', 'xlsx'].includes(ext)) {
      return '📎';
    } else {
      return '📁';
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const isTextFile = (): boolean => {
    const ext = fileInfo.name.split('.').pop()?.toLowerCase() || '';
    const textExtensions = ['txt', 'md', 'csv', 'json', 'xml', 'html', 'js', 'ts', 'css', 'py'];
    return textExtensions.includes(ext);
  };

  const isDocFile = (): boolean => {
    const ext = fileInfo.name.split('.').pop()?.toLowerCase() || '';
    return ['pdf', 'doc', 'docx', 'xls', 'xlsx'].includes(ext);
  };

  const isImageFile = (): boolean => {
    const ext = fileInfo.name.split('.').pop()?.toLowerCase() || '';
    return ['jpg', 'jpeg', 'png', 'gif', 'bmp'].includes(ext);
  };

  return (
    <>
      <div className={styles.fileCard} onClick={() => setIsPreviewOpen(true)}>
        <div className={styles.fileIcon}>{getFileIcon()}</div>
        <div className={styles.fileInfo}>
          <div className={styles.fileName}>{fileInfo.name}</div>
          <div className={styles.fileSize}>{formatFileSize(fileInfo.size)}</div>
        </div>
        <div className={styles.previewButton}>👁️</div>
      </div>

      {isPreviewOpen && (
        <div className={styles.modalOverlay} onClick={() => setIsPreviewOpen(false)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <button className={styles.closeButton} onClick={() => setIsPreviewOpen(false)}>✕</button>
            <h3>文件预览: {fileInfo.name}</h3>
            
            {isImageFile() && fileInfo.content && (
              <div className={styles.imagePreview}>
                <img src={fileInfo.content} alt={fileInfo.name} />
              </div>
            )}
            
            {(isTextFile() || isDocFile()) && fileInfo.content && (
              <div className={styles.textPreview}>
                <pre>{fileInfo.content}</pre>
              </div>
            )}
            
            {(!isTextFile() && !isImageFile() && !isDocFile()) || !fileInfo.content ? (
              <div className={styles.noPreview}>
                <p>无法预览此类型的文件</p>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </>
  );
};

export default FileCard;
`;
  
  fs.writeFileSync(filePath, newContent);
  log(`已更新文件: ${filePath}`, 'success');
  return true;
}

// 更新 package.json 添加依赖
function updatePackageJson() {
  const packagePath = path.join(__dirname, 'package.json');
  
  if (!fs.existsSync(packagePath)) {
    log(`文件不存在: ${packagePath}`, 'error');
    return false;
  }
  
  const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
  
  const requiredDependencies = {
    "mammoth": "^1.12.0",
    "pdfjs-dist": "^5.5.207",
    "xlsx": "^0.18.5"
  };
  
  let updated = false;
  
  Object.entries(requiredDependencies).forEach(([name, version]) => {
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
    log(`所有依赖已存在于 package.json`, 'info');
  }
  
  return true;
}

// 主函数
function main() {
  log('开始执行文档预览功能添加脚本...');
  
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
    log('上传 .docx 文件应能预览其文本内容', 'info');
    
  } catch (error) {
    log(`脚本执行失败: ${error.message}`, 'error');
    process.exit(1);
  }
}

// 执行脚本
main();
