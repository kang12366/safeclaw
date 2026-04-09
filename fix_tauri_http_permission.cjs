const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

function log(message) {
    console.log(`[${new Date().toISOString()}] ${message}`);
}

function backupFile(filePath) {
    const backupPath = `${filePath}.backup.${new Date().toISOString().replace(/[:.]/g, '-')}`;
    fs.copyFileSync(filePath, backupPath);
    log(`备份文件已创建: ${backupPath}`);
    return backupPath;
}

function fixTauriConfig() {
    log('=== 开始修复 Tauri HTTP 权限配置 ===');
    
    const tauriConfPath = path.join(__dirname, 'src-tauri', 'tauri.conf.json');
    
    if (!fs.existsSync(tauriConfPath)) {
        log(`错误: 找不到配置文件 ${tauriConfPath}`);
        return false;
    }
    
    try {
        // 备份原文件
        backupFile(tauriConfPath);
        
        // 读取配置文件
        const content = fs.readFileSync(tauriConfPath, 'utf8');
        let config = JSON.parse(content);
        
        // 确保 tauri 字段存在
        if (!config.tauri) {
            log('创建 tauri 字段');
            config.tauri = {};
        }
        
        // 确保 allowlist 存在
        if (!config.tauri.allowlist) {
            log('创建 allowlist 字段');
            config.tauri.allowlist = {};
        }
        
        // 确保 http 权限存在
        if (!config.tauri.allowlist.http) {
            log('创建 http 权限配置');
            config.tauri.allowlist.http = {};
        }
        
        // 设置 http.all = true
        if (config.tauri.allowlist.http.all !== true) {
            log('设置 http.all = true');
            config.tauri.allowlist.http.all = true;
        } else {
            log('http.all 已经是 true');
        }
        
        // 确保 dialog 权限存在
        if (!config.tauri.allowlist.dialog) {
            log('创建 dialog 权限配置');
            config.tauri.allowlist.dialog = {};
        }
        
        // 设置 dialog.open = true
        if (config.tauri.allowlist.dialog.open !== true) {
            log('设置 dialog.open = true');
            config.tauri.allowlist.dialog.open = true;
        } else {
            log('dialog.open 已经是 true');
        }
        
        // 保存修改后的配置
        fs.writeFileSync(tauriConfPath, JSON.stringify(config, null, 2), 'utf8');
        log('tauri.conf.json 已更新');
        
        return true;
        
    } catch (error) {
        log(`修复配置失败: ${error.message}`);
        return false;
    }
}

function cleanCache() {
    log('=== 清理缓存目录 ===');
    
    const targetDir = path.join(__dirname, 'src-tauri', 'target');
    const viteDir = path.join(__dirname, 'node_modules', '.vite');
    
    try {
        if (fs.existsSync(targetDir)) {
            log(`删除目录: ${targetDir}`);
            fs.rmSync(targetDir, { recursive: true, force: true });
        } else {
            log(`目录不存在: ${targetDir}`);
        }
        
        if (fs.existsSync(viteDir)) {
            log(`删除目录: ${viteDir}`);
            fs.rmSync(viteDir, { recursive: true, force: true });
        } else {
            log(`目录不存在: ${viteDir}`);
        }
        
        return true;
        
    } catch (error) {
        log(`清理缓存失败: ${error.message}`);
        return false;
    }
}

function showInstructions() {
    log('=== 操作完成 ===');
    log('');
    log('请按以下步骤操作:');
    log('1. 启动 Ollama 并允许跨域访问:');
    log('   - Windows PowerShell:');
    log('     $env:OLLAMA_ORIGINS="*"; ollama serve');
    log('   - Linux/macOS:');
    log('     OLLAMA_ORIGINS="*" ollama serve');
    log('');
    log('2. 运行应用:');
    log('   npm run tauri dev');
    log('');
    log('3. 在应用中测试 AI 功能');
}

function main() {
    log('=== SafeClaw Tauri HTTP 权限修复脚本 ===');
    
    let success = true;
    
    // 1. 修复 Tauri 配置
    if (!fixTauriConfig()) {
        success = false;
    }
    
    // 2. 清理缓存
    if (!cleanCache()) {
        success = false;
    }
    
    // 3. 显示操作说明
    showInstructions();
    
    process.exit(success ? 0 : 1);
}

// 执行主函数
main();
