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

// 修复 ChatContext.tsx 中的 sendMessage 方法
function fixSendMessage() {
  const contextPath = path.join(__dirname, 'src', 'contexts', 'ChatContext.tsx');
  
  try {
    let content = fs.readFileSync(contextPath, 'utf8');
    
    // 修复 sendMessage 方法中的历史消息构建逻辑
    const oldSendMessageLogic = `        // 普通对话模式
        // 构建 LLM 需要的历史消息（只包含 role 和 content）
        const history: LLMMessage[] = messages.map(msg => ({
          role: msg.type === 'user' ? 'user' : 'assistant',
          content: msg.content,
        }));
        // 添加当前用户输入
        history.push({ role: 'user', content: messageContent });`;
    
    const newSendMessageLogic = `        // 普通对话模式
        // 构建 LLM 需要的历史消息（只包含 role 和 content）
        const history: LLMMessage[] = [];
        
        // 添加之前的消息到历史
        messages.forEach(msg => {
          if (msg.type === 'user' || msg.type === 'assistant') {
            history.push({
              role: msg.type === 'user' ? 'user' : 'assistant',
              content: msg.content,
            });
          }
        });
        
        // 添加当前用户输入（包含文件内容）
        history.push({ role: 'user', content: messageContent });`;
    
    const updatedContent = content.replace(oldSendMessageLogic, newSendMessageLogic);
    
    fs.writeFileSync(contextPath, updatedContent);
    log('修复 ChatContext.tsx: 修复 sendMessage 方法中的历史消息构建逻辑');
  } catch (err) {
    error(`修复 ChatContext.tsx 失败: ${err.message}`);
  }
}

// 主函数
function main() {
  log('开始修复AI无法读取文件内容的问题...');
  
  // 备份文件
  const filesToBackup = [
    'src/contexts/ChatContext.tsx'
  ];
  
  filesToBackup.forEach(filePath => {
    backupFile(path.join(__dirname, filePath));
  });
  
  // 执行修复
  fixSendMessage();
  
  log('修复完成！');
  log('请运行以下命令测试：');
  log('  npm run tauri dev');
}

// 运行脚本
main();
