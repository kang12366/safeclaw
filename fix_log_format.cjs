const fs = require('fs');
const path = require('path');

// 文件路径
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

function fixLogFormat() {
    log('=== 开始修复日志格式 ===');
    
    try {
        // 读取文件内容
        let content = fs.readFileSync(chatContextPath, 'utf8');
        backupFile(chatContextPath);
        
        // 修复日志格式
        const oldPattern = `console.log('是否为函数:', typeof invoke === 'function');console.log('=== 开始执行代码 ===')`;
        const newPattern = `console.log('是否为函数:', typeof invoke === 'function');
    console.log('=== 开始执行代码 ===')`;
        
        if (content.includes(oldPattern)) {
            content = content.replace(oldPattern, newPattern);
            fs.writeFileSync(chatContextPath, content, 'utf8');
            log('已修复日志格式');
            
            // 重新构建
            const { execSync } = require('child_process');
            execSync('npm run build', { stdio: 'inherit', cwd: __dirname });
            log('重新构建成功');
            
            return true;
        } else {
            log('未找到需要修复的日志格式');
            return false;
        }
        
    } catch (error) {
        log(`修复过程中发生错误: ${error.message}`);
        return false;
    }
}

// 执行修复
const success = fixLogFormat();
process.exit(success ? 0 : 1);
