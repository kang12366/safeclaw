const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// 文件路径
const tauriConfPath = path.join(__dirname, 'src-tauri', 'tauri.conf.json');
const llmServicePath = path.join(__dirname, 'src', 'services', 'llm.ts');
const chatContextPath = path.join(__dirname, 'src', 'contexts', 'ChatContext.tsx');

function log(message) {
    console.log(`[${new Date().toISOString()}] ${message}`);
}

function backupFile(filePath) {
    const backupPath = `${filePath}.backup.${new Date().toISOString().replace(/[:.]/g, '-')}`;
    fs.copyFileSync(filePath, backupPath);
    log(`备份文件已创建: ${backupPath}`);
    return backupPath;
}

function checkOllamaService() {
    log('=== 检查 Ollama 服务状态 ===');
    try {
        const output = execSync('ollama list', { encoding: 'utf8' });
        log('Ollama 服务正在运行');
        log('可用模型:');
        log(output);
        return true;
    } catch (error) {
        log('Ollama 服务未运行或未安装');
        log('请运行以下命令启动 Ollama:');
        log('ollama serve');
        log('然后确保已拉取模型:');
        log('ollama pull deepseek-r1:8b');
        return false;
    }
}

function fixTauriConfig() {
    log('=== 修复 Tauri HTTP 配置 ===');
    try {
        const content = fs.readFileSync(tauriConfPath, 'utf8');
        const config = JSON.parse(content);
        
        backupFile(tauriConfPath);
        
        // Tauri v2 使用 capabilities 系统，不需要 allowlist
        log('Tauri v2 使用 capabilities 系统管理权限，已跳过 allowlist 配置');
        
        return true;
    } catch (error) {
        log(`修复 Tauri 配置失败: ${error.message}`);
        return false;
    }
}

function fixLLMService() {
    log('=== 修复 LLM 服务配置 ===');
    try {
        let content = fs.readFileSync(llmServicePath, 'utf8');
        backupFile(llmServicePath);
        
        // 强制修改 baseUrl 为 http://127.0.0.1:11434
        const oldBaseUrlRegex = /baseUrl:\s*'[^']+'/;
        content = content.replace(oldBaseUrlRegex, "baseUrl: 'http://127.0.0.1:11434'");
        log('已强制设置 baseUrl 为 http://127.0.0.1:11434');
        
        // 注释掉 loadConfig 方法中的配置读取部分
        const loadConfigStart = content.indexOf('async loadConfig(): Promise<void> {');
        if (loadConfigStart !== -1) {
            const methodEnd = content.indexOf('}', loadConfigStart);
            if (methodEnd !== -1) {
                const methodContent = content.substring(loadConfigStart, methodEnd + 1);
                const commentedMethod = methodContent
                    .split('\n')
                    .map(line => line.trim() === '' ? line : `// ${line}`)
                    .join('\n');
                content = content.replace(methodContent, commentedMethod);
                log('已注释掉 loadConfig 方法中的配置读取');
            }
        }
        
        fs.writeFileSync(llmServicePath, content, 'utf8');
        return true;
    } catch (error) {
        log(`修复 LLM 服务失败: ${error.message}`);
        return false;
    }
}

function addDebugLogs() {
    log('=== 添加调试日志 ===');
    try {
        let content = fs.readFileSync(chatContextPath, 'utf8');
        backupFile(chatContextPath);
        
        // 在 sendMessage 函数中添加调试日志
        const sendMessageRegex = /(const\s+sendMessage\s*=\s*async\s*\([^)]*\)\s*=>\s*\{)/;
        const debugLog = `
    console.log('=== 发送消息调试信息 ===');
    console.log('LLM 配置:', llmService.getConfig());
    console.log('使用的 baseUrl:', llmService.getConfig().baseUrl);
    console.log('选择的文件数量:', selectedFiles.length);`;
        
        if (sendMessageRegex.test(content)) {
            content = content.replace(sendMessageRegex, `$1${debugLog}`);
            log('已在 sendMessage 中添加调试日志');
        }
        
        fs.writeFileSync(chatContextPath, content, 'utf8');
        return true;
    } catch (error) {
        log(`添加调试日志失败: ${error.message}`);
        return false;
    }
}

function fixOllamaConnection() {
    log('=== 开始修复 Ollama 连接问题 ===');
    
    let allSuccess = true;
    
    // 1. 检查 Ollama 服务
    const ollamaRunning = checkOllamaService();
    if (!ollamaRunning) {
        log('警告: Ollama 服务未运行');
    }
    
    // 2. 修复 Tauri 配置
    if (!fixTauriConfig()) {
        allSuccess = false;
    }
    
    // 3. 修复 LLM 服务配置
    if (!fixLLMService()) {
        allSuccess = false;
    }
    
    // 4. 添加调试日志
    if (!addDebugLogs()) {
        allSuccess = false;
    }
    
    log('=== 修复完成 ===');
    log('请按以下步骤测试:');
    log('1. 确保 Ollama 服务正在运行: ollama serve');
    log('2. 确保已拉取模型: ollama pull deepseek-r1:8b');
    log('3. 重启应用: npm run tauri dev');
    log('4. 在应用中发送消息，查看控制台调试信息');
    log('5. 如果连接成功，可以逐步恢复配置读取功能');
    
    return allSuccess;
}

// 执行修复
const success = fixOllamaConnection();
process.exit(success ? 0 : 1);
