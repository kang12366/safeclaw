const fs = require('fs');
const path = require('path');

// 创建目录函数
function createDirectory(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
    console.log(`✓ 创建目录: ${dirPath}`);
  }
}

// 创建文件函数
function createFile(filePath, content) {
  const dir = path.dirname(filePath);
  createDirectory(dir);
  
  if (fs.existsSync(filePath)) {
    console.log(`⚠️ 文件已存在，覆盖: ${filePath}`);
  } else {
    console.log(`✓ 创建文件: ${filePath}`);
  }
  
  fs.writeFileSync(filePath, content, 'utf8');
}

// 备份文件函数
function backupFile(filePath) {
  if (fs.existsSync(filePath)) {
    const backupPath = filePath + '.backup';
    fs.copyFileSync(filePath, backupPath);
    console.log(`✓ 备份文件: ${filePath} -> ${backupPath}`);
  }
}

// 创建类型定义文件
function createTypesFile() {
  const content = `// 消息类型定义
export interface Message {
  id: string;
  type: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  fileInfo?: FileInfo;
}

// 文件信息类型定义
export interface FileInfo {
  name: string;
  size: number;
  type: string;
  path: string;
}

// 会话类型定义
export interface Conversation {
  id: string;
  title: string;
  lastMessage: string;
  timestamp: Date;
}

// 进度条属性类型
export interface ProgressBarProps {
  progress: number; // 0-100
  height?: number;
  color?: string;
}

// 快捷按钮类型
export interface QuickAction {
  id: string;
  label: string;
  description: string;
  icon?: string;
}`;
  
  createFile('src/types/index.ts', content);
}

// 创建聊天组件
function createChatComponent() {
  const tsxContent = `import React, { useState, useRef, useEffect } from 'react';
import { Message } from '../../types';
import styles from './Chat.module.css';

interface ChatProps {
  messages: Message[];
  onSendMessage: (content: string) => void;
  onFileSelect: (fileInfo: any) => void;
}

const Chat: React.FC<ChatProps> = ({ messages, onSendMessage, onFileSelect }) => {
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = () => {
    if (inputValue.trim()) {
      onSendMessage(inputValue.trim());
      setInputValue('');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className={styles.chatContainer}>
      <div className={styles.messagesContainer}>
        {messages.map((message) => (
          <div
            key={message.id}
            className={\`\${styles.message} \${message.type === 'user' ? styles.userMessage : styles.assistantMessage}\`}
          >
            <div className={styles.messageContent}>
              {message.content}
              {message.fileInfo && (
                <div className={styles.fileInfo}>
                  已选择文件: {message.fileInfo.name}
                </div>
              )}
            </div>
            <div className={styles.timestamp}>
              {message.timestamp.toLocaleTimeString()}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>
      
      <div className={styles.inputContainer}>
        <div className={styles.inputWrapper}>
          <textarea
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="输入消息..."
            className={styles.textInput}
            rows={3}
          />
          <button onClick={handleSend} className={styles.sendButton}>
            发送
          </button>
        </div>
      </div>
    </div>
  );
};

export default Chat;`;

  const cssContent = `.chatContainer {
  display: flex;
  flex-direction: column;
  height: 100%;
  background-color: #f8f9fa;
}

.messagesContainer {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.message {
  display: flex;
  flex-direction: column;
  max-width: 70%;
  animation: fadeIn 0.3s ease-in;
}

.userMessage {
  align-self: flex-end;
}

.assistantMessage {
  align-self: flex-start;
}

.messageContent {
  padding: 12px 16px;
  border-radius: 18px;
  word-wrap: break-word;
  white-space: pre-wrap;
  line-height: 1.4;
}

.userMessage .messageContent {
  background-color: #3498db;
  color: white;
  border-bottom-right-radius: 4px;
}

.assistantMessage .messageContent {
  background-color: white;
  color: #333;
  border: 1px solid #e0e0e0;
  border-bottom-left-radius: 4px;
}

.fileInfo {
  margin-top: 8px;
  padding: 8px;
  background-color: rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  font-size: 12px;
  font-style: italic;
}

.timestamp {
  font-size: 11px;
  color: #999;
  margin-top: 4px;
  margin-left: 16px;
  margin-right: 16px;
}

.inputContainer {
  padding: 20px;
  border-top: 1px solid #e0e0e0;
  background-color: white;
}

.inputWrapper {
  display: flex;
  gap: 12px;
  align-items: flex-end;
}

.textInput {
  flex: 1;
  padding: 12px 16px;
  border: 1px solid #ddd;
  border-radius: 8px;
  resize: none;
  font-family: inherit;
  font-size: 14px;
  outline: none;
  transition: border-color 0.3s;
}

.textInput:focus {
  border-color: #3498db;
}

.sendButton {
  padding: 12px 24px;
  background-color: #3498db;
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  transition: background-color 0.3s;
}

.sendButton:hover {
  background-color: #2980b9;
}

.sendButton:disabled {
  background-color: #bdc3c7;
  cursor: not-allowed;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (max-width: 768px) {
  .message {
    max-width: 85%;
  }
  
  .messagesContainer {
    padding: 12px;
  }
  
  .inputContainer {
    padding: 12px;
  }
}`;

  createFile('src/components/Chat/Chat.tsx', tsxContent);
  createFile('src/components/Chat/Chat.module.css', cssContent);
}

// 创建文件上传组件
function createFileUploadComponent() {
  const content = `import React from 'react';
import { open } from '@tauri-apps/plugin-dialog';
import { FileInfo } from '../../types';
import styles from './FileUpload.module.css';

interface FileUploadProps {
  onFileSelect: (fileInfo: FileInfo) => void;
}

const FileUpload: React.FC<FileUploadProps> = ({ onFileSelect }) => {
  const handleFileSelect = async () => {
    try {
      const selected = await open({
        multiple: false,
        filters: [
          {
            name: 'Documents',
            extensions: ['pdf', 'doc', 'docx', 'txt', 'md']
          },
          {
            name: 'Images',
            extensions: ['jpg', 'jpeg', 'png', 'gif', 'bmp']
          },
          {
            name: 'All Files',
            extensions: ['*']
          }
        ]
      });

      if (selected) {
        const fileInfo: FileInfo = {
          name: selected.name || '未知文件',
          size: 0, // 实际项目中需要获取文件大小
          type: 'file',
          path: selected.path
        };
        
        onFileSelect(fileInfo);
      }
    } catch (error) {
      console.error('文件选择错误:', error);
    }
  };

  return (
    <button onClick={handleFileSelect} className={styles.uploadButton}>
      📎 上传文件
    </button>
  );
};

export default FileUpload;`;

  const cssContent = `.uploadButton {
  padding: 8px 16px;
  background-color: #f8f9fa;
  border: 1px solid #ddd;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  color: #666;
  transition: all 0.3s;
  display: flex;
  align-items: center;
  gap: 8px;
}

.uploadButton:hover {
  background-color: #e9ecef;
  border-color: #3498db;
  color: #3498db;
}

.uploadButton:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}`;

  createFile('src/components/FileUpload/FileUpload.tsx', content);
  createFile('src/components/FileUpload/FileUpload.module.css', cssContent);
}

// 创建进度条组件
function createProgressBarComponent() {
  const content = `import React from 'react';
import { ProgressBarProps } from '../../types';
import styles from './ProgressBar.module.css';

const ProgressBar: React.FC<ProgressBarProps> = ({ 
  progress, 
  height = 8, 
  color = '#3498db' 
}) => {
  return (
    <div className={styles.progressBarContainer} style={{ height: \`\${height}px\` }}>
      <div 
        className={styles.progressBarFill}
        style={{ 
          width: \`\${progress}%\`,
          backgroundColor: color
        }}
      />
      <div className={styles.progressText}>
        {progress}%
      </div>
    </div>
  );
};

export default ProgressBar;`;

  const cssContent = `.progressBarContainer {
  width: 100%;
  background-color: #e0e0e0;
  border-radius: 4px;
  overflow: hidden;
  position: relative;
}

.progressBarFill {
  height: 100%;
  border-radius: 4px;
  transition: width 0.3s ease;
  position: relative;
}

.progressText {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 12px;
  font-weight: 600;
  color: #333;
  text-shadow: 0 0 2px white;
}

@media (max-width: 768px) {
  .progressText {
    font-size: 10px;
  }
}`;

  createFile('src/components/ProgressBar/ProgressBar.tsx', content);
  createFile('src/components/ProgressBar/ProgressBar.module.css', cssContent);
}

// 创建快捷按钮组件
function createQuickActionsComponent() {
  const content = `import React from 'react';
import { QuickAction } from '../../types';
import styles from './QuickActions.module.css';

interface QuickActionsProps {
  onActionClick: (action: QuickAction) => void;
}

const QuickActions: React.FC<QuickActionsProps> = ({ onActionClick }) => {
  const actions: QuickAction[] = [
    {
      id: 'experiment-report',
      label: '实验报告生成',
      description: '根据实验数据生成报告',
      icon: '📊'
    },
    {
      id: 'literature-review',
      label: '文献整理',
      description: '整理和分析文献资料',
      icon: '📚'
    },
    {
      id: 'data-analysis',
      label: '数据分析',
      description: '数据统计和可视化分析',
      icon: '📈'
    },
    {
      id: 'code-review',
      label: '代码审查',
      description: '代码质量检查和优化建议',
      icon: '💻'
    }
  ];

  return (
    <div className={styles.quickActionsContainer}>
      <h3 className={styles.title}>快捷操作</h3>
      <div className={styles.actionsGrid}>
        {actions.map((action) => (
          <button
            key={action.id}
            onClick={() => onActionClick(action)}
            className={styles.actionButton}
            title={action.description}
          >
            <span className={styles.actionIcon}>{action.icon}</span>
            <span className={styles.actionLabel}>{action.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default QuickActions;`;

  const cssContent = `.quickActionsContainer {
  padding: 20px;
  background-color: white;
  border-radius: 8px;
  margin-bottom: 20px;
}

.title {
  margin: 0 0 16px 0;
  font-size: 16px;
  font-weight: 600;
  color: #2c3e50;
}

.actionsGrid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
}

.actionButton {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 16px;
  background-color: #f8f9fa;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
  text-align: center;
}

.actionButton:hover {
  background-color: #e3f2fd;
  border-color: #3498db;
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(52, 152, 219, 0.2);
}

.actionIcon {
  font-size: 24px;
  margin-bottom: 8px;
}

.actionLabel {
  font-size: 14px;
  font-weight: 500;
  color: #2c3e50;
}

@media (max-width: 768px) {
  .actionsGrid {
    grid-template-columns: 1fr;
  }
  
  .actionButton {
    padding: 12px;
  }
}`;

  createFile('src/components/QuickActions/QuickActions.tsx', content);
  createFile('src/components/QuickActions/QuickActions.module.css', cssContent);
}

// 创建新的 App.tsx
function createNewAppTsx() {
  const content = `import React, { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import Chat from './components/Chat/Chat';
import FileUpload from './components/FileUpload/FileUpload';
import ProgressBar from './components/ProgressBar/ProgressBar';
import QuickActions from './components/QuickActions/QuickActions';
import { Message, FileInfo, QuickAction } from './types';
import './styles.css';

function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [progress, setProgress] = useState(0);
  const [greetMsg, setGreetMsg] = useState('');
  const [name, setName] = useState('');

  // 初始化欢迎消息
  useEffect(() => {
    const welcomeMessage: Message = {
      id: '1',
      type: 'assistant',
      content: '欢迎使用 SafeClaw！我是您的智能助手，请问有什么可以帮助您的？',
      timestamp: new Date()
    };
    setMessages([welcomeMessage]);
  }, []);

  // 模拟进度条动画
  const simulateProgress = () => {
    setProgress(0);
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + 5;
      });
    }, 100);
  };

  // 处理发送消息
  const handleSendMessage = async (content: string) => {
    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content,
      timestamp: new Date()
    };
    
    setMessages(prev => [...prev, userMessage]);
    
    // 模拟助手回复
    setTimeout(() => {
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: '收到您的消息！功能正在开发中，敬请期待。',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, assistantMessage]);
    }, 1000);
  };

  // 处理文件选择
  const handleFileSelect = (fileInfo: FileInfo) => {
    const fileMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: '已选择文件',
      fileInfo,
      timestamp: new Date()
    };
    
    setMessages(prev => [...prev, fileMessage]);
    
    // 模拟文件处理回复
    setTimeout(() => {
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: \`已收到文件 \"\${fileInfo.name}\"，文件处理功能将在模块 4 实现。\`,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, assistantMessage]);
    }, 500);
  };

  // 处理快捷按钮点击
  const handleQuickAction = (action: QuickAction) => {
    const actionMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: \`快捷操作：\${action.label}\`,
      timestamp: new Date()
    };
    
    setMessages(prev => [...prev, actionMessage]);
    
    // 模拟功能响应
    setTimeout(() => {
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: \`\${action.label} 功能正在开发中，即将推出！\`,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, assistantMessage]);
    }, 800);
  };

  // 原有的 greet 功能
  async function greet() {
    try {
      setGreetMsg(await invoke('greet', { name }));
    } catch (error) {
      console.error('Greet error:', error);
    }
  }

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>SafeClaw - 智能助手</h1>
        <div className="version-info">模块 1: UI 框架与聊天界面</div>
      </header>

      <main className="app-main">
        <div className="layout-container">
          {/* 左侧会话列表（占位） */}
          <aside className="sidebar">
            <div className="sidebar-header">
              <h3>会话列表</h3>
            </div>
            <div className="conversation-list">
              <div className="conversation-item">
                <div className="conversation-title">默认会话</div>
                <div className="conversation-preview">欢迎使用 SafeClaw</div>
              </div>
              <div className="conversation-item">
                <div className="conversation-title">新会话</div>
                <div className="conversation-preview">点击开始新的对话</div>
              </div>
            </div>
          </aside>

          {/* 右侧聊天区域 */}
          <section className="chat-area">
            {/* 快捷操作区域 */}
            <QuickActions onActionClick={handleQuickAction} />
            
            {/* 聊天区域 */}
            <div className="chat-section">
              <Chat 
                messages={messages} 
                onSendMessage={handleSendMessage}
                onFileSelect={handleFileSelect}
              />
            </div>

            {/* 文件上传区域 */}
            <div className="file-upload-section">
              <FileUpload onFileSelect={handleFileSelect} />
            </div>
          </section>
        </div>

        {/* 进度条区域 */}
        <div className="progress-section">
          <div className="progress-controls">
            <button onClick={simulateProgress} className="progress-button">
              模拟进度
            </button>
            <span className="progress-label">任务进度: {progress}%</span>
          </div>
          <ProgressBar progress={progress} />
        </div>

        {/* 原有的 greet 功能区域 */}
        <div className="greet-section">
          <div className="greet-container">
            <h3>测试后端通信</h3>
            <div className="input-group">
              <input
                id="greet-input"
                onChange={(e) => setName(e.currentTarget.value)}
                placeholder="输入名称..."
                className="input-field"
              />
              <button type="button" onClick={() => greet()} className="greet-button">
                打招呼
              </button>
            </div>
            <p>{greetMsg}</p>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;`;

  return content;
}

// 主函数
function main() {
  console.log('🚀 开始创建 SafeClaw 模块 1：UI 框架与聊天界面\n');
  
  try {
    // 备份原 App.tsx
    const appTsxPath = 'src/App.tsx';
    if (fs.existsSync(appTsxPath)) {
      backupFile(appTsxPath);
    }
    
    // 创建组件目录结构
    createDirectory('src/components/Chat');
    createDirectory('src/components/FileUpload');
    createDirectory('src/components/ProgressBar');
    createDirectory('src/components/QuickActions');
    createDirectory('src/types');
    
    // 创建类型定义
    console.log('\n📝 创建类型定义...');
    createTypesFile();
    
    // 创建聊天组件
    console.log('\n💬 创建聊天组件...');
    createChatComponent();
    
    // 创建文件上传组件
    console.log('\n📎 创建文件上传组件...');
    createFileUploadComponent();
    
    // 创建进度条组件
    console.log('\n📊 创建进度条组件...');
    createProgressBarComponent();
    
    // 创建快捷按钮组件
    console.log('\n⚡ 创建快捷按钮组件...');
    createQuickActionsComponent();
    
    // 创建新的 App.tsx
    console.log('\n🔄 更新 App.tsx...');
    const newAppContent = createNewAppTsx();
    createFile(appTsxPath, newAppContent);
    
    // 检查是否需要添加 dialog 插件依赖
    console.log('\n📋 检查依赖配置...');
    const packageJsonPath = 'package.json';
    if (fs.existsSync(packageJsonPath)) {
      const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
      
      if (!packageJson.dependencies['@tauri-apps/plugin-dialog']) {
        console.log('⚠️  需要添加 @tauri-apps/plugin-dialog 依赖');
        console.log('   请运行: npm install @tauri-apps/plugin-dialog');
      }
    }
    
    console.log('\n✅ 模块 1 创建完成！');
    console.log('\n🎯 下一步操作:');
    console.log('1. 安装依赖: npm install @tauri-apps/plugin-dialog');
    console.log('2. 启动开发服务器: npm run tauri:dev');
    console.log('3. 访问 http://localhost:1420 查看效果');
    console.log('\n📁 创建的文件列表:');
    console.log('  • src/types/index.ts');
    console.log('  • src/components/Chat/Chat.tsx');
    console.log('  • src/components/Chat/Chat.module.css');
    console.log('  • src/components/FileUpload/FileUpload.tsx');
    console.log('  • src/components/FileUpload/FileUpload.module.css');
    console.log('  • src/components/ProgressBar/ProgressBar.tsx');
    console.log('  • src/components/ProgressBar/ProgressBar.module.css');
    console.log('  • src/components/QuickActions/QuickActions.tsx');
    console.log('  • src/components/QuickActions/QuickActions.module.css');
    console.log('  • src/App.tsx (已备份为 App.tsx.backup)');
    
  } catch (error) {
    console.error('❌ 创建过程中发生错误:', error);
    process.exit(1);
  }
}

// 运行脚本
if (require.main === module) {
  main();
}