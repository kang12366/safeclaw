const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// 备份文件函数
function backupFile(filePath) {
  if (fs.existsSync(filePath)) {
    const backupPath = filePath + '.backup';
    fs.copyFileSync(filePath, backupPath);
    console.log('已备份文件:', backupPath);
    return backupPath;
  }
  return null;
}

// 读取文件内容
function readFile(filePath) {
  return fs.readFileSync(filePath, 'utf8');
}

// 写入文件内容
function writeFile(filePath, content) {
  fs.writeFileSync(filePath, content);
}

// 安装 mammoth 依赖
function installMammoth() {
  console.log('正在安装 mammoth 依赖...');
  try {
    execSync('npm install mammoth', { stdio: 'inherit', cwd: path.join(__dirname) });
    console.log('mammoth 依赖安装成功！');
    return true;
  } catch (error) {
    console.error('mammoth 依赖安装失败:', error.message);
    return false;
  }
}

// 修改 FileCard.tsx 文件，添加 .docx 文件预览支持
function modifyFileCard() {
  const filePath = path.join(__dirname, 'src', 'components', 'FileCard', 'FileCard.tsx');
  backupFile(filePath);
  
  let content = readFile(filePath);
  
  // 添加 mammoth 导入
  const importSection = `import React, { useState } from 'react';
import { FileInfo } from '../../types';
import styles from './FileCard.module.css';`;
  
  const newImportSection = `import React, { useState } from 'react';
import { FileInfo } from '../../types';
import styles from './FileCard.module.css';
import mammoth from 'mammoth';`;
  
  content = content.replace(importSection, newImportSection);
  
  // 添加 DOCX 文件类型检查函数
  const isTextFileFunction = `  const isTextFile = (): boolean => {
    const ext = fileInfo.name.split('.').pop()?.toLowerCase() || '';
    const textExtensions = ['txt', 'md', 'csv', 'json', 'xml', 'html', 'js', 'ts', 'css', 'py'];
    return textExtensions.includes(ext);
  };`;
  
  const newIsTextFileFunction = `  const isTextFile = (): boolean => {
    const ext = fileInfo.name.split('.').pop()?.toLowerCase() || '';
    const textExtensions = ['txt', 'md', 'csv', 'json', 'xml', 'html', 'js', 'ts', 'css', 'py'];
    return textExtensions.includes(ext);
  };

  const isDocxFile = (): boolean => {
    const ext = fileInfo.name.split('.').pop()?.toLowerCase() || '';
    return ext === 'docx';
  };

  const [docxContent, setDocxContent] = useState<string | null>(null);
  const [isLoadingDocx, setIsLoadingDocx] = useState(false);

  const handleDocxPreview = async () => {
    if (!fileInfo.content) {
      setDocxContent('文件内容不可用');
      return;
    }

    try {
      setIsLoadingDocx(true);
      // 如果内容已经是文本，直接使用
      if (typeof fileInfo.content === 'string' && !fileInfo.content.startsWith('data:')) {
        setDocxContent(fileInfo.content);
      } else {
        // 如果是 base64 或 ArrayBuffer，解析为文本
        let arrayBuffer: ArrayBuffer;
        
        if (typeof fileInfo.content === 'string' && fileInfo.content.startsWith('data:')) {
          // 从 base64 字符串解码
          const base64 = fileInfo.content.split(',')[1];
          const binary = Buffer.from(base64, 'base64');
          arrayBuffer = binary.buffer.slice(binary.byteOffset, binary.byteOffset + binary.byteLength);
        } else {
          // 直接使用 ArrayBuffer
          arrayBuffer = fileInfo.content as ArrayBuffer;
        }
        
        const result = await mammoth.extractRawText({ arrayBuffer });
        setDocxContent(result.value);
      }
    } catch (error) {
      console.error('解析 DOCX 文件失败:', error);
      setDocxContent('无法解析 DOCX 文件内容');
    } finally {
      setIsLoadingDocx(false);
    }
  };`;
  
  content = content.replace(isTextFileFunction, newIsTextFileFunction);
  
  // 修改预览模态框内容，添加 DOCX 文件预览
  const previewModalContent = `            {isImageFile() && fileInfo.content && (
              <div className={styles.imagePreview}>
                <img src={fileInfo.content} alt={fileInfo.name} />
              </div>
            )}
            
            {isTextFile() && fileInfo.content && (
              <div className={styles.textPreview}>
                <pre>{fileInfo.content}</pre>
              </div>
            )}
            
            {!isTextFile() && !isImageFile() && (
              <div className={styles.noPreview}>
                <p>无法预览此类型的文件</p>
              </div>
            )}`;
  
  const newPreviewModalContent = `            {isImageFile() && fileInfo.content && (
              <div className={styles.imagePreview}>
                <img src={fileInfo.content} alt={fileInfo.name} />
              </div>
            )}
            
            {isTextFile() && fileInfo.content && (
              <div className={styles.textPreview}>
                <pre>{fileInfo.content}</pre>
              </div>
            )}
            
            {isDocxFile() && (
              <div className={styles.textPreview}>
                {isLoadingDocx ? (
                  <p>正在解析 DOCX 文件...</p>
                ) : docxContent ? (
                  <pre>{docxContent}</pre>
                ) : (
                  <button onClick={handleDocxPreview} className={styles.previewButton}>
                    解析并预览 DOCX 内容
                  </button>
                )}
              </div>
            )}
            
            {!isTextFile() && !isImageFile() && !isDocxFile() && (
              <div className={styles.noPreview}>
                <p>无法预览此类型的文件</p>
              </div>
            )}`;
  
  content = content.replace(previewModalContent, newPreviewModalContent);
  
  writeFile(filePath, content);
  console.log('已修改 FileCard.tsx，添加了 .docx 文件预览支持');
}

// 执行修改
console.log('开始添加 .docx 文件预览功能...');

try {
  installMammoth();
  modifyFileCard();
  console.log('修复完成！');
  console.log('请运行 npm run tauri dev 测试功能');
} catch (error) {
  console.error('修复过程中出现错误:', error);
  process.exit(1);
}
