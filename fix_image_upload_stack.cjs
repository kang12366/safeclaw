const fs = require('fs');
const path = require('path');

// 项目根目录
const projectRoot = process.cwd();

// 文件路径
const fileUploadPath = path.join(projectRoot, 'src', 'components', 'FileUpload', 'FileUpload.tsx');
const chatContextPath = path.join(projectRoot, 'src', 'contexts', 'ChatContext.tsx');

// 日志函数
function log(message, type = 'info') {
    const timestamp = new Date().toISOString();
    const prefix = type === 'error' ? '[ERROR]' : type === 'warning' ? '[WARNING]' : '[INFO]';
    console.log(`${timestamp} ${prefix} ${message}`);
}

// 备份文件
function backupFile(filePath) {
    if (fs.existsSync(filePath)) {
        const backupPath = `${filePath}.bak.${Date.now()}`;
        fs.copyFileSync(filePath, backupPath);
        log(`已备份文件: ${filePath} -> ${backupPath}`);
        return backupPath;
    }
    return null;
}

// 修改 FileUpload.tsx
function fixFileUpload() {
    log('开始修改 FileUpload.tsx...');
    
    if (!fs.existsSync(fileUploadPath)) {
        log('FileUpload.tsx 文件不存在', 'error');
        return false;
    }
    
    // 备份文件
    backupFile(fileUploadPath);
    
    let content = fs.readFileSync(fileUploadPath, 'utf8');
    
    // 1. 添加 useRef 导入
    if (!content.includes('useRef')) {
        content = content.replace(
            /import React, \{ ([^}]+) \} from 'react';/,
            (match, imports) => {
                const importArray = imports.split(',').map(i => i.trim());
                if (!importArray.includes('useRef')) {
                    importArray.push('useRef');
                }
                return `import React, { ${importArray.join(', ')} } from 'react';`;
            }
        );
        log('已添加 useRef 导入');
    }
    
    // 2. 添加 isProcessing 标志
    if (!content.includes('isProcessing')) {
        content = content.replace(
            /const FileUpload: React\.FC<FileUploadProps> = \(\{ onFileSelect \}\) => \{/,
            match => {
                return `${match}\n  const isProcessing = useRef(false);`;
            }
        );
        log('已添加 isProcessing 标志');
    }
    
    // 3. 修改 handleFileSelect 函数，添加并发控制
    content = content.replace(
        /const handleFileSelect = \(\) => \{[\s\S]+?\};/,
        (match) => {
            if (!match.includes('isProcessing.current')) {
                return match.replace(
                    /const handleFileSelect = \(\) => \{/,
                    `const handleFileSelect = () => {\n    // 防止并发文件选择\n    if (isProcessing.current) {\n      console.log('文件处理中，请稍后再试');\n      return;\n    }\n    isProcessing.current = true;`
                ).replace(
                    /fileInputRef\.current\?.click\(\);/,
                    `fileInputRef.current?.click();\n    \n    // 延迟重置文件输入，避免过早触发\n    setTimeout(() => {\n      if (fileInputRef.current) {\n        fileInputRef.current.value = '';\n      }\n      isProcessing.current = false;\n    }, 100);`
                ).replace(
                    /}\s*\};$/,
                    `}\n    \n    // 重置处理标志\n    setTimeout(() => {\n      isProcessing.current = false;\n    }, 100);\n  };`
                );
            }
            return match;
        }
    );
    log('已添加并发控制');
    
    // 4. 添加图片压缩函数
    if (!content.includes('compressImage')) {
        content = content.replace(
            /const isDocFile = \(\): boolean => \{[\s\S]+?\};/,
            (match) => {
                return `${match}\n\n  // 压缩图片函数\n  const compressImage = (file: File): Promise<string> => {\n    return new Promise((resolve, reject) => {\n      const canvas = document.createElement('canvas');\n      const ctx = canvas.getContext('2d');\n      const img = new Image();\n      \n      img.onload = () => {\n        // 设置最大尺寸\n        const maxSize = 1024;\n        let width = img.width;\n        let height = img.height;\n        \n        // 按比例缩放\n        if (width > maxSize || height > maxSize) {\n          const ratio = Math.min(maxSize / width, maxSize / height);\n          width *= ratio;\n          height *= ratio;\n        }\n        \n        canvas.width = width;\n        canvas.height = height;\n        \n        // 绘制并压缩\n        ctx!.drawImage(img, 0, 0, width, height);\n        const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.8);\n        resolve(compressedDataUrl);\n      };\n      \n      img.onerror = () => {\n        reject(new Error('图片加载失败'));\n      };\n      \n      img.src = URL.createObjectURL(file);\n    });\n  };`;
            }
        );
        log('已添加图片压缩函数');
    }
    
    // 5. 修改浏览器环境下的图片处理，添加压缩
    content = content.replace(
        /} else if \(\['jpg', 'jpeg', 'png', 'gif', 'bmp'\]\.includes\(ext\)\) \{[\s\S]+?reader\.readAsDataURL\(file\);[\s\S]+?\}/,
        (match) => {
            if (!match.includes('compressImage')) {
                return `} else if (['jpg', 'jpeg', 'png', 'gif', 'bmp'].includes(ext)) {\n        // 图片文件读取并压缩\n        compressImage(file).then(content => {\n          console.log(\`成功读取并压缩图片文件: \${file.name}\`);\n          addFile({ ...fileInfo, content });\n          if (onFileSelect) onFileSelect(fileInfo, content);\n          processedCount++;\n          checkCompletion();\n        }).catch(error => {\n          console.error(\`读取图片文件失败: \${file.name}\`, error);\n          addFile(fileInfo);\n          if (onFileSelect) onFileSelect(fileInfo);\n          showMessage('error', \`图片文件 \${file.name} 读取失败\`);\n          processedCount++;\n          checkCompletion();\n        });`;
            }
            return match;
        }
    );
    log('已添加图片压缩处理');
    
    // 写入修改后的内容
    fs.writeFileSync(fileUploadPath, content);
    log('FileUpload.tsx 修改完成');
    return true;
}

// 修改 ChatContext.tsx
function fixChatContext() {
    log('开始修改 ChatContext.tsx...');
    
    if (!fs.existsSync(chatContextPath)) {
        log('ChatContext.tsx 文件不存在', 'error');
        return false;
    }
    
    // 备份文件
    backupFile(chatContextPath);
    
    let content = fs.readFileSync(chatContextPath, 'utf8');
    
    // 1. 添加 useCallback 导入
    if (!content.includes('useCallback')) {
        content = content.replace(
            /import React, \{ ([^}]+) \} from 'react';/,
            (match, imports) => {
                const importArray = imports.split(',').map(i => i.trim());
                if (!importArray.includes('useCallback')) {
                    importArray.push('useCallback');
                }
                return `import React, { ${importArray.join(', ')} } from 'react';`;
            }
        );
        log('已添加 useCallback 导入');
    }
    
    // 2. 修改 addFile 函数，使用 useCallback 包裹
    content = content.replace(
        /const addFile = \(file: FileInfo\) => \{[\s\S]+?\};/,
        (match) => {
            if (!match.includes('useCallback')) {
                return `const addFile = useCallback((file: FileInfo) => {\n    // 检查是否已存在相同文件\n    setSelectedFiles(prev => {\n      const exists = prev.some(existing => \n        existing.name === file.name && existing.size === file.size\n      );\n      if (exists) {\n        console.log(\`文件已存在: \${file.name}\`);\n        return prev;\n      }\n      return [...prev, file];\n    });\n  }, []);`;
            }
            return match;
        }
    );
    log('已修改 addFile 函数，添加去重逻辑');
    
    // 写入修改后的内容
    fs.writeFileSync(chatContextPath, content);
    log('ChatContext.tsx 修改完成');
    return true;
}

// 主函数
function main() {
    log('开始修复文件上传栈溢出问题...');
    
    let success = true;
    
    // 修改 FileUpload.tsx
    if (!fixFileUpload()) {
        success = false;
    }
    
    // 修改 ChatContext.tsx
    if (!fixChatContext()) {
        success = false;
    }
    
    log('\n修复完成！');
    log('请重启应用并测试图片上传功能。');
    log('修复内容：');
    log('1. 添加了并发控制，防止重复上传');
    log('2. 添加了图片压缩功能，限制最大尺寸为1024px');
    log('3. 修改了文件输入重置逻辑，避免过早触发');
    log('4. 添加了文件去重功能，避免重复添加');
    log('5. 使用 useCallback 优化 addFile 函数');
}

// 运行脚本
if (require.main === module) {
    main();
}

module.exports = {
    fixFileUpload,
    fixChatContext,
    main
};
