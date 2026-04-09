const fs = require('fs');
const path = require('path');

// 文件路径
const tauriConfPath = path.join(__dirname, 'src-tauri', 'tauri.conf.json');
const cargoTomlPath = path.join(__dirname, 'src-tauri', 'Cargo.toml');
const mainRsPath = path.join(__dirname, 'src-tauri', 'src', 'main.rs');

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
    log('=== 修复 tauri.conf.json HTTP 权限配置 ===');
    try {
        const content = fs.readFileSync(tauriConfPath, 'utf8');
        const config = JSON.parse(content);
        
        backupFile(tauriConfPath);
        
        // Tauri v2 使用 capabilities 系统，不需要 allowlist
        log('Tauri v2 使用 capabilities 系统管理权限，已跳过 allowlist 配置');
        log('请检查 capabilities/main.json 文件中的 HTTP 权限配置');
        
        return true;
    } catch (error) {
        log(`修复 Tauri 配置失败: ${error.message}`);
        return false;
    }
}

function checkCargoToml() {
    log('=== 检查 Cargo.toml 中的 tauri-plugin-http ===');
    try {
        const content = fs.readFileSync(cargoTomlPath, 'utf8');
        if (content.includes('tauri-plugin-http = "2"')) {
            log('tauri-plugin-http 已存在');
            return true;
        } else {
            log('警告: tauri-plugin-http 未找到');
            return false;
        }
    } catch (error) {
        log(`检查 Cargo.toml 失败: ${error.message}`);
        return false;
    }
}

function checkMainRs() {
    log('=== 检查 main.rs 中的 http 插件注册 ===');
    try {
        const content = fs.readFileSync(mainRsPath, 'utf8');
        if (content.includes('tauri_plugin_http::init()')) {
            log('tauri_plugin_http::init() 已注册');
            return true;
        } else {
            log('警告: tauri_plugin_http::init() 未找到');
            return false;
        }
    } catch (error) {
        log(`检查 main.rs 失败: ${error.message}`);
        return false;
    }
}

function fixHttpPermission() {
    log('=== 开始修复 Tauri HTTP 权限 ===');
    
    let allSuccess = true;
    
    // 1. 修复 tauri.conf.json
    if (!fixTauriConfig()) {
        allSuccess = false;
    }
    
    // 2. 检查 Cargo.toml
    if (!checkCargoToml()) {
        allSuccess = false;
    }
    
    // 3. 检查 main.rs
    if (!checkMainRs()) {
        allSuccess = false;
    }
    
    log('=== 修复完成 ===');
    log('请检查 capabilities/main.json 文件，确保包含以下权限:');
    log('- "core:default"');
    log('- "http:default"');
    log('- "http:allow-fetch"');
    log('然后重启应用测试: npm run tauri dev');
    
    return allSuccess;
}

// 执行修复
const success = fixHttpPermission();
process.exit(success ? 0 : 1);
