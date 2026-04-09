// 检查是否在 Tauri 环境中运行
function isTauriEnvironment(): boolean {
    return typeof window !== 'undefined' && 
        (window.__TAURI__ !== undefined || window.__TAURI_INTERNALS__ !== undefined);
}

import { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { ChatProvider, useChat } from './contexts/ChatContext';
import Chat from './components/Chat/Chat';
import FileUpload from './components/FileUpload/FileUpload';
import ProgressBar from './components/ProgressBar/ProgressBar';
import QuickActions from './components/QuickActions/QuickActions';
import Settings from './components/Settings/Settings';
import { QuickAction } from './types';
import { llmService } from './services/llm';
import './styles.css';

// 主应用组件
function AppContent() {
  const { sendMessage } = useChat();
  const [progress, setProgress] = useState(0);
  const [greetMsg, setGreetMsg] = useState('');
  const [name, setName] = useState('');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // 初始化配置
  useEffect(() => {
    const initConfig = async () => {
      console.log('初始化 LLM 配置');
      // 强制设置正确的 Ollama 地址
      const config = llmService.getConfig();
      if (config.baseUrl !== 'http://localhost:11434') {
        console.log('更新 Ollama 地址从', config.baseUrl, '到 http://localhost:11434');
        llmService.updateConfig({ baseUrl: 'http://localhost:11434' });
        // 保存到后端
        await llmService.saveConfig(llmService.getConfig());
        console.log('配置已保存');
      }
      
      // 测试代理连接
      try {
        console.log('测试 Ollama 连接...');
        const isConnected = await llmService.checkOllama();
        console.log('Ollama 连接测试结果:', isConnected);
        if (isConnected) {
          console.log('🎉 Ollama 连接成功！');
        } else {
          console.error('❌ Ollama 连接失败');
        }
      } catch (error) {
        console.error('❌ 连接测试出错:', error);
      }
    };
    initConfig();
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

  // 处理快捷按钮点击
  const handleQuickAction = (action: QuickAction) => {
    sendMessage(`快捷操作：${action.label}`);
  };

  // 原有的 greet 功能
  async function greet() {
    try {
      // 检查 Tauri 环境
        if (!isTauriEnvironment()) {
            setGreetMsg('错误: 必须在 Tauri 环境中运行');
            return;
        }
        setGreetMsg(await invoke('greet', { name }));
    } catch (error) {
      console.error('Greet error:', error);
    }
  }

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>SafeClaw - 智能助手</h1>
        <div className="header-controls">
          <div className="version-info">模块 3: 受限安全沙箱</div>
          <button 
            onClick={() => setIsSettingsOpen(true)}
            className="settings-button"
          >
            ⚙️ 设置
          </button>
        </div>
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
              <Chat />
            </div>

            {/* 文件上传区域 */}
            <div className="file-upload-section">
              <FileUpload />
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

        {/* 原有的 greet 功能区域（可选，保留用于测试后端） */}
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

        {/* 设置模态框 */}
        <Settings 
          isOpen={isSettingsOpen} 
          onClose={() => setIsSettingsOpen(false)} 
        />
      </main>
    </div>
  );
}

// 包装主应用
function App() {
  return (
    <ChatProvider>
      <AppContent />
    </ChatProvider>
  );
}

export default App;