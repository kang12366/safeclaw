# 图片理解功能修复指南

## 问题修复内容

1. **移除调试消息**：移除了聊天界面显示的"收到您的消息..."等调试文本
2. **修复描述返回逻辑**：确保图片描述以助手消息形式正确返回
3. **增强错误处理**：
   - 模型未下载：提示"请先下载 llava 模型: ollama pull llava"
   - 服务未运行：提示"Ollama 服务未运行，请先启动: ollama serve"

## 使用步骤

1. **检查 Ollama 安装**：
   - 运行命令：`ollama --version`
   - 如果未安装，请从 https://ollama.com/download 下载安装

2. **下载 llava 模型**：
   ```bash
   ollama pull llava
   ```

3. **启动 Ollama 服务**：
   ```bash
   ollama serve
   ```

4. **重启应用**：
   ```bash
   npm run tauri dev
   ```

## 测试方法

1. 上传一张图片
2. 发送消息询问图片内容
3. AI 应该返回图片描述，而不是调试文本

## 备份文件

- src/contexts/ChatContext.tsx.backup
- src-tauri/src/sandbox.rs.backup

如果修复后出现问题，可以恢复备份文件。
