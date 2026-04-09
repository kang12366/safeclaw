const fs = require('fs');
const path = require('path');

// 文件路径
const sandboxPath = path.join(__dirname, 'src-tauri', 'src', 'sandbox.rs');

function log(message) {
    console.log(`[${new Date().toISOString()}] ${message}`);
}

function backupFile(filePath) {
    const backupPath = `${filePath}.backup.${new Date().toISOString().replace(/[:.]/g, '-')}`;
    fs.copyFileSync(filePath, backupPath);
    log(`备份文件已创建: ${backupPath}`);
    return backupPath;
}

function fixWindowsTempPath() {
    log('=== 开始修复 Windows 临时路径权限问题 ===');
    
    try {
        // 检查文件是否存在
        if (!fs.existsSync(sandboxPath)) {
            log(`错误: 文件不存在 - ${sandboxPath}`);
            return false;
        }
        
        // 读取文件内容
        let content = fs.readFileSync(sandboxPath, 'utf8');
        log('读取文件成功');
        
        // 备份原文件
        backupFile(sandboxPath);
        
        // 检查是否已经包含 std::env 导入
        const hasEnvImport = content.includes('use std::env;');
        
        if (!hasEnvImport) {
            log('添加 std::env 导入');
            // 在现有的 use 语句后添加
            content = content.replace(
                /use std::path::Path;/,
                'use std::path::Path;\nuse std::env;'
            );
        }
        
        // 修复临时目录路径
        const oldTempDirCode = `  // 创建临时目录
  let temp_dir = Path::new("/tmp/safeclaw");`;
        
        const newTempDirCode = `  // 创建临时目录
  let temp_dir = std::env::temp_dir().join("safeclaw");`;
        
        if (content.includes(oldTempDirCode)) {
            content = content.replace(oldTempDirCode, newTempDirCode);
            log('已修复临时目录路径，使用系统临时目录');
        } else {
            log('未找到需要修复的临时目录代码');
        }
        
        // 保存修改后的内容
        fs.writeFileSync(sandboxPath, content, 'utf8');
        log('文件保存成功');
        log('=== 修复完成 ===');
        return true;
        
    } catch (error) {
        log(`修复过程中发生错误: ${error.message}`);
        return false;
    }
}

// 执行修复
const success = fixWindowsTempPath();
process.exit(success ? 0 : 1);
