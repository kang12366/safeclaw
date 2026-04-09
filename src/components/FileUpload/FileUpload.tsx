import React, { useRef, useState } from 'react';
import { FileInfo } from '../../types';
import { useChat } from '../../contexts/ChatContext';
import * as pdfjsLib from 'pdfjs-dist';
import mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import styles from './FileUpload.module.css';

// 配置 pdfjs-dist 使用本地 worker（通过 import.meta.url 动态获取）
pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

interface FileUploadProps {
  onFileSelect?: (fileInfo: FileInfo, content?: string) => void;
}

// 检查是否在 Tauri 环境中运行
const isTauriEnv = typeof window !== 'undefined' && 
  (window.__TAURI__ !== undefined || window.__TAURI_INTERNALS__ !== undefined);

// 动态导入 Tauri 插件（仅在 Tauri 环境中）
let tauriDialog: any = null;
let tauriFs: any = null;

// 预加载 Tauri 插件
const preloadTauriPlugins = async () => {
  if (isTauriEnv) {
    console.log('=== 开始预加载 Tauri 插件 ===');
    try {
      console.log('加载 @tauri-apps/plugin-dialog...');
      const { open } = await import('@tauri-apps/plugin-dialog');
      tauriDialog = { open };
      console.log('dialog 插件加载成功');
      
      console.log('加载 @tauri-apps/plugin-fs...');
      const { readFile, readTextFile } = await import('@tauri-apps/plugin-fs');
      tauriFs = { readFile, readTextFile };
      console.log('fs 插件加载成功');
      
      console.log('=== Tauri 插件预加载完成 ===');
    } catch (error) {
      console.error('=== Tauri 插件预加载失败 ===');
      console.error('错误:', error);
    }
  }
};

// 在模块加载时就开始预加载
if (isTauriEnv) {
  preloadTauriPlugins();
}

const FileUpload: React.FC<FileUploadProps> = ({ onFileSelect }) => {
  const isProcessing = useRef(false);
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

  // 压缩图片函数
  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      
      img.onload = () => {
        // 设置最大尺寸
        const maxSize = 1024;
        let width = img.width;
        let height = img.height;
        
        // 按比例缩放
        if (width > maxSize || height > maxSize) {
          const ratio = Math.min(maxSize / width, maxSize / height);
          width *= ratio;
          height *= ratio;
        }
        
        canvas.width = width;
        canvas.height = height;
        
        // 绘制并压缩
        ctx!.drawImage(img, 0, 0, width, height);
        const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.8);
        resolve(compressedDataUrl);
      };
      
      img.onerror = () => {
        reject(new Error('图片加载失败'));
      };
      
      img.src = URL.createObjectURL(file);
    });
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
          console.log(`成功读取文本文件内容: ${file.name}`);
          addFile({ ...fileInfo, content });
          if (onFileSelect) onFileSelect(fileInfo, content);
          processedCount++;
          checkCompletion();
        };
        reader.onerror = (e) => {
          console.error(`读取文本文件失败: ${file.name}`, e);
          addFile(fileInfo);
          if (onFileSelect) onFileSelect(fileInfo);
          showMessage('error', `文件 ${file.name} 读取失败`);
          processedCount++;
          checkCompletion();
        };
        reader.readAsText(file);
      } else if (['jpg', 'jpeg', 'png', 'gif', 'bmp'].includes(ext)) {
        // 图片文件读取并压缩
        compressImage(file).then(content => {
          console.log(`成功读取并压缩图片文件: ${file.name}`);
          addFile({ ...fileInfo, content });
          if (onFileSelect) onFileSelect(fileInfo, content);
          processedCount++;
          checkCompletion();
        }).catch(error => {
          console.error(`读取图片文件失败: ${file.name}`, error);
          addFile(fileInfo);
          if (onFileSelect) onFileSelect(fileInfo);
          showMessage('error', `图片文件 ${file.name} 读取失败`);
          processedCount++;
          checkCompletion();
        });
      } else if (['pdf'].includes(ext)) {
        // PDF文件读取内容
        const reader = new FileReader();
        reader.onload = async (e) => {
          try {
            console.log(`开始处理PDF文件: ${file.name}`);
            const arrayBuffer = e.target?.result as ArrayBuffer;
            console.log(`PDF文件大小: ${arrayBuffer.byteLength} 字节`);
            
            const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
            console.log(`PDF页数: ${pdf.numPages}`);
            
            let text = '';
            for (let i = 1; i <= pdf.numPages; i++) {
              const page = await pdf.getPage(i);
              const textContent = await page.getTextContent();
              const pageText = textContent.items.map(item => (item as any).str).join(' ');
              text += pageText + '\n\n';
              console.log(`第 ${i} 页文本长度: ${pageText.length} 字符`);
            }
            
            console.log(`成功读取PDF文件内容: ${file.name}, 总文本长度: ${text.length} 字符`);
            addFile({ ...fileInfo, content: text });
            if (onFileSelect) onFileSelect(fileInfo, text);
          } catch (err) {
            console.error(`读取PDF文件失败: ${file.name}`, err);
            // 尝试使用备用方案
            try {
              console.log(`尝试使用备用方案处理PDF: ${file.name}`);
              // 这里可以添加 pdf-parse 等替代方案
              addFile(fileInfo);
              if (onFileSelect) onFileSelect(fileInfo);
              showMessage('error', `PDF文件 ${file.name} 读取失败，无法提取文本`);
            } catch (altErr) {
              console.error(`备用方案也失败: ${file.name}`, altErr);
              addFile(fileInfo);
              if (onFileSelect) onFileSelect(fileInfo);
              showMessage('error', `PDF文件 ${file.name} 读取失败`);
            }
          } finally {
            processedCount++;
            checkCompletion();
          }
        };
        reader.onerror = (e) => {
          console.error(`读取PDF文件失败: ${file.name}`, e);
          addFile(fileInfo);
          if (onFileSelect) onFileSelect(fileInfo);
          showMessage('error', `PDF文件 ${file.name} 读取失败`);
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
            console.log(`成功读取DOCX文件内容: ${file.name}`);
            addFile({ ...fileInfo, content: result.value });
            if (onFileSelect) onFileSelect(fileInfo, result.value);
          } catch (err) {
            console.error(`读取DOCX文件失败: ${file.name}`, err);
            addFile(fileInfo);
            if (onFileSelect) onFileSelect(fileInfo);
            showMessage('error', `DOCX文件 ${file.name} 读取失败`);
          } finally {
            processedCount++;
            checkCompletion();
          }
        };
        reader.onerror = (e) => {
          console.error(`读取DOCX文件失败: ${file.name}`, e);
          addFile(fileInfo);
          if (onFileSelect) onFileSelect(fileInfo);
          showMessage('error', `DOCX文件 ${file.name} 读取失败`);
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
              text += `=== 工作表: ${sheetName} ===\n${csv}\n\n`;
            });
            
            console.log(`成功读取XLSX文件内容: ${file.name}`);
            addFile({ ...fileInfo, content: text });
            if (onFileSelect) onFileSelect(fileInfo, text);
          } catch (err) {
            console.error(`读取XLSX文件失败: ${file.name}`, err);
            addFile(fileInfo);
            if (onFileSelect) onFileSelect(fileInfo);
            showMessage('error', `XLSX文件 ${file.name} 读取失败`);
          } finally {
            processedCount++;
            checkCompletion();
          }
        };
        reader.onerror = (e) => {
          console.error(`读取XLSX文件失败: ${file.name}`, e);
          addFile(fileInfo);
          if (onFileSelect) onFileSelect(fileInfo);
          showMessage('error', `XLSX文件 ${file.name} 读取失败`);
          processedCount++;
          checkCompletion();
        };
        reader.readAsArrayBuffer(file);
      } else {
        // 其他二进制文件只传递文件信息，不读取内容
        console.log(`添加二进制文件: ${file.name}`);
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
        showMessage('success', `成功上传 ${filesToProcess.length} 个文件`);
      }
    };
  };

  // 处理 Tauri 环境下的文件选择
  const handleTauriFileSelect = async () => {
    console.log('=== 开始 Tauri 文件选择 ===');
    console.log('tauriDialog:', tauriDialog);
    console.log('tauriFs:', tauriFs);
    
    // 确保 Tauri 插件已加载
    if (!tauriDialog || !tauriFs) {
      console.log('插件未加载，尝试重新加载');
      showMessage('error', '🔧 正在加载 Tauri 插件，请稍后重试');
      // 尝试重新加载插件
      try {
        console.log('开始动态导入 @tauri-apps/plugin-dialog...');
        const { open } = await import('@tauri-apps/plugin-dialog');
        tauriDialog = { open };
        console.log('dialog 插件重新加载成功');
        
        console.log('开始动态导入 @tauri-apps/plugin-fs...');
        const { readFile, readTextFile } = await import('@tauri-apps/plugin-fs');
        tauriFs = { readFile, readTextFile };
        console.log('fs 插件重新加载成功');
        
        console.log('插件加载成功');
        showMessage('success', '✅ 插件加载成功，请再次点击上传');
        return;
      } catch (error) {
        console.error('=== 重新加载 Tauri 插件失败 ===');
        console.error('错误:', error);
        if (error instanceof Error) {
          console.error('错误信息:', error.message);
          console.error('错误堆栈:', error.stack);
        }
        showMessage('error', '❌ 插件加载失败，请重启应用');
        return;
      }
    }
    
    console.log('插件已加载，继续执行');
    console.log('tauriDialog.open:', tauriDialog.open);
    console.log('tauriFs.readFile:', tauriFs.readFile);

    try {
      setIsLoading(true);
      setErrorMessage('');
      setSuccessMessage('');

      console.log('准备打开文件选择对话框...');
      console.log('调用 tauriDialog.open()');
      console.log('tauriDialog:', tauriDialog);
      console.log('tauriDialog.open:', tauriDialog.open);
      
      let result;
      try {
        result = await tauriDialog.open({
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
        console.log('文件选择对话框返回结果:', result);
        console.log('结果类型:', typeof result);
        console.log('是否为数组:', Array.isArray(result));
        if (result) {
          console.log('结果长度:', Array.isArray(result) ? result.length : 1);
        }
      } catch (error) {
        console.error('文件选择对话框调用失败:', error);
        showMessage('error', '❌ 文件选择对话框打开失败');
        setIsLoading(false);
        return;
      }

      if (result && Array.isArray(result) && result.length > 0) {
        let successCount = 0;
        
        for (const filePath of result) {
          try {
            // 手动实现basename函数
            const basename = (path: string) => {
              const parts = path.split(/[\/]/);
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
              size: 0, // 稍后会更新实际大小
              type: 'file',
              path: filePath
            };

            // 根据文件类型读取内容，避免二进制文件出现乱码
            const ext = extname(filePath).toLowerCase();
            const textExtensions = ['.txt', '.md', '.csv', '.json', '.xml', '.html', '.js', '.ts', '.css', '.py', '.java', '.c', '.cpp', '.h', '.go', '.rb', '.php', '.sql'];
            
            if (textExtensions.includes(ext)) {
              // 文本文件读取内容
              const content = await tauriFs.readTextFile(filePath);
              console.log(`成功读取文本文件内容: ${basename(filePath)}`);
              // 更新文件大小
              fileInfo.size = content.length;
              addFile({ ...fileInfo, content });
              if (onFileSelect) onFileSelect(fileInfo, content);
              successCount++;
            } else if (['.jpg', '.jpeg', '.png', '.gif', '.bmp'].includes(ext)) {
              // 图片文件读取为Base64
              try {
                console.log(`=== 开始读取图片文件 ===`);
                console.log(`文件名: ${basename(filePath)}`);
                console.log(`文件路径: ${filePath}`);
                console.log(`文件扩展名: ${ext}`);
                
                console.log('直接传递文件路径，不进行Base64转换');
                
                // 不读取文件内容，直接传递文件路径
                // 这样可以避免前端的栈溢出问题
                console.log(`文件路径: ${filePath}`);
                
                // 获取文件大小
                try {
                    // 使用 stat 命令获取文件大小
                    const { stat } = await import('@tauri-apps/plugin-fs');
                    const fileStats = await stat(filePath);
                    fileInfo.size = fileStats.size;
                    console.log(`文件大小: ${fileStats.size} 字节`);
                } catch (error) {
                    console.error('获取文件大小失败:', error);
                    fileInfo.size = 0;
                }
                
                // 直接使用文件路径作为内容，后端会读取文件
                const content = filePath;
                
                console.log(`成功读取图片文件: ${basename(filePath)}`);
                console.log('调用 addFile...');
                // 创建包含正确大小和内容的文件信息对象
                const updatedFileInfo = {
                  ...fileInfo,
                  size: fileInfo.size,
                  content
                };
                console.log('准备添加的文件信息:', {
                  name: updatedFileInfo.name,
                  size: updatedFileInfo.size,
                  contentLength: updatedFileInfo.content ? updatedFileInfo.content.length : 0
                });
                addFile(updatedFileInfo);
                if (onFileSelect) onFileSelect(updatedFileInfo, content);
                successCount++;
                console.log(`successCount: ${successCount}`);
              } catch (err) {
                console.error(`=== 读取图片文件失败 ===`);
                console.error(`文件名: ${basename(filePath)}`);
                console.error(`错误:`, err);
                if (err instanceof Error) {
                  console.error(`错误信息: ${err.message}`);
                  console.error(`错误堆栈: ${err.stack}`);
                }
                addFile(fileInfo);
                if (onFileSelect) onFileSelect(fileInfo);
                showMessage('error', `图片文件 ${basename(filePath)} 读取失败: ${err instanceof Error ? err.message : '未知错误'}`);
              }
            } else if (['.pdf'].includes(ext)) {
              // PDF文件直接传递文件路径
              try {
                console.log(`开始处理PDF文件: ${basename(filePath)}`);
                
                // 获取文件大小
                try {
                    const { stat } = await import('@tauri-apps/plugin-fs');
                    const fileStats = await stat(filePath);
                    fileInfo.size = fileStats.size;
                    console.log(`文件大小: ${fileStats.size} 字节`);
                } catch (error) {
                    console.error('获取文件大小失败:', error);
                    fileInfo.size = 0;
                }
                
                // 直接使用文件路径作为内容
                const content = filePath;
                
                console.log(`成功添加PDF文件: ${basename(filePath)}`);
                addFile({ ...fileInfo, content });
                if (onFileSelect) onFileSelect(fileInfo, content);
                successCount++;
              } catch (err) {
                console.error(`读取PDF文件失败: ${basename(filePath)}`, err);
                addFile(fileInfo);
                if (onFileSelect) onFileSelect(fileInfo);
                showMessage('error', `PDF文件 ${basename(filePath)} 读取失败`);
              }
            } else if (['.docx'].includes(ext)) {
              // DOCX文件直接传递文件路径
              try {
                console.log(`开始处理DOCX文件: ${basename(filePath)}`);
                
                // 获取文件大小
                try {
                    const { stat } = await import('@tauri-apps/plugin-fs');
                    const fileStats = await stat(filePath);
                    fileInfo.size = fileStats.size;
                    console.log(`文件大小: ${fileStats.size} 字节`);
                } catch (error) {
                    console.error('获取文件大小失败:', error);
                    fileInfo.size = 0;
                }
                
                // 直接使用文件路径作为内容
                const content = filePath;
                
                console.log(`成功添加DOCX文件: ${basename(filePath)}`);
                addFile({ ...fileInfo, content });
                if (onFileSelect) onFileSelect(fileInfo, content);
                successCount++;
              } catch (err) {
                console.error(`读取DOCX文件失败: ${basename(filePath)}`, err);
                addFile(fileInfo);
                if (onFileSelect) onFileSelect(fileInfo);
                showMessage('error', `DOCX文件 ${basename(filePath)} 读取失败`);
              }
            } else if (['.xlsx'].includes(ext)) {
              // XLSX文件读取前几行预览内容
              try {
                console.log(`开始处理XLSX文件: ${basename(filePath)}`);
                
                // 获取文件大小
                try {
                    const { stat } = await import('@tauri-apps/plugin-fs');
                    const fileStats = await stat(filePath);
                    fileInfo.size = fileStats.size;
                    console.log(`文件大小: ${fileStats.size} 字节`);
                } catch (error) {
                    console.error('获取文件大小失败:', error);
                    fileInfo.size = 0;
                }
                
                // 使用 Python 读取 Excel 文件的前几行作为预览
                try {
                    const { invoke } = await import('@tauri-apps/api/core');
                    const preview = await invoke('preview_excel', { 
                        filePath: filePath,
                        maxRows: 10
                    });
                    const content = `文件路径: ${filePath}\n\n文件预览:\n${preview}`;
                    console.log(`成功添加XLSX文件: ${basename(filePath)}，预览内容已生成`);
                    addFile({ ...fileInfo, content });
                    if (onFileSelect) onFileSelect(fileInfo, content);
                    successCount++;
                } catch (previewError) {
                    console.error('预览Excel文件失败:', previewError);
                    // 失败时回退到只使用路径
                    const content = filePath;
                    addFile({ ...fileInfo, content });
                    if (onFileSelect) onFileSelect(fileInfo, content);
                    successCount++;
                }
              } catch (err) {
                console.error(`读取XLSX文件失败: ${basename(filePath)}`, err);
                addFile(fileInfo);
                if (onFileSelect) onFileSelect(fileInfo);
                showMessage('error', `XLSX文件 ${basename(filePath)} 读取失败`);
              }
            } else {
              // 其他二进制文件直接传递文件路径
              try {
                console.log(`开始处理其他文件: ${basename(filePath)}`);
                
                // 获取文件大小
                try {
                    const { stat } = await import('@tauri-apps/plugin-fs');
                    const fileStats = await stat(filePath);
                    fileInfo.size = fileStats.size;
                    console.log(`文件大小: ${fileStats.size} 字节`);
                } catch (error) {
                    console.error('获取文件大小失败:', error);
                    fileInfo.size = 0;
                }
                
                // 直接使用文件路径作为内容
                const content = filePath;
                
                console.log(`成功添加文件: ${basename(filePath)}`);
                addFile({ ...fileInfo, content });
                if (onFileSelect) onFileSelect(fileInfo, content);
                successCount++;
              } catch (err) {
                console.error(`读取文件失败: ${basename(filePath)}`, err);
                addFile(fileInfo);
                if (onFileSelect) onFileSelect(fileInfo);
                showMessage('error', `文件 ${basename(filePath)} 读取失败`);
              }
            }
          } catch (error) {
            console.error(`读取文件失败: ${filePath}`, error);
            // 手动实现basename函数
            const basename = (path: string) => {
              const parts = path.split(/[\/]/);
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
            showMessage('error', `文件 ${basename(filePath)} 读取失败`);
          }
        }
        
        setIsLoading(false);
        showMessage('success', `成功上传 ${successCount} 个文件`);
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
    // 防止并发文件选择
    if (isProcessing.current) {
      console.log('文件处理中，请稍后再试');
      return;
    }
    isProcessing.current = true;
    console.log('=== 开始文件选择 ===');
    console.log('Tauri环境:', isTauriEnv);
    console.log('tauriDialog:', tauriDialog);
    console.log('tauriFs:', tauriFs);
    
    if (isTauriEnv) {
      console.log('调用 handleTauriFileSelect');
      handleTauriFileSelect();
    } else {
      console.log('调用浏览器文件选择');
      // 确保文件输入框重置，以便可以再次选择文件
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      // 触发浏览器文件选择
      fileInputRef.current?.click();
    
    // 延迟重置文件输入，避免过早触发
    setTimeout(() => {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      isProcessing.current = false;
    }, 100);
    }
    
    // 重置处理标志
    setTimeout(() => {
      isProcessing.current = false;
    }, 100);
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
