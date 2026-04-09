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

function fixTauriHttp() {
    log('=== 开始修复 Tauri HTTP 权限配置 ===');
    
    try {
        // 检查文件是否存在
        if (!fs.existsSync(tauriConfPath)) {
            log(`错误: 文件不存在 - ${tauriConfPath}`);
            return false;
        }
        
        // 读取文件内容
        const content = fs.readFileSync(tauriConfPath, 'utf8');
        const config = JSON.parse(content);
        
        // 备份原文件
        backupFile(tauriConfPath);
        
        // 检查并添加 allowlist 配置
        if (!config.app) {
            log('错误: app 配置不存在');
            return false;
        }
        
        // 确保 allowlist 对象存在
        if (!config.app.allowlist) {
            config.app.allowlist = {};
            log('已创建 allowlist 配置');
        }
        
        // 确保 http 对象存在
        if (!config.app.allowlist.http) {
            config.app.allowlist.http = {};
            log('已创建 http 配置');
        }
        
        // 设置 http.all 为 true
        config.app.allowlist.http.all = true;
        log('已设置 allowlist.http.all = true');
        
        // 保存修改后的配置
        fs.writeFileSync(tauriConfPath, JSON.stringify(config, null, 2), 'utf8');
        log('配置文件已保存');
        
        // 显示提示信息
        log('=== 修复完成 ===');
        log('请运行以下命令测试:');
        log('npm run tauri dev');
        log('然后在 Tauri 窗口中测试 AI 连接功能');
        
        return true;
        
    } catch (error) {
        log(`修复过程中发生错误: ${error.message}`);
        return false;
    }
}

// 执行修复
const success = fixTauriHttp();
process.exit(success ? 0 : 1);
