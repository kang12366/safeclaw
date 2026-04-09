const fs = require('fs');
const path = require('path');

// 文件路径
const capabilitiesPath = path.join(__dirname, 'src-tauri', 'capabilities', 'main.json');

function log(message) {
    console.log(`[${new Date().toISOString()}] ${message}`);
}

function backupFile(filePath) {
    const backupPath = `${filePath}.backup.${new Date().toISOString().replace(/[:.]/g, '-')}`;
    fs.copyFileSync(filePath, backupPath);
    log(`备份文件已创建: ${backupPath}`);
    return backupPath;
}

function fixCapabilitiesHttp() {
    log('=== 开始修复 capabilities HTTP 权限 ===');
    
    try {
        const content = fs.readFileSync(capabilitiesPath, 'utf8');
        const config = JSON.parse(content);
        
        backupFile(capabilitiesPath);
        
        // 检查 permissions 数组是否存在
        if (!config.permissions || !Array.isArray(config.permissions)) {
            config.permissions = [];
        }
        
        // 需要添加的权限
        const requiredPermissions = ['http:default', 'http:allow-fetch'];
        
        // 添加缺失的权限
        let addedCount = 0;
        requiredPermissions.forEach(permission => {
            if (!config.permissions.includes(permission)) {
                config.permissions.push(permission);
                addedCount++;
            }
        });
        
        if (addedCount > 0) {
            log(`已添加 ${addedCount} 个 HTTP 权限`);
            
            // 保存修改后的配置
            fs.writeFileSync(capabilitiesPath, JSON.stringify(config, null, 2), 'utf8');
            log('capabilities/main.json 文件已保存');
        } else {
            log('所有 HTTP 权限已存在');
        }
        
        log('=== 修复完成 ===');
        log('请重启应用测试: npm run tauri dev');
        
        return true;
        
    } catch (error) {
        log(`修复过程中发生错误: ${error.message}`);
        return false;
    }
}

// 执行修复
const success = fixCapabilitiesHttp();
process.exit(success ? 0 : 1);
