const fs = require('fs');
const path = require('path');

console.log('=== SafeClaw 添加打开沙箱目录按钮脚本 v2 (Tauri v2) ===');
console.log('开始添加打开沙箱临时目录功能...\n');

const projectRoot = __dirname;

// 1. 修改 sandbox.rs，添加 open_temp_dir 命令
console.log('1. 修改 sandbox.rs，添加 open_temp_dir 命令');
const sandboxPath = path.join(projectRoot, 'src-tauri', 'src', 'sandbox.rs');
const sandboxBackupPath = sandboxPath + '.backup';

let sandboxContent = fs.readFileSync(sandboxPath, 'utf8');

// 备份文件
if (!fs.existsSync(sandboxBackupPath)) {
    fs.writeFileSync(sandboxBackupPath, sandboxContent);
    console.log('   ✓ 已备份 sandbox.rs');
}

// 检查是否已经有 Manager 导入
if (!sandboxContent.includes('use tauri::Manager')) {
    sandboxContent = sandboxContent.replace(
        'use tauri::command;',
        'use tauri::command;\nuse tauri::Manager;'
    );
    console.log('   ✓ 已添加 tauri::Manager 导入');
}

// 添加 open_temp_dir 命令
const openTempDirCommand = `

#[command]
pub async fn open_temp_dir(app_handle: tauri::AppHandle) -> Result<String, String> {
    println!("开始打开沙箱临时目录");
    
    // 获取应用数据目录并创建临时目录
    let temp_dir = app_handle.path().app_data_dir()
        .map_err(|e| format!("获取应用数据目录失败: {}", e))?
        .join("temp");
    
    // 确保临时目录存在
    if let Err(e) = std::fs::create_dir_all(&temp_dir) {
        println!("创建临时目录失败: {}", e);
        return Err(format!("创建临时目录失败: {}", e));
    }
    
    println!("沙箱临时目录: {}", temp_dir.to_string_lossy());
    
    // 根据操作系统选择打开命令
    let result = if cfg!(target_os = "windows") {
        std::process::Command::new("explorer")
            .arg(temp_dir.to_str().ok_or("路径转换失败")?)
            .spawn()
            .map_err(|e| format!("执行 explorer 失败: {}", e))
    } else if cfg!(target_os = "macos") {
        std::process::Command::new("open")
            .arg(temp_dir.to_str().ok_or("路径转换失败")?)
            .spawn()
            .map_err(|e| format!("执行 open 失败: {}", e))
    } else {
        std::process::Command::new("xdg-open")
            .arg(temp_dir.to_str().ok_or("路径转换失败")?)
            .spawn()
            .map_err(|e| format!("执行 xdg-open 失败: {}", e))
    };
    
    match result {
        Ok(_) => {
            println!("成功打开沙箱临时目录");
            Ok("成功打开沙箱临时目录".to_string())
        },
        Err(e) => {
            println!("打开沙箱临时目录失败: {}", e);
            Err(e)
        }
    }
}`;

// 在文件末尾添加命令（如果不存在）
if (!sandboxContent.includes('open_temp_dir')) {
    sandboxContent += openTempDirCommand;
    fs.writeFileSync(sandboxPath, sandboxContent);
    console.log('   ✓ 已添加 open_temp_dir 命令');
} else {
    console.log('   ⚠️  open_temp_dir 命令已存在，跳过');
}

// 2. 修改 main.rs，导入并注册 open_temp_dir 命令
console.log('\n2. 修改 main.rs，导入并注册 open_temp_dir 命令');
const mainPath = path.join(projectRoot, 'src-tauri', 'src', 'main.rs');
const mainBackupPath = mainPath + '.backup';

let mainContent = fs.readFileSync(mainPath, 'utf8');

// 备份文件
if (!fs.existsSync(mainBackupPath)) {
    fs.writeFileSync(mainBackupPath, mainContent);
    console.log('   ✓ 已备份 main.rs');
}

// 检查并添加导入
if (!mainContent.includes('open_temp_dir')) {
    // 找到 sandbox 导入
    const sandboxImportRegex = /use sandbox::([^;]+);/;
    const match = mainContent.match(sandboxImportRegex);
    
    if (match) {
        const existingImports = match[1];
        if (!existingImports.includes('open_temp_dir')) {
            const newImports = existingImports.includes('{') 
                ? existingImports.replace('{', '{ open_temp_dir, ')
                : `{ ${existingImports}, open_temp_dir }`;
            mainContent = mainContent.replace(
                sandboxImportRegex,
                `use sandbox::${newImports};`
            );
            console.log('   ✓ 已添加 open_temp_dir 导入');
        }
    } else {
        // 如果没有找到现有的 sandbox 导入，添加新的导入
        const useRegex = /use sandbox::([^;]+);/;
        if (!mainContent.match(useRegex)) {
            mainContent = mainContent.replace(
                /mod sandbox;/,
                'mod sandbox;\nuse sandbox::{open_temp_dir};'
            );
            console.log('   ✓ 已添加 open_temp_dir 导入');
        }
    }
    
    // 检查并添加到 invoke_handler
    if (!mainContent.includes('open_temp_dir')) {
        const invokeHandlerRegex = /invoke_handler\(tauri::generate_handler!\[\s*([^\]]*)\s*\]\)/s;
        const handlerMatch = mainContent.match(invokeHandlerRegex);
        
        if (handlerMatch) {
            const existingHandlers = handlerMatch[1];
            if (!existingHandlers.includes('open_temp_dir')) {
                const newHandlers = existingHandlers ? `${existingHandlers},\n            open_temp_dir` : 'open_temp_dir';
                mainContent = mainContent.replace(
                    invokeHandlerRegex,
                    `invoke_handler(tauri::generate_handler![\n            ${newHandlers}\n        ])`
                );
                console.log('   ✓ 已注册 open_temp_dir 命令');
            }
        }
    }
    
    fs.writeFileSync(mainPath, mainContent);
} else {
    console.log('   ⚠️  open_temp_dir 已在 main.rs 中注册，跳过');
}

// 3. 修改 Settings.tsx，添加打开沙箱目录按钮
console.log('\n3. 修改 Settings.tsx，添加打开沙箱目录按钮');
const settingsPath = path.join(projectRoot, 'src', 'components', 'Settings', 'Settings.tsx');
const settingsBackupPath = settingsPath + '.backup';

if (fs.existsSync(settingsPath)) {
    let settingsContent = fs.readFileSync(settingsPath, 'utf8');
    
    // 备份文件
    if (!fs.existsSync(settingsBackupPath)) {
        fs.writeFileSync(settingsBackupPath, settingsContent);
        console.log('   ✓ 已备份 Settings.tsx');
    }
    
    // 检查是否需要添加 invoke 导入
    if (!settingsContent.includes("import { invoke } from '@tauri-apps/api/core'")) {
        const importRegex = /import React.*from 'react';/;
        settingsContent = settingsContent.replace(
            importRegex,
            "import React from 'react';\nimport { invoke } from '@tauri-apps/api/core';"
        );
        console.log('   ✓ 已添加 invoke 导入');
    }
    
    // 添加打开沙箱目录按钮
    const openSandboxButton = `
            <button
              onClick={async () => {
                try {
                  await invoke('open_temp_dir');
                } catch (error) {
                  console.error('打开沙箱目录失败:', error);
                }
              }}
              className={styles.saveButton}
            >
              打开沙箱目录
            </button>`;
    
    // 查找按钮组位置插入按钮
    if (!settingsContent.includes('打开沙箱目录')) {
        const buttonGroupRegex = /(<div className={styles\.buttonGroup}>[\s\S]*?<\/div>)/;
        const buttonGroupMatch = settingsContent.match(buttonGroupRegex);
        
        if (buttonGroupMatch) {
            const buttonGroup = buttonGroupMatch[1];
            // 在保存按钮后插入新按钮
            const newButtonGroup = buttonGroup.replace(
                /(<button[^>]*className={styles\.saveButton}[^>]*>[\s\S]*?保存设置[\s\S]*?<\/button>)/,
                '$1' + openSandboxButton
            );
            settingsContent = settingsContent.replace(buttonGroup, newButtonGroup);
            console.log('   ✓ 已添加打开沙箱目录按钮');
        } else {
            console.log('   ⚠️  未找到按钮组，跳过按钮添加');
        }
        
        fs.writeFileSync(settingsPath, settingsContent);
    } else {
        console.log('   ⚠️  打开沙箱目录按钮已存在，跳过');
    }
} else {
    console.log('   ⚠️  Settings.tsx 文件不存在');
}

// 4. 配置 Tauri v2 capabilities（创建或修改 default.json）
console.log('\n4. 配置 Tauri v2 capabilities');
const capabilitiesDir = path.join(projectRoot, 'src-tauri', 'capabilities');
const defaultCapabilitiesPath = path.join(capabilitiesDir, 'default.json');
const defaultCapabilitiesBackupPath = defaultCapabilitiesPath + '.backup';

// 确保 capabilities 目录存在
if (!fs.existsSync(capabilitiesDir)) {
    fs.mkdirSync(capabilitiesDir, { recursive: true });
    console.log('   ✓ 已创建 capabilities 目录');
}

if (fs.existsSync(defaultCapabilitiesPath)) {
    let capabilitiesContent = fs.readFileSync(defaultCapabilitiesPath, 'utf8');
    
    // 备份文件
    if (!fs.existsSync(defaultCapabilitiesBackupPath)) {
        fs.writeFileSync(defaultCapabilitiesBackupPath, capabilitiesContent);
        console.log('   ✓ 已备份 default.json');
    }
    
    // 添加 shell:allow-open 权限
    if (!capabilitiesContent.includes('shell:allow-open')) {
        capabilitiesContent = capabilitiesContent.replace(
            /("permissions":\s*\[\s*)([^]]*)(\s*\])/s,
            (match, before, existingPermissions, after) => {
                const newPermissions = existingPermissions 
                    ? `${existingPermissions},\n    "shell:allow-open"`
                    : '"shell:allow-open"';
                return `${before}${newPermissions}${after}`;
            }
        );
        
        fs.writeFileSync(defaultCapabilitiesPath, capabilitiesContent);
        console.log('   ✓ 已添加 shell:allow-open 权限到 default.json');
    } else {
        console.log('   ⚠️  shell:allow-open 权限已存在，跳过');
    }
} else {
    // 创建 default.json 文件
    const defaultCapabilitiesContent = {
        "identifier": "default",
        "description": "Capability for the main window",
        "windows": ["main"],
        "permissions": [
            "core:default",
            "shell:allow-open"
        ]
    };
    
    fs.writeFileSync(defaultCapabilitiesPath, JSON.stringify(defaultCapabilitiesContent, null, 2));
    console.log('   ✓ 已创建 default.json 并添加 shell:allow-open 权限');
}

// 5. 检查并移除 tauri.conf.json 中的旧 allowlist
console.log('\n5. 检查并移除 tauri.conf.json 中的旧 allowlist');
const tauriConfPath = path.join(projectRoot, 'src-tauri', 'tauri.conf.json');
const tauriConfBackupPath = tauriConfPath + '.backup';

let tauriConfContent = fs.readFileSync(tauriConfPath, 'utf8');

// 备份文件
if (!fs.existsSync(tauriConfBackupPath)) {
    fs.writeFileSync(tauriConfBackupPath, tauriConfContent);
    console.log('   ✓ 已备份 tauri.conf.json');
}

// 移除旧的 allowlist 配置
if (tauriConfContent.includes('allowlist')) {
    // 移除 app.allowlist
    tauriConfContent = tauriConfContent.replace(
        /,\s*"allowlist":\s*{[^}]*}/g,
        ''
    );
    
    // 移除根级别的 allowlist
    tauriConfContent = tauriConfContent.replace(
        /"allowlist":\s*{[^}]*},\s*/g,
        ''
    );
    
    fs.writeFileSync(tauriConfPath, tauriConfContent);
    console.log('   ✓ 已移除旧的 allowlist 配置');
} else {
    console.log('   ⚠️  tauri.conf.json 中没有 allowlist 配置，跳过');
}

console.log('\n=== 添加打开沙箱目录按钮 v2 完成 ===');
console.log('\n修改内容：');
console.log('1. 在 sandbox.rs 中添加了 open_temp_dir 命令');
console.log('2. 在 main.rs 中导入并注册了 open_temp_dir 命令');
console.log('3. 在 Settings.tsx 中添加了"打开沙箱目录"按钮');
console.log('4. 在 capabilities/default.json 中添加了 shell:allow-open 权限');
console.log('5. 移除了 tauri.conf.json 中的旧 allowlist 配置');
console.log('\n请执行 npm run tauri dev 测试"打开沙箱目录"按钮功能。');