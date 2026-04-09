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

function fixLLMFinal() {
    log('=== 开始最终修复 llm.ts 语法错误 ===');
    
    try {
        let content = fs.readFileSync(llmServicePath, 'utf8');
        backupFile(llmServicePath);
        
        // 修复第96行的注释
        content = content.replace('//   // 保存配置到后端', '  // 保存配置到后端');
        
        // 确保 saveConfig 方法没有被注释
        content = content.replace('//   async saveConfig', '  async saveConfig');
        
        fs.writeFileSync(llmServicePath, content, 'utf8');
        log('已修复第96行的注释问题');
        
        return true;
        
    } catch (error) {
        log(`修复过程中发生错误: ${error.message}`);
        return false;
    }
}

// 执行修复
const success = fixLLMFinal();
process.exit(success ? 0 : 1);
