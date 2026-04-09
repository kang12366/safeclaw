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

function fixDebugLogs() {
    log('=== 开始修复重复的调试日志 ===');
    
    try {
        // 读取文件内容
        let content = fs.readFileSync(chatContextPath, 'utf8');
        backupFile(chatContextPath);
        
        // 找到 executeCode 函数
        const executeCodeMatch = content.match(/(const\s+executeCode\s*=\s*async\s*\([^)]*\)\s*=>\s*\{)([\s\S]*?)(console\.log\('=== 开始执行代码 ==='\))/);
        
        if (executeCodeMatch) {
            const beforeDebug = executeCodeMatch[1];
            const debugLogs = executeCodeMatch[2];
            const afterDebug = executeCodeMatch[3];
            
            // 移除重复的调试日志，只保留一组
            const cleanDebugLogs = `
    console.log('=== invoke 调试信息 ===');
    console.log('invoke:', invoke);
    console.log('invoke type:', typeof invoke);
    console.log('是否为函数:', typeof invoke === 'function');`;
            
            // 重新构建函数
            const fixedFunction = beforeDebug + cleanDebugLogs + afterDebug;
            
            // 替换原函数
            content = content.replace(/const\s+executeCode\s*=\s*async\s*\([^)]*\)\s*=>\s*{[\s\S]*?console\.log\('=== 开始执行代码 ==='\)/, fixedFunction);
            
            // 保存文件
            fs.writeFileSync(chatContextPath, content, 'utf8');
            log('已修复重复的调试日志');
            
            // 重新构建
            const { execSync } = require('child_process');
            execSync('npm run build', { stdio: 'inherit', cwd: __dirname });
            log('重新构建成功');
            
            return true;
        } else {
            log('未找到 executeCode 函数');
            return false;
        }
        
    } catch (error) {
        log(`修复过程中发生错误: ${error.message}`);
        return false;
    }
}

// 执行修复
const success = fixDebugLogs();
process.exit(success ? 0 : 1);
