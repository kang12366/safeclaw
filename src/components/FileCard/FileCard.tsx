import React, { useState } from 'react';
import { FileInfo } from '../../types';
import styles from './FileCard.module.css';

// 检查是否在 Tauri 环境中运行
const isTauriEnv = typeof window !== 'undefined' && 
  (window.__TAURI__ !== undefined || window.__TAURI_INTERNALS__ !== undefined);

// 动态导入 Tauri 插件
let tauriFs: any = null;

// 预加载 Tauri 插件
const preloadTauriPlugins = async () => {
  if (isTauriEnv) {
    try {
      const { readFile } = await import('@tauri-apps/plugin-fs');
      tauriFs = { readFile };
    } catch (error) {
      console.error('加载 Tauri fs 插件失败:', error);
    }
  }
};

// 在模块加载时就开始预加载
if (isTauriEnv) {
  preloadTauriPlugins();
}

interface FileCardProps {
  fileInfo: FileInfo;
}

const FileCard: React.FC<FileCardProps> = ({ fileInfo }) => {
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);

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

  // 读取图片文件并转换为Base64
  const loadImageAsBase64 = async () => {
    if (!isTauriEnv || !tauriFs || !isImageFile()) {
      return;
    }

    try {
      // 在Tauri环境下，fileInfo.content是文件路径
      const filePath = fileInfo.content;
      if (!filePath) return;

      console.log(`读取图片文件: ${filePath}`);

      // 读取文件内容并转换为 Base64
      const fileData = await tauriFs.readFile(filePath);
      const uint8Array = new Uint8Array(fileData);
      const binaryString = Array.from(uint8Array).map(byte => String.fromCharCode(byte)).join('');
      const base64 = btoa(binaryString);

      // 根据文件扩展名确定 MIME 类型
      const ext = fileInfo.name.split('.').pop()?.toLowerCase() || 'png';
      const mimeType = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' :
                       ext === 'png' ? 'image/png' :
                       ext === 'gif' ? 'image/gif' :
                       ext === 'bmp' ? 'image/bmp' : 'image/png';

      const dataUrl = `data:${mimeType};base64,${base64}`;
      console.log('Base64 数据 URL 长度:', dataUrl.length);

      setImageBase64(dataUrl);
    } catch (error) {
      console.error('读取图片文件失败:', error);
      setPreviewError('图片读取失败: ' + (error instanceof Error ? error.message : String(error)));
    }
  };

  const handlePreviewOpen = async () => {
    setIsLoading(true);
    setPreviewError(null);
    setImageBase64(null);
    
    // 如果是Tauri环境下的图片文件，加载Base64
    if (isTauriEnv && isImageFile()) {
      await loadImageAsBase64();
    }
    
    setIsLoading(false);
    setIsPreviewOpen(true);
  };

  const handlePreviewClose = () => {
    setIsPreviewOpen(false);
    setIsLoading(false);
    setPreviewError(null);
  };

  return (
    <>
      <div className={styles.fileCard} onClick={handlePreviewOpen}>
        <div className={styles.fileIcon}>{getFileIcon()}</div>
        <div className={styles.fileInfo}>
          <div className={styles.fileName}>{fileInfo.name}</div>
          <div className={styles.fileSize}>{formatFileSize(fileInfo.size)}</div>
        </div>
        <div className={styles.previewButton}>👁️</div>
      </div>

      {isPreviewOpen && (
        <div className={styles.modalOverlay} onClick={handlePreviewClose}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <button className={styles.closeButton} onClick={handlePreviewClose}>✕</button>
            <h3>文件预览: {fileInfo.name}</h3>
            
            {isLoading && (
              <div className={styles.loadingPreview}>
                <p>加载中...</p>
              </div>
            )}
            
            {!isLoading && previewError && (
              <div className={styles.errorPreview}>
                <p>{previewError}</p>
              </div>
            )}
            
            {!isLoading && !previewError && isImageFile() && (
              <div className={styles.imagePreview}>
                <img src={isTauriEnv ? imageBase64 || '' : fileInfo.content} alt={fileInfo.name} />
              </div>
            )}
            
            {!isLoading && !previewError && (isTextFile() || isDocFile()) && fileInfo.content && (
              <div className={styles.textPreview}>
                <pre>{fileInfo.content}</pre>
              </div>
            )}
            
            {!isLoading && !previewError && ((!isTextFile() && !isImageFile() && !isDocFile()) || !fileInfo.content) ? (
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
