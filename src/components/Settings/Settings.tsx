import React, { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';

import { defaultLLMConfig, llmService, LLMConfig } from '../../services/llm';
import { useChat } from '../../contexts/ChatContext';
import styles from './Settings.module.css';

interface SettingsProps {
  isOpen: boolean;
  onClose: () => void;
}

const Settings: React.FC<SettingsProps> = ({ isOpen, onClose }) => {
  const { clearMessages } = useChat();
  const [config, setConfig] = useState<LLMConfig>({ ...defaultLLMConfig });
  const [saved, setSaved] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);

  // 加载配置
  useEffect(() => {
    if (isOpen) {
      // 直接使用当前配置（临时注释掉 loadConfig 调用）
      const current = llmService.getConfig();
      setConfig(current);
    }
  }, [isOpen]);

  const handleSave = async () => {
    await llmService.saveConfig(config);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const success = await llmService.testConnection();
      setTestResult(success ? '连接成功' : '连接失败，请检查配置');
    } catch (error: any) {
      setTestResult(`错误: ${error.message}`);
    } finally {
      setTesting(false);
    }
  };

  const handleClearChat = () => {
    clearMessages();
  };

  if (!isOpen) return null;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h2>设置</h2>
          <button className={styles.closeButton} onClick={onClose}>×</button>
        </div>
        <div className={styles.settingsForm}>
          <div className={styles.formGroup}>
            <label>模型来源</label>
            <select
              value={config.provider}
              onChange={(e) => setConfig({ ...config, provider: e.target.value as any })}
              className={styles.select}
            >
              <option value="cloud">云端 API</option>
              <option value="ollama">本地 Ollama</option>
            </select>
          </div>

          {config.provider === 'cloud' && (
            <div className={styles.formGroup}>
              <label>API Key</label>
              <input
                type="password"
                value={config.apiKey || ''}
                onChange={(e) => setConfig({ ...config, apiKey: e.target.value })}
                placeholder="输入 API Key"
                className={styles.input}
              />
            </div>
          )}

          {config.provider === 'ollama' && (
            <>
              <div className={styles.formGroup}>
                <label>Ollama 地址</label>
                <input
                  type="text"
                  value={config.baseUrl || ''}
                  onChange={(e) => setConfig({ ...config, baseUrl: e.target.value })}
                  placeholder="http://localhost:11434"
                  className={styles.input}
                />
              </div>
              <div className={styles.formGroup}>
                <label>模型名称</label>
                <input
                  type="text"
                  value={config.model || ''}
                  onChange={(e) => setConfig({ ...config, model: e.target.value })}
                  placeholder="qwen2.5:7b"
                  className={styles.input}
                />
              </div>
            </>
          )}

          <div className={styles.formGroup}>
            <label>最大 Token 数</label>
            <input
              type="number"
              value={config.maxTokens}
              onChange={(e) => setConfig({ ...config, maxTokens: parseInt(e.target.value) })}
              className={styles.input}
              min={1}
              max={4096}
            />
          </div>

          <div className={styles.formGroup}>
            <label>温度 (0.0 - 1.0)</label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={config.temperature}
              onChange={(e) => setConfig({ ...config, temperature: parseFloat(e.target.value) })}
              className={styles.slider}
            />
            <div className={styles.sliderLabels}>
              <span>保守</span>
              <span>{config.temperature}</span>
              <span>创造</span>
            </div>
          </div>

          <div className={styles.testSection}>
            <button onClick={handleTest} disabled={testing} className={styles.testButton}>
              {testing ? '测试中...' : '测试连接'}
            </button>
            {testResult && <span className={styles.testResult}>{testResult}</span>}
          </div>

          <div className={styles.buttonGroup}>
            <button onClick={handleClearChat} className={styles.clearButton}>
              清空聊天记录
            </button>
            <button onClick={handleSave} className={styles.saveButton}>
              保存设置
            </button>
            <button
              onClick={async () => {
                try {
                  await invoke('open_temp_dir');
                } catch (error) {
                  console.error('打开沙箱目录失败:', error);
                }
              }}
              className={styles.saveButton}
            >
              打开沙箱目录
            </button>
          </div>
          {saved && <span className={styles.savedMsg}>已保存</span>}
        </div>
      </div>
    </div>
  );
};

export default Settings;