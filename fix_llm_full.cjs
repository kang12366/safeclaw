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

function fixLLMFull() {
    log('=== 开始彻底修复 llm.ts 语法错误 ===');
    
    try {
        let content = fs.readFileSync(llmServicePath, 'utf8');
        backupFile(llmServicePath);
        
        // 找到 loadConfig 方法的开始
        const loadConfigStart = content.indexOf('// 从后端加载配置');
        if (loadConfigStart !== -1) {
            // 找到下一个方法的开始位置（saveConfig）
            const nextMethodStart = content.indexOf('// 保存配置到后端', loadConfigStart);
            if (nextMethodStart !== -1) {
                // 获取需要注释的内容范围
                const methodContent = content.substring(loadConfigStart, nextMethodStart);
                
                // 创建正确的注释内容
                const commentedContent = methodContent
                    .split('\n')
                    .map(line => `// ${line}`)
                    .join('\n');
                
                // 替换内容
                content = content.replace(methodContent, commentedContent);
                log('已彻底修复 loadConfig 方法的注释');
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
const success = fixLLMFull();
process.exit(success ? 0 : 1);
