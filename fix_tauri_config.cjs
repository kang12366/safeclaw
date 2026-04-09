const fs = require('fs');
const path = require('path');

// 文件路径
const tauriConfPath = path.join(__dirname, 'src-tauri', 'tauri.conf.json');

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
    log('=== 开始修复 Tauri v2 配置文件 ===');
    
    try {
        // 读取文件内容
        const content = fs.readFileSync(tauriConfPath, 'utf8');
        const config = JSON.parse(content);
        
        // 备份原文件
        backupFile(tauriConfPath);
        
        // 移除错误的 allowlist 配置
        if (config.app && config.app.allowlist) {
            delete config.app.allowlist;
            log('已移除错误的 allowlist 配置');
        }
        
        // 保存修改后的配置
        fs.writeFileSync(tauriConfPath, JSON.stringify(config, null, 2), 'utf8');
        log('配置文件已保存');
        
        // 显示提示信息
        log('=== 修复完成 ===');
        log('Tauri v2 使用 capabilities 系统管理权限，不需要 allowlist 配置');
        log('请运行以下命令测试:');
        log('npm run tauri dev');
        
        return true;
        
    } catch (error) {
        log(`修复过程中发生错误: ${error.message}`);
        return false;
    }
}

// 执行修复
const success = fixTauriConfig();
process.exit(success ? 0 : 1);
