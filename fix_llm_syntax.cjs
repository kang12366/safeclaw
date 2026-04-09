const fs = require('fs');
const path = require('path');

// 文件路径
const llmServicePath = path.join(__dirname, 'src', 'services', 'llm.ts');

function log(message) {
    console.log(`[${new Date().toISOString()}] ${message}`);
}

function backupFile(filePath) {
    const backupPath = `${filePath}.backup.${new Date().toISOString().replace(/[:.]/g, '-')}`;
    fs.copyFileSync(filePath, backupPath);
    log(`备份文件已创建: ${backupPath}`);
    return backupPath;
}

function fixLLMSyntax() {
    log('=== 开始修复 llm.ts 语法错误 ===');
    
    try {
        let content = fs.readFileSync(llmServicePath, 'utf8');
        backupFile(llmServicePath);
        
        // 找到 loadConfig 方法
        const loadConfigStart = content.indexOf('// async loadConfig(): Promise<void> {');
        if (loadConfigStart !== -1) {
            // 找到方法结束位置
            const methodEnd = content.indexOf('  }', loadConfigStart);
            if (methodEnd !== -1) {
                const methodEndPos = methodEnd + 3; // 包含 closing brace
                
                // 获取整个方法内容
                const methodContent = content.substring(loadConfigStart, methodEndPos);
                
                // 将整个方法注释掉
                const commentedMethod = methodContent
                    .split('\n')
                    .map(line => `// ${line}`)
                    .join('\n');
                
                // 替换原方法
                content = content.replace(methodContent, commentedMethod);
                log('已修复 loadConfig 方法的注释语法');
            }
        }
        
        fs.writeFileSync(llmServicePath, content, 'utf8');
        log('文件已保存');
        
        return true;
        
    } catch (error) {
        log(`修复过程中发生错误: ${error.message}`);
        return false;
    }
}

// 执行修复
const success = fixLLMSyntax();
process.exit(success ? 0 : 1);
