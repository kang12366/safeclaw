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

// 更新 package.json 添加必要依赖
function updatePackageJson() {
  const packagePath = path.join(__dirname, 'package.json');
  
  if (!fs.existsSync(packagePath)) {
    log(`文件不存在: ${packagePath}`, 'error');
    return false;
  }
  
  const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
  
  const requiredDependencies = {
    "pdfjs-dist": "^5.5.207",
    "vite-plugin-node-polyfills": "^0.21.0"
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

// 修改 vite.config.ts 添加 polyfill
function modifyViteConfig() {
  const configPath = path.join(__dirname, 'vite.config.ts');
  
  if (!fs.existsSync(configPath)) {
    log(`文件不存在: ${configPath}`, 'error');
    return false;
  }
  
  // 备份文件
  if (!backupFile(configPath)) {
    log(`备份文件失败: ${configPath}`, 'error');
    return false;
  }
  
  let content = fs.readFileSync(configPath, 'utf8');
  
  // 检查是否已添加 nodePolyfills
  if (!content.includes('nodePolyfills')) {
    // 添加导入
    if (!content.includes("import { nodePolyfills }")) {
      content = "import { nodePolyfills } from 'vite-plugin-node-polyfills';\n" + content;
    }
    
    // 在 plugins 数组中添加 nodePolyfills
    const pluginsRegex = /plugins:\s*\[[\s\S]*?\]/;
    const match = content.match(pluginsRegex);
    
    if (match) {
      const pluginsArray = match[0];
      // 在数组末尾添加 nodePolyfills()
      const updatedPlugins = pluginsArray.replace(/\s*\]/, ',\n    nodePolyfills()\n  ]');
      content = content.replace(pluginsArray, updatedPlugins);
      log('已添加 nodePolyfills 插件到 vite.config.ts', 'success');
    } else {
      log('未找到 plugins 数组', 'error');
      return false;
    }
  } else {
    log('nodePolyfills 已存在于 vite.config.ts', 'info');
  }
  
  fs.writeFileSync(configPath, content);
  log(`已更新文件: ${configPath}`, 'success');
  return true;
}

// 修改 FileUpload.tsx 使用本地 worker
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
  
  // 创建新的 FileUpload.tsx 内容
  const newContent = `import React, { useRef, useState } from 'react';
import { FileInfo } from '../../types';
import { useChat } from '../../contexts/ChatContext';
import * as pdfjsLib from 'pdfjs-dist';
import mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import styles from './FileUpload.module.css';

// 配置 pdfjs-dist 使用本地 worker（通过 import.meta.url 动态获取）
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.js', import.meta.url).toString();

interface FileUploadProps {
  onFileSelect?: (fileInfo: FileInfo, content?: string) => void;
}

// 检查是否在 Tauri 环境中运行
const isTauriEnv = typeof window !== 'undefined' && 
  (window.__TAURI__ !== undefined || window.__TAURI_INTERNALS__ !== undefined);

// 动态导入 Tauri 插件（仅在 Tauri 环境中）
let tauriDialog: any = null;
let tauriFs: any = null;

if (isTauriEnv) {
  import('@tauri-apps/plugin-dialog').then(module => {
    tauriDialog = module;
  });
  import('@tauri-apps/plugin-fs').then(module => {
    tauriFs = module;
  });
}

const FileUpload: React.FC<FileUploadProps> = ({ onFileSelect }) => {
  const { addFile } = useChat();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // 显示消息提示
  const showMessage = (type: 'error' | 'success', message: string, duration: number = 3000) => {
    if (type === 'error') {
      setErrorMessage(message);
      setSuccessMessage('');
    } else {
      setSuccessMessage(message);
      setErrorMessage('');
    }
    
    setTimeout(() => {
      if (type === 'error') {
        setErrorMessage('');
      } else {
        setSuccessMessage('');
      }
    }, duration);
  };

  // 处理浏览器环境下的文件选择
  const handleBrowserFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setIsLoading(true);
    setErrorMessage('');
    setSuccessMessage('');

    const filesToProcess = Array.from(files);
    let processedCount = 0;

    filesToProcess.forEach(file => {
      const fileInfo: FileInfo = {
        name: file.name,
        size: file.size,
        type: file.type || 'file',
        path: file.name // 在浏览器中只有文件名
      };

      // 只对纯文本文件读取内容，避免二进制文件出现乱码
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      const textExtensions = ['txt', 'md', 'csv', 'json', 'xml', 'html', 'js', 'ts', 'css', 'py', 'java', 'c', 'cpp', 'h', 'go', 'rb', 'php', 'sql'];
      
      if (textExtensions.includes(ext)) {
        // 文本文件读取内容
        const reader = new FileReader();
        reader.onload = (e) => {
          const content = e.target?.result as string;
          console.log(\`成功读取文本文件内容: \${file.name}\`);
          addFile({ ...fileInfo, content });
          if (onFileSelect) onFileSelect(fileInfo, content);
          processedCount++;
          checkCompletion();
        };
        reader.onerror = (e) => {
          console.error(\`读取文本文件失败: \${file.name}\`, e);
          addFile(fileInfo);
          if (onFileSelect) onFileSelect(fileInfo);
          showMessage('error', \`文件 \${file.name} 读取失败\`);
          processedCount++;
          checkCompletion();
        };
        reader.readAsText(file);
      } else if (['jpg', 'jpeg', 'png', 'gif', 'bmp'].includes(ext)) {
        // 图片文件读取为Base64
        const reader = new FileReader();
        reader.onload = (e) => {
          const content = e.target?.result as string;
          console.log(\`成功读取图片文件: \${file.name}\`);
          addFile({ ...fileInfo, content });
          if (onFileSelect) onFileSelect(fileInfo, content);
          processedCount++;
          checkCompletion();
        };
        reader.onerror = (e) => {
          console.error(\`读取图片文件失败: \${file.name}\`, e);
          addFile(fileInfo);
          if (onFileSelect) onFileSelect(fileInfo);
          showMessage('error', \`图片文件 \${file.name} 读取失败\`);
          processedCount++;
          checkCompletion();
        };
        reader.readAsDataURL(file);
      } else if (['pdf'].includes(ext)) {
        // PDF文件读取内容
        const reader = new FileReader();
        reader.onload = async (e) => {
          try {
            console.log(\`开始处理PDF文件: \${file.name}\`);
            const arrayBuffer = e.target?.result as ArrayBuffer;
            console.log(\`PDF文件大小: \${arrayBuffer.byteLength} 字节\`);
            
            const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
            console.log(\`PDF页数: \${pdf.numPages}\`);
            
            let text = '';
            for (let i = 1; i <= pdf.numPages; i++) {
              const page = await pdf.getPage(i);
              const textContent = await page.getTextContent();
              const pageText = textContent.items.map(item => (item as any).str).join(' ');
              text += pageText + '\\n\\n';
              console.log(\`第 \${i} 页文本长度: \${pageText.length} 字符\`);
            }
            
            console.log(\`成功读取PDF文件内容: \${file.name}, 总文本长度: \${text.length} 字符\`);
            addFile({ ...fileInfo, content: text });
            if (onFileSelect) onFileSelect(fileInfo, text);
          } catch (err) {
            console.error(\`读取PDF文件失败: \${file.name}\`, err);
            // 尝试使用备用方案
            try {
              console.log(\`尝试使用备用方案处理PDF: \${file.name}\`);
              // 这里可以添加 pdf-parse 等替代方案
              addFile(fileInfo);
              if (onFileSelect) onFileSelect(fileInfo);
              showMessage('error', \`PDF文件 \${file.name} 读取失败，无法提取文本\`);
            } catch (altErr) {
              console.error(\`备用方案也失败: \${file.name}\`, altErr);
              addFile(fileInfo);
              if (onFileSelect) onFileSelect(fileInfo);
              showMessage('error', \`PDF文件 \${file.name} 读取失败\`);
            }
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
        reader.readAsArrayBuffer(file);
      } else if (['docx'].includes(ext)) {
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
        reader.readAsArrayBuffer(file);
      } else if (['xlsx'].includes(ext)) {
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
        reader.readAsArrayBuffer(file);
      } else {
        // 其他二进制文件只传递文件信息，不读取内容
        console.log(\`添加二进制文件: \${file.name}\`);
        addFile(fileInfo);
        if (onFileSelect) onFileSelect(fileInfo);
        processedCount++;
        checkCompletion();
      }
    });

    // 检查是否所有文件都处理完成
    const checkCompletion = () => {
      if (processedCount === filesToProcess.length) {
        setIsLoading(false);
        showMessage('success', \`成功上传 \${filesToProcess.length} 个文件\`);
      }
    };
  };

  // 处理 Tauri 环境下的文件选择
  const handleTauriFileSelect = async () => {
    if (!tauriDialog || !tauriFs) {
      showMessage('error', 'Tauri 插件未加载，请重启应用');
      return;
    }

    try {
      setIsLoading(true);
      setErrorMessage('');
      setSuccessMessage('');

      const result = await tauriDialog.open({
        multiple: true,
        filters: [
          {
            name: 'All Files',
            extensions: ['*']
          },
          {
            name: 'Text Files',
            extensions: ['txt', 'md', 'csv', 'json', 'xml', 'html', 'js', 'ts', 'css']
          },
          {
            name: 'Images',
            extensions: ['jpg', 'jpeg', 'png', 'gif', 'bmp']
          },
          {
            name: 'Documents',
            extensions: ['pdf', 'doc', 'docx', 'xls', 'xlsx']
          }
        ]
      });

      if (result && Array.isArray(result) && result.length > 0) {
        let successCount = 0;
        
        for (const filePath of result) {
          try {
            // 手动实现basename函数
            const basename = (path: string) => {
              const parts = path.split(/[\\/]/);
              return parts[parts.length - 1];
            };
            
            // 手动实现extname函数
            const extname = (path: string) => {
              const lastDotIndex = path.lastIndexOf('.');
              return lastDotIndex !== -1 ? path.slice(lastDotIndex) : '';
            };
            
            // 获取文件信息
            const fileInfo: FileInfo = {
              name: basename(filePath),
              size: 0,
              type: 'file',
              path: filePath
            };

            // 根据文件类型读取内容，避免二进制文件出现乱码
            const ext = extname(filePath).toLowerCase();
            const textExtensions = ['.txt', '.md', '.csv', '.json', '.xml', '.html', '.js', '.ts', '.css', '.py', '.java', '.c', '.cpp', '.h', '.go', '.rb', '.php', '.sql'];
            
            if (textExtensions.includes(ext)) {
              // 文本文件读取内容
              const content = await tauriFs.readTextFile(filePath);
              console.log(\`成功读取文本文件内容: \${basename(filePath)}\`);
              addFile({ ...fileInfo, content });
              if (onFileSelect) onFileSelect(fileInfo, content);
              successCount++;
            } else if (['.jpg', '.jpeg', '.png', '.gif', '.bmp'].includes(ext)) {
              // 图片文件读取为Base64
              const binaryContent = await tauriFs.readFile(filePath);
              const base64Content = btoa(String.fromCharCode(...new Uint8Array(binaryContent)));
              const contentType = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 
                                ext === '.png' ? 'image/png' :
                                ext === '.gif' ? 'image/gif' : 'image/bmp';
              const content = \`data:\${contentType};base64,\${base64Content}\`;
              console.log(\`成功读取图片文件: \${basename(filePath)}\`);
              addFile({ ...fileInfo, content });
              if (onFileSelect) onFileSelect(fileInfo, content);
              successCount++;
            } else if (['.pdf'].includes(ext)) {
              // PDF文件读取内容
              try {
                console.log(\`开始处理PDF文件: \${basename(filePath)}\`);
                const binaryContent = await tauriFs.readFile(filePath);
                console.log(\`PDF文件大小: \${binaryContent.length} 字节\`);
                
                const arrayBuffer = binaryContent.buffer;
                const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
                console.log(\`PDF页数: \${pdf.numPages}\`);
                
                let text = '';
                for (let i = 1; i <= pdf.numPages; i++) {
                  const page = await pdf.getPage(i);
                  const textContent = await page.getTextContent();
                  const pageText = textContent.items.map(item => (item as any).str).join(' ');
                  text += pageText + '\\n\\n';
                  console.log(\`第 \${i} 页文本长度: \${pageText.length} 字符\`);
                }
                
                console.log(\`成功读取PDF文件内容: \${basename(filePath)}, 总文本长度: \${text.length} 字符\`);
                addFile({ ...fileInfo, content: text });
                if (onFileSelect) onFileSelect(fileInfo, text);
                successCount++;
              } catch (err) {
                console.error(\`读取PDF文件失败: \${basename(filePath)}\`, err);
                // 尝试使用备用方案
                try {
                  console.log(\`尝试使用备用方案处理PDF: \${basename(filePath)}\`);
                  // 这里可以添加 pdf-parse 等替代方案
                  addFile(fileInfo);
                  if (onFileSelect) onFileSelect(fileInfo);
                  showMessage('error', \`PDF文件 \${basename(filePath)} 读取失败，无法提取文本\`);
                } catch (altErr) {
                  console.error(\`备用方案也失败: \${basename(filePath)}\`, altErr);
                  addFile(fileInfo);
                  if (onFileSelect) onFileSelect(fileInfo);
                  showMessage('error', \`PDF文件 \${basename(filePath)} 读取失败\`);
                }
              }
            } else if (['.docx'].includes(ext)) {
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
              }
            } else if (['.xlsx'].includes(ext)) {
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
              }
            } else {
              // 其他二进制文件只传递文件信息，不读取内容
              console.log(\`添加二进制文件: \${basename(filePath)}\`);
              addFile(fileInfo);
              if (onFileSelect) onFileSelect(fileInfo);
              successCount++;
            }
          } catch (error) {
            console.error(\`读取文件失败: \${filePath}\`, error);
            // 手动实现basename函数
            const basename = (path: string) => {
              const parts = path.split(/[\\/]/);
              return parts[parts.length - 1];
            };
            const fileInfo: FileInfo = {
              name: basename(filePath),
              size: 0,
              type: 'file',
              path: filePath
            };
            addFile(fileInfo);
            if (onFileSelect) onFileSelect(fileInfo);
            showMessage('error', \`文件 \${basename(filePath)} 读取失败\`);
          }
        }
        
        setIsLoading(false);
        showMessage('success', \`成功上传 \${successCount} 个文件\`);
      } else {
        setIsLoading(false);
      }
    } catch (error) {
      setIsLoading(false);
      console.error('文件选择失败:', error);
      showMessage('error', '文件选择失败，请重试');
    }
  };

  // 统一的文件选择处理函数
  const handleFileSelect = () => {
    if (isTauriEnv) {
      handleTauriFileSelect();
    } else {
      // 确保文件输入框重置，以便可以再次选择文件
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      // 触发浏览器文件选择
      fileInputRef.current?.click();
    }
  };

  return (
    <div className={styles.fileUploadContainer}>
      <button 
        onClick={handleFileSelect} 
        className={styles.uploadButton}
        disabled={isLoading}
      >
        {isLoading ? '⏳ 上传中...' : '📎 上传文件'}
      </button>
      
      {/* 消息提示 */}
      {errorMessage && (
        <div className={styles.errorMessage}>
          ❌ {errorMessage}
        </div>
      )}
      
      {successMessage && (
        <div className={styles.successMessage}>
          ✅ {successMessage}
        </div>
      )}
      
      {/* 隐藏的文件输入（用于浏览器环境） */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        style={{ display: 'none' }}
        onChange={handleBrowserFileSelect}
        accept=".txt,.md,.csv,.json,.xml,.html,.js,.ts,.css,.jpg,.jpeg,.png,.gif,.bmp,.pdf,.doc,.docx,.xls,.xlsx"
      />
    </div>
  );
};

export default FileUpload;
`;
  
  fs.writeFileSync(filePath, newContent);
  log(`已更新文件: ${filePath}`, 'success');
  return true;
}

// 创建调试指南文档
function createDebugGuide() {
  const guideContent = `# PDF 预览修复指南

## 问题分析
PDF 文件预览失败的原因：
1. 使用了 CDN 上的 pdfjs-dist worker，导致 CORS 错误
2. "Setting up fake worker failed" 错误

## 修复方案
已修改代码使用本地 worker，避免网络依赖：

### 1. 使用本地 worker
在 FileUpload.tsx 中配置：
\`\`\`javascript
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.js', import.meta.url).toString();
\`\`\`

### 2. 添加 Vite 配置
在 vite.config.ts 中添加 nodePolyfills 插件，确保 Buffer 等 Node.js API 可用：
\`\`\`typescript
import { nodePolyfills } from 'vite-plugin-node-polyfills';

export default defineConfig({
  plugins: [
    react(),
    nodePolyfills()
  ]
});
\`\`\`

## 测试步骤
1. 执行 \`npm install\` 安装依赖
2. 执行 \`npm run tauri dev\` 启动应用
3. 上传 PDF 文件测试预览功能
4. 检查浏览器控制台是否有错误

## 常见问题及解决方案

### 问题: worker 加载失败
- 确保 pdfjs-dist 已正确安装
- 检查 vite.config.ts 配置是否正确

### 问题: Buffer is not defined
- 确保 vite-plugin-node-polyfills 已添加到 vite.config.ts

### 问题: 文本提取为空
- 尝试使用其他 PDF 文件测试
- 检查 PDF 文件是否加密或损坏

## 替代方案
如果 pdfjs-dist 仍然有问题，可以考虑使用 pdf-parse 库：
\`\`\`javascript
import pdf from 'pdf-parse';

const dataBuffer = new Uint8Array(arrayBuffer);
const data = await pdf(dataBuffer);
const text = data.text;
\`\`\`
`;
  
  const guidePath = path.join(__dirname, 'PDF_PREVIEW_FIX_GUIDE.md');
  fs.writeFileSync(guidePath, guideContent);
  log(`已创建修复指南: ${guidePath}`, 'success');
}

// 主函数
function main() {
  log('开始执行 PDF 预览修复脚本...');
  
  try {
    // 更新 package.json 添加依赖
    updatePackageJson();
    
    // 修改 vite.config.ts
    modifyViteConfig();
    
    // 修改 FileUpload.tsx
    modifyFileUpload();
    
    // 创建修复指南
    createDebugGuide();
    
    log('脚本执行完成！', 'success');
    log('请执行以下命令安装新依赖并测试:', 'info');
    log('npm install', 'info');
    log('npm run tauri dev', 'info');
    log('修复指南已创建: PDF_PREVIEW_FIX_GUIDE.md', 'info');
    
  } catch (error) {
    log(`脚本执行失败: ${error.message}`, 'error');
    process.exit(1);
  }
}

// 执行脚本
main();
