const fs = require('fs');
const path = require('path');

console.log('=== SafeClaw 错误处理优化脚本 ===');
console.log('开始执行错误处理优化...\n');

const chatContextPath = path.join(__dirname, 'src', 'contexts', 'ChatContext.tsx');
const chatContextBackupPath = chatContextPath + '.backup';

// 读取原始文件
let chatContextContent = fs.readFileSync(chatContextPath, 'utf8');

// 备份文件
if (!fs.existsSync(chatContextBackupPath)) {
    fs.writeFileSync(chatContextBackupPath, chatContextContent);
    console.log('✓ 已备份 ChatContext.tsx');
}

// 查找并替换 executeCode 函数
const oldExecuteCode = `  // 执行代码
  const executeCode = async (code: string, _prompt: string) => {
    console.log('=== invoke 调试信息 ===');
    console.log('invoke:', invoke);
    console.log('invoke type:', typeof invoke);
    console.log('是否为函数:', typeof invoke === 'function');
    console.log('=== 开始执行代码 ===');
    
    try {
      // 分析代码操作摘要
      const action = codeGenService.analyzeCodeAction(code);
      
      // 弹出确认对话框
      const confirmed = await dialog.confirm(\`即将\${action}，是否继续？\`);
      
      if (!confirmed) {
        console.log('用户取消代码执行');
        const cancelMessage: Message = {
          id: (Date.now() + 1).toString(),
          type: 'assistant',
          content: '代码执行已取消',
          timestamp: new Date()
        };
        setMessages(prev => [...prev, cancelMessage]);
        return;
      }
      
      // 添加代码执行消息
      const codeMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: \`\`\`python\n\${code}\n\`\`\`\`,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, codeMessage]);
      
      // 执行代码（最多重试3次）
      let result = '';
      let currentCode = code;
      let retryCount = 0;
      const maxRetries = 3;
      
      while (retryCount < maxRetries) {
        try {
          console.log(\`执行代码，尝试 \${retryCount + 1}/\${maxRetries}\`);
          // 检查 Tauri 环境
                if (!isTauriEnvironment()) {
                    throw new Error('必须在 Tauri 环境中执行代码');
                }
                result = await invoke('execute_python', { code: currentCode });
          console.log('代码执行成功:', result);
          break;
        } catch (error) {
          retryCount++;
          const errorMessage = error instanceof Error ? error.message : '执行失败';
          console.error(\`代码执行失败 (\${retryCount}/\${maxRetries}):\`, errorMessage);
          
          if (retryCount >= maxRetries) {
            throw new Error('代码执行失败，请检查代码逻辑');
          }
          
          // 尝试修复代码
          console.log('尝试修复代码...');
          try {
            currentCode = await codeGenService.fixCode(currentCode, errorMessage);
            console.log('代码修复成功');
          } catch (fixError) {
            console.error('代码修复失败:', fixError);
            throw new Error('代码修复失败，请检查代码逻辑');
          }
        }
      }
      
      // 添加执行结果消息
      const resultMessage: Message = {
        id: (Date.now() + 2).toString(),
        type: 'assistant',
        content: \`代码执行成功！\\n\\n\${result}\`,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, resultMessage]);
      
    } catch (error) {
      console.error('代码执行失败:', error);
      
      // 添加错误消息（友好反馈）
      const errorMessage: Message = {
        id: (Date.now() + 2).toString(),
        type: 'assistant',
        content: \`代码执行遇到问题：\\n\\n\${error instanceof Error ? error.message : '未知错误'}\`,
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, errorMessage]);
    }
  };`;

const newExecuteCode = `  // 执行代码
  const executeCode = async (code: string, _prompt: string) => {
    console.log('=== 开始执行代码 ===');
    console.log('执行代码:', code);
    
    try {
      // 分析代码操作摘要
      const action = codeGenService.analyzeCodeAction(code);
      
      // 弹出确认对话框
      const confirmed = await dialog.confirm(\`即将\${action}，是否继续？\`);
      
      if (!confirmed) {
        console.log('用户取消代码执行');
        const cancelMessage: Message = {
          id: (Date.now() + 1).toString(),
          type: 'assistant',
          content: '代码执行已取消',
          timestamp: new Date()
        };
        setMessages(prev => [...prev, cancelMessage]);
        return;
      }
      
      // 添加代码执行消息
      const codeMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: \`\`\`python\n\${code}\n\`\`\`\`,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, codeMessage]);
      
      // 执行代码（最多重试3次）
      let result = '';
      let currentCode = code;
      let retryCount = 0;
      const maxRetries = 3;
      
      while (retryCount < maxRetries) {
        try {
          console.log(\`执行代码，尝试 \${retryCount + 1}/\${maxRetries}\`);
          // 检查 Tauri 环境
          if (!isTauriEnvironment()) {
            throw new Error('必须在 Tauri 环境中执行代码');
          }
          result = await invoke('execute_python', { code: currentCode });
          console.log('代码执行成功:', result);
          break;
        } catch (error) {
          retryCount++;
          console.error(\`代码执行失败 (\${retryCount}/\${maxRetries}):\`, error);
          
          // 获取完整的错误信息
          let errorMessage = '';
          if (error instanceof Error) {
            errorMessage = error.message;
            console.error('错误详情:', error.stack);
          } else {
            errorMessage = String(error);
          }
          
          if (retryCount >= maxRetries) {
            // 抛出包含完整错误信息的异常
            throw new Error(\`代码执行失败: \${errorMessage}\`);
          }
          
          // 尝试修复代码
          console.log('尝试修复代码...');
          try {
            currentCode = await codeGenService.fixCode(currentCode, errorMessage);
            console.log('代码修复成功');
          } catch (fixError) {
            console.error('代码修复失败:', fixError);
            throw new Error(\`代码修复失败: \${fixError instanceof Error ? fixError.message : String(fixError)}\`);
          }
        }
      }
      
      // 添加执行结果消息
      const resultMessage: Message = {
        id: (Date.now() + 2).toString(),
        type: 'assistant',
        content: \`代码执行成功！\\n\\n\${result}\`,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, resultMessage]);
      
    } catch (error) {
      console.error('代码执行最终失败:', error);
      console.error('错误堆栈:', error instanceof Error ? error.stack : null);
      
      // 添加详细的错误消息
      let errorContent = '代码执行遇到问题：\\n\\n';
      
      if (error instanceof Error) {
        errorContent += \`错误信息: \${error.message}\\n\\n\`;
        if (error.stack) {
          errorContent += \`错误详情:\\n\`\`\`\\n\${error.stack}\\n\`\`\`\\n\`;
        }
      } else {
        errorContent += \`错误信息: \${String(error)}\\n\`;
      }
      
      errorContent += '\\n请检查代码逻辑或查看控制台日志获取更多信息。';
      
      const errorMessage: Message = {
        id: (Date.now() + 2).toString(),
        type: 'assistant',
        content: errorContent,
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, errorMessage]);
    }
  };`;

// 替换函数
if (chatContextContent.includes(oldExecuteCode)) {
    chatContextContent = chatContextContent.replace(oldExecuteCode, newExecuteCode);
    fs.writeFileSync(chatContextPath, chatContextContent);
    console.log('✓ 已优化 executeCode 函数的错误处理');
    console.log('✓ 现在会显示完整的错误信息和堆栈跟踪');
} else {
    console.log('⚠️  未找到 executeCode 函数，可能已经被修改');
}

console.log('\n=== 错误处理优化完成 ===');
console.log('\n优化内容：');
console.log('1. 在 catch 块中输出完整的错误信息和堆栈跟踪');
console.log('2. 将后端返回的具体错误显示给用户');
console.log('3. 提供更详细的错误提示信息');
console.log('\n现在代码执行失败时会显示详细的错误信息，便于调试和修复问题。');
