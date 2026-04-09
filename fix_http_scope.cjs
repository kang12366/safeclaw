const fs = require('fs');
const path = require('path');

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
    log('=== 开始修复 Tauri HTTP Scope 配置 ===');
    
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
        
        // Tauri v2 使用 capabilities 系统，需要在 capabilities/main.json 中配置
        log('检测到 Tauri v2 配置格式');
        log('在 Tauri v2 中，HTTP 权限通过 capabilities 系统管理');
        
        // 修改 capabilities/main.json
        const capabilitiesPath = path.join(__dirname, 'src-tauri', 'capabilities', 'main.json');
        if (fs.existsSync(capabilitiesPath)) {
            log(`修改 capabilities 文件: ${capabilitiesPath}`);
            
            const capabilitiesContent = fs.readFileSync(capabilitiesPath, 'utf8');
            let capabilitiesConfig = JSON.parse(capabilitiesContent);
            
            // 备份 capabilities 文件
            backupFile(capabilitiesPath);
            
            // 确保 permissions 存在
            if (!capabilitiesConfig.permissions) {
                capabilitiesConfig.permissions = [];
            }
            
            // 查找 http:scope 配置
            let httpScopeIndex = capabilitiesConfig.permissions.findIndex(
                (perm) => perm.identifier === 'http:scope'
            );
            
            if (httpScopeIndex === -1) {
                // 添加新的 http:scope 配置
                capabilitiesConfig.permissions.push({
                    "identifier": "http:scope",
                    "allow": [
                        "http://localhost:11434/**",
                        "https://api.deepseek.com/**"
                    ]
                });
                log('已添加 http:scope 配置');
            } else {
                // 更新现有配置
                capabilitiesConfig.permissions[httpScopeIndex] = {
                    "identifier": "http:scope",
                    "allow": [
                        "http://localhost:11434/**",
                        "https://api.deepseek.com/**"
                    ]
                };
                log('已更新 http:scope 配置');
            }
            
            // 保存修改后的 capabilities 配置
            fs.writeFileSync(capabilitiesPath, JSON.stringify(capabilitiesConfig, null, 2), 'utf8');
            log('capabilities/main.json 已更新');
        } else {
            log(`警告: 找不到 capabilities 文件 ${capabilitiesPath}`);
        }
        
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
    log('1. 启动 Ollama 服务');
    log('2. 运行应用:');
    log('   npm run tauri dev');
    log('');
    log('3. 在应用中测试 AI 功能');
}

function main() {
    log('=== SafeClaw HTTP Scope 修复脚本 ===');
    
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
