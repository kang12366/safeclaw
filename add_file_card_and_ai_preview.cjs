const fs = require('fs');
const path = require('path');

// 日志函数
function log(message) {
  console.log(`[INFO] ${message}`);
}

function error(message) {
  console.error(`[ERROR] ${message}`);
}

// 备份文件函数
function backupFile(filePath) {
  try {
    if (fs.existsSync(filePath)) {
      const backupPath = `${filePath}.backup`;
      fs.copyFileSync(filePath, backupPath);
      log(`已备份文件: ${filePath} -> ${backupPath}`);
    }
  } catch (err) {
    error(`备份文件失败: ${filePath} - ${err.message}`);
  }
}

// 创建目录函数
function ensureDirectory(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
    log(`创建目录: ${dirPath}`);
  }
}

// 更新 types/index.ts
function updateTypes() {
  const typesPath = path.join(__dirname, 'src', 'types', 'index.ts');
  
  try {
    let content = fs.readFileSync(typesPath, 'utf8');
    
    // 更新 Message 接口，添加 file 类型
    const updatedContent = content.replace(
      /type:\s*'user'\s*\|\s*'assistant';/,
      "type: 'user' | 'assistant' | 'file';"
    );
    
    fs.writeFileSync(typesPath, updatedContent);
    log('更新 types/index.ts: 添加 file 消息类型');
  } catch (err) {
    error(`更新 types/index.ts 失败: ${err.message}`);
  }
}

// 创建 FileCard 组件
function createFileCardComponent() {
  const componentDir = path.join(__dirname, 'src', 'components', 'FileCard');
  ensureDirectory(componentDir);
  
  // 创建 FileCard.tsx
  const fileCardContent = `import React, { useState } from 'react';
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
            
            {isTextFile() && fileInfo.content && (
              <div className={styles.textPreview}>
                <pre>{fileInfo.content}</pre>
              </div>
            )}
            
            {!isTextFile() && !isImageFile() && (
              <div className={styles.noPreview}>
                <p>无法预览此类型的文件</p>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default FileCard;
`;

  // 创建 FileCard.module.css
  const cssContent = `.fileCard {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  background: #f8f9fa;
  border: 1px solid #e9ecef;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
  margin-bottom: 8px;
}

.fileCard:hover {
  background: #e9ecef;
  border-color: #adb5bd;
}

.fileIcon {
  font-size: 24px;
  margin-right: 12px;
}

.fileInfo {
  flex: 1;
}

.fileName {
  font-weight: 500;
  color: #212529;
  margin-bottom: 4px;
}

.fileSize {
  font-size: 12px;
  color: #6c757d;
}

.previewButton {
  font-size: 16px;
  color: #6c757d;
  transition: color 0.2s ease;
}

.fileCard:hover .previewButton {
  color: #007bff;
}

.modalOverlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modalContent {
  background: white;
  border-radius: 8px;
  padding: 24px;
  max-width: 80%;
  max-height: 80%;
  overflow: auto;
  position: relative;
}

.closeButton {
  position: absolute;
  top: 12px;
  right: 12px;
  background: none;
  border: none;
  font-size: 20px;
  cursor: pointer;
  color: #6c757d;
}

.closeButton:hover {
  color: #212529;
}

.imagePreview {
  margin-top: 16px;
  text-align: center;
}

.imagePreview img {
  max-width: 100%;
  max-height: 60vh;
  border-radius: 4px;
}

.textPreview {
  margin-top: 16px;
  max-height: 60vh;
  overflow: auto;
}

.textPreview pre {
  background: #f8f9fa;
  padding: 16px;
  border-radius: 4px;
  font-family: 'Courier New', monospace;
  font-size: 14px;
  line-height: 1.5;
  white-space: pre-wrap;
  word-wrap: break-word;
}

.noPreview {
  margin-top: 16px;
  text-align: center;
  color: #6c757d;
  padding: 40px 0;
}
`;

  try {
    fs.writeFileSync(path.join(componentDir, 'FileCard.tsx'), fileCardContent);
    fs.writeFileSync(path.join(componentDir, 'FileCard.module.css'), cssContent);
    log('创建 FileCard 组件和样式文件');
  } catch (err) {
    error(`创建 FileCard 组件失败: ${err.message}`);
  }
}

// 修改 ChatContext.tsx，更新 handleFileSelect 方法
function updateChatContext() {
  const contextPath = path.join(__dirname, 'src', 'contexts', 'ChatContext.tsx');
  
  try {
    let content = fs.readFileSync(contextPath, 'utf8');
    
    // 更新 handleFileSelect 方法，添加文件消息到聊天列表
    const updatedHandleFileSelect = `  // 处理文件选择
  const handleFileSelect = (fileInfo: FileInfo, content?: string) => {
    const fileWithContent: FileWithContent = {
      ...fileInfo,
      content
    };
    setSelectedFiles(prev => [...prev, fileWithContent]);
    
    // 添加文件消息到聊天列表
    const fileMessage: FrontendMessage = {
      id: Date.now().toString(),
      type: 'file',
      content: '',
      timestamp: new Date(),
      fileInfo: fileWithContent
    };
    setMessages(prev => [...prev, fileMessage]);
  };`;
    
    // 替换原有的 handleFileSelect 方法
    const updatedContent = content.replace(
      /  \/\/ 处理文件选择[\s\S]*?};[\n\r]/,
      updatedHandleFileSelect + '\n'
    );
    
    fs.writeFileSync(contextPath, updatedContent);
    log('更新 ChatContext.tsx: 修改 handleFileSelect 方法');
  } catch (err) {
    error(`更新 ChatContext.tsx 失败: ${err.message}`);
  }
}

// 修改 Chat.tsx，添加 FileCard 组件渲染
function updateChatComponent() {
  const chatPath = path.join(__dirname, 'src', 'components', 'Chat', 'Chat.tsx');
  
  try {
    let content = fs.readFileSync(chatPath, 'utf8');
    
    // 添加 FileCard 导入
    const updatedImports = content.replace(
      "import styles from './Chat.module.css';",
      "import styles from './Chat.module.css';\nimport FileCard from '../FileCard/FileCard';"
    );
    
    // 更新消息渲染逻辑，添加文件卡片
    const updatedMessageRender = updatedImports.replace(
      /\{messages\.map\(\(msg, idx\) => \(/,
      "{messages.map((msg, idx) => ("
    ).replace(
      /<div\s+key={idx}\s+className={`${styles\.message}\s+\${msg\.type\s+===\s+'user'\s+\?\s+styles\.userMessage\s+:\s+styles\.assistantMessage}`}>\s*<div\s+className={styles\.messageContent}>\{msg\.content\}<\/div>\s*<\/div>/,
      "<div\n            key={idx}\n            className={`${styles.message} ${msg.type === 'user' ? styles.userMessage : msg.type === 'assistant' ? styles.assistantMessage : styles.fileMessage}`}\n          >\n            {msg.type === 'file' && msg.fileInfo ? (\n              <FileCard fileInfo={msg.fileInfo} />\n            ) : (\n              <div className={styles.messageContent}>{msg.content}</div>\n            )}\n          </div>"
    );
    
    fs.writeFileSync(chatPath, updatedMessageRender);
    log('更新 Chat.tsx: 添加 FileCard 组件渲染');
  } catch (err) {
    error(`更新 Chat.tsx 失败: ${err.message}`);
  }
}

// 修改 Chat.module.css，添加文件消息样式
function updateChatCSS() {
  const cssPath = path.join(__dirname, 'src', 'components', 'Chat', 'Chat.module.css');
  
  try {
    let content = fs.readFileSync(cssPath, 'utf8');
    
    // 添加文件消息样式
    const fileMessageStyles = `

.fileMessage {
  background: transparent;
  border: none;
  padding: 4px 0;
  margin: 8px 0;
}
`;
    
    fs.writeFileSync(cssPath, content + fileMessageStyles);
    log('更新 Chat.module.css: 添加文件消息样式');
  } catch (err) {
    error(`更新 Chat.module.css 失败: ${err.message}`);
  }
}

// 主函数
function main() {
  log('开始实现文件卡片展示和AI文件内容分析功能...');
  
  // 备份文件
  const filesToBackup = [
    'src/types/index.ts',
    'src/contexts/ChatContext.tsx',
    'src/components/Chat/Chat.tsx',
    'src/components/Chat/Chat.module.css'
  ];
  
  filesToBackup.forEach(filePath => {
    backupFile(path.join(__dirname, filePath));
  });
  
  // 执行更新
  updateTypes();
  createFileCardComponent();
  updateChatContext();
  updateChatComponent();
  updateChatCSS();
  
  log('实现完成！');
  log('请运行以下命令测试：');
  log('  npm install');
  log('  npm run tauri dev');
}

// 运行脚本
main();
