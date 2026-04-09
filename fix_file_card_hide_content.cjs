const fs = require('fs');
const path = require('path');

// 备份文件函数
function backupFile(filePath) {
  if (fs.existsSync(filePath)) {
    const backupPath = filePath + '.backup';
    fs.copyFileSync(filePath, backupPath);
    console.log('已备份文件:', backupPath);
    return backupPath;
  }
  return null;
}

// 读取文件内容
function readFile(filePath) {
  return fs.readFileSync(filePath, 'utf8');
}

// 写入文件内容
function writeFile(filePath, content) {
  fs.writeFileSync(filePath, content);
}

// 修改 ChatContext.tsx 文件
function modifyChatContext() {
  const filePath = path.join(__dirname, 'src', 'contexts', 'ChatContext.tsx');
  backupFile(filePath);
  
  let content = readFile(filePath);
  
  // 修改 addFile 方法，创建 type: 'file' 的消息
  content = content.replace("type: 'user',", "type: 'file',");
  
  // 修改 sendMessage 方法
  const lines = content.split('\n');
  let newContent = [];
  let inMessageContentBuild = false;
  let inHistoryPush = false;
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    
    // 检测是否开始构建消息内容
    if (line.trim().includes('// 构建消息内容，包含文件信息和内容')) {
      inMessageContentBuild = true;
      // 添加新的用户消息定义
      newContent.push('    // 用户消息只包含用户输入的文本，不包含文件内容');
      newContent.push('    const userMsg: FrontendMessage = {');
      newContent.push('      id: Date.now().toString(),');
      newContent.push('      type: \'user\',');
      newContent.push('      content: content.trim(),');
      newContent.push('      timestamp: new Date(),');
      newContent.push('    };');
      // 跳过原有的消息构建代码
      while (i < lines.length && !lines[i].trim().includes('// 添加用户消息')) {
        i++;
      }
      inMessageContentBuild = false;
      continue;
    }
    
    // 检测是否开始历史消息推送
    if (line.trim().includes('// 添加当前用户输入（包含文件内容）')) {
      inHistoryPush = true;
      // 添加新的历史消息构建逻辑
      newContent.push('        // 构建包含文件内容的用户消息（仅传递给AI，不显示在界面上）');
      newContent.push('        let llmUserContent = content.trim();');
      newContent.push('        if (selectedFiles.length > 0) {');
      newContent.push('          llmUserContent += \'\\n\\n上传的文件：\';');
      newContent.push('          selectedFiles.forEach((file, index) => {');
      newContent.push('            llmUserContent += \'\\n\\n=== 文件 \' + (index + 1) + \': \' + file.name + \' ===\';');
      newContent.push('            if (file.content) {');
      newContent.push('              // 检测是否为图片的base64编码');
      newContent.push('              if (file.content.startsWith(\'data:image/\')) {');
      newContent.push('                // 图片文件，只显示文件名，不显示base64内容');
      newContent.push('                llmUserContent += \'\\n（图片文件，内容已处理）\';');
      newContent.push('              } else {');
      newContent.push('                // 文本文件，显示内容');
      newContent.push('                llmUserContent += \'\\n\\n```\\n\' + file.content + \'\\n```\';');
      newContent.push('              }');
      newContent.push('            } else {');
      newContent.push('              llmUserContent += \'\\n（无法读取文件内容）\';');
      newContent.push('            }');
      newContent.push('          });');
      newContent.push('        }');
      newContent.push('        ');
      newContent.push('        // 添加当前用户输入（包含文件内容，仅传递给AI）');
      newContent.push('        history.push({ role: \'user\', content: llmUserContent });');
      // 跳过原有的历史推送代码
      while (i < lines.length && !lines[i].includes('history.push({ role: \'user\',')) {
        i++;
      }
      inHistoryPush = false;
      continue;
    }
    
    // 跳过原有的历史推送行
    if (line.includes('history.push({ role: \'user\', content: messageContent });')) {
      continue;
    }
    
    newContent.push(line);
  }
  
  writeFile(filePath, newContent.join('\n'));
  console.log('已修改 ChatContext.tsx');
}

// 修改 App.tsx 文件，移除 onFileSelect 属性
function modifyApp() {
  const filePath = path.join(__dirname, 'src', 'App.tsx');
  backupFile(filePath);
  
  let content = readFile(filePath);
  
  // 移除 onFileSelect 属性
  content = content.replace('<FileUpload onFileSelect={handleFileSelect} />', '<FileUpload />');
  
  writeFile(filePath, content);
  console.log('已修改 App.tsx');
}

// 修改 Chat.tsx 文件，移除 onFileSelect 属性
function modifyChat() {
  const filePath = path.join(__dirname, 'src', 'components', 'Chat', 'Chat.tsx');
  backupFile(filePath);
  
  let content = readFile(filePath);
  
  // 移除 onFileSelect 属性
  content = content.replace('<FileUpload onFileSelect={handleFileSelect} />', '<FileUpload />');
  
  // 移除 handleFileSelect 从 useChat 的解构中
  content = content.replace(
    'const { messages, isLoading, sendMessage, stopGeneration, codeExecutionMode, setCodeExecutionMode, handleFileSelect, removeFile, clearFiles, selectedFiles, progress, progressText } = useChat();',
    'const { messages, isLoading, sendMessage, stopGeneration, codeExecutionMode, setCodeExecutionMode, removeFile, clearFiles, selectedFiles, progress, progressText } = useChat();'
  );
  
  writeFile(filePath, content);
  console.log('已修改 Chat.tsx');
}

// 执行修改
console.log('开始修复文件卡片显示和隐藏文件内容...');

try {
  modifyChatContext();
  modifyApp();
  modifyChat();
  console.log('修复完成！');
  console.log('请运行 npm run tauri dev 测试功能');
} catch (error) {
  console.error('修复过程中出现错误:', error);
  process.exit(1);
}
