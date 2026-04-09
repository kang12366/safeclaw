import React, { useState, useRef, useEffect } from 'react';
import { useChat } from '../../contexts/ChatContext';
import FileUpload from '../FileUpload/FileUpload';
import styles from './Chat.module.css';
import FileCard from '../FileCard/FileCard';

const Chat: React.FC = () => {
  const { messages, isLoading, sendMessage, stopGeneration, codeExecutionMode, setCodeExecutionMode, removeFile, clearFiles, selectedFiles, progress, progressText } = useChat();
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if ((inputValue.trim() || selectedFiles.length > 0) && !isLoading) {
      await sendMessage(inputValue.trim());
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
      <div className={styles.modeToggle}>
        <button
          className={`${styles.modeButton} ${codeExecutionMode ? styles.active : ''}`}
          onClick={() => setCodeExecutionMode(!codeExecutionMode)}
        >
          {codeExecutionMode ? '代码执行模式' : '普通对话模式'}
        </button>
      </div>
      <div className={styles.messagesContainer}>
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`${styles.message} ${msg.type === 'user' || msg.type === 'file' ? styles.userMessage : styles.assistantMessage}`}
          >
            {msg.type === 'file' && msg.fileInfo ? (
              <FileCard fileInfo={msg.fileInfo} />
            ) : (
              <div className={styles.messageContent}>{msg.content}</div>
            )}
          </div>
        ))}
        {isLoading && (
          <div className={`${styles.message} ${styles.assistantMessage}`}>
            <div className={styles.messageContent}>正在思考...</div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      <div className={styles.inputContainer}>
        <div className={styles.inputWrapper}>
          {/* 显示进度条 */}
          {progress > 0 && (
            <div className={styles.progressContainer}>
              <div className={styles.progressText}>{progressText}</div>
              <div className={styles.progressBar}>
                <div 
                  className={styles.progressFill} 
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}
          
          {/* 显示已上传的文件 */}
          {selectedFiles.length > 0 && (
            <div className={styles.selectedFiles}>
              <div className={styles.selectedFilesHeader}>
                <strong>已上传文件：</strong>
                <button 
                  onClick={clearFiles}
                  className={styles.clearFilesButton}
                  title="清空所有文件"
                >
                  🗑️ 清空
                </button>
              </div>
              <ul>
                {selectedFiles.map((file, index) => (
                  <li key={index} className={styles.fileItem}>
                    <span className={styles.fileName}>{file.name}</span>
                    <button
                      onClick={() => removeFile(index)}
                      className={styles.removeFileButton}
                      title="删除此文件"
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          
          <textarea
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder={isLoading ? '正在处理中...' : '输入消息...'}
            className={styles.textInput}
            rows={3}
            disabled={isLoading}
          />
          <div className={styles.buttonGroup}>
            <FileUpload />
            {isLoading ? (
              <button
                onClick={stopGeneration}
                className={`${styles.sendButton} ${styles.stopButton}`}
              >
                停止思考
              </button>
            ) : (
              <button
                onClick={handleSend}
                className={styles.sendButton}
                disabled={!inputValue.trim() && selectedFiles.length === 0}
              >
                发送
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Chat;