const fs = require('fs');
const path = require('path');

console.log('=== SafeClaw 添加打开沙箱目录按钮脚本 ===');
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

// 在文件末尾添加命令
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
    // 找到 use sandbox:: 行
    const useSandboxRegex = /use sandbox::([^;]+);/;
    const match = mainContent.match(useSandboxRegex);
    
    if (match) {
        const existingImports = match[1];
        if (!existingImports.includes('open_temp_dir')) {
            const newImports = existingImports + ', open_temp_dir';
            mainContent = mainContent.replace(
                useSandboxRegex,
                `use sandbox::${newImports};`
            );
            console.log('   ✓ 已添加 open_temp_dir 导入');
        }
    }
    
    // 检查并添加到 invoke_handler
    if (!mainContent.includes('open_temp_dir')) {
        const invokeHandlerRegex = /invoke_handler\(\s*\[([^\]]+)\]\s*\)/s;
        const handlerMatch = mainContent.match(invokeHandlerRegex);
        
        if (handlerMatch) {
            const existingHandlers = handlerMatch[1];
            if (!existingHandlers.includes('open_temp_dir')) {
                const newHandlers = existingHandlers + ',\n            open_temp_dir';
                mainContent = mainContent.replace(
                    invokeHandlerRegex,
                    `invoke_handler([${newHandlers}] )`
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
            className="saveButton"
            onClick={async () => {
              try {
                await invoke('open_temp_dir');
              } catch (error) {
                console.error('打开沙箱目录失败:', error);
              }
            }}
          >
            打开沙箱目录
          </button>`;
    
    // 查找合适的位置插入按钮（在保存按钮附近）
    if (!settingsContent.includes('打开沙箱目录')) {
        const saveButtonRegex = /(<button[^>]*className="saveButton"[^>]*>[\s\S]*?保存[\s\S]*?<\/button>)/;
        const buttonMatch = settingsContent.match(saveButtonRegex);
        
        if (buttonMatch) {
            const saveButton = buttonMatch[0];
            settingsContent = settingsContent.replace(
                saveButton,
                saveButton + openSandboxButton
            );
            console.log('   ✓ 已添加打开沙箱目录按钮');
        } else {
            console.log('   ⚠️  未找到保存按钮，跳过按钮添加');
        }
        
        fs.writeFileSync(settingsPath, settingsContent);
    } else {
        console.log('   ⚠️  打开沙箱目录按钮已存在，跳过');
    }
} else {
    console.log('   ⚠️  Settings.tsx 文件不存在');
}

// 4. 配置 shell 权限
console.log('\n4. 配置 shell 权限');
const tauriConfPath = path.join(projectRoot, 'src-tauri', 'tauri.conf.json');
const tauriConfBackupPath = tauriConfPath + '.backup';

let tauriConfContent = fs.readFileSync(tauriConfPath, 'utf8');

// 备份文件
if (!fs.existsSync(tauriConfBackupPath)) {
    fs.writeFileSync(tauriConfBackupPath, tauriConfContent);
    console.log('   ✓ 已备份 tauri.conf.json');
}

// 添加 shell 权限到 capabilities/main.json
const capabilitiesPath = path.join(projectRoot, 'src-tauri', 'capabilities', 'main.json');
const capabilitiesBackupPath = capabilitiesPath + '.backup';

if (fs.existsSync(capabilitiesPath)) {
    let capabilitiesContent = fs.readFileSync(capabilitiesPath, 'utf8');
    
    // 备份文件
    if (!fs.existsSync(capabilitiesBackupPath)) {
        fs.writeFileSync(capabilitiesBackupPath, capabilitiesContent);
        console.log('   ✓ 已备份 main.json');
    }
    
    // 添加 shell:allow-open 权限
    if (!capabilitiesContent.includes('shell:allow-open')) {
        const permissionsRegex = /("permissions":\s*\[\s*)([^]]*)(\s*\])/s;
        const permissionsMatch = capabilitiesContent.match(permissionsRegex);
        
        if (permissionsMatch) {
            const before = permissionsMatch[1];
            const existingPermissions = permissionsMatch[2];
            const after = permissionsMatch[3];
            
            const newPermissions = existingPermissions + ',\n    "shell:allow-open"';
            capabilitiesContent = capabilitiesContent.replace(
                permissionsRegex,
                `${before}${newPermissions}${after}`
            );
            
            fs.writeFileSync(capabilitiesPath, capabilitiesContent);
            console.log('   ✓ 已添加 shell:allow-open 权限');
        }
    } else {
        console.log('   ⚠️  shell:allow-open 权限已存在，跳过');
    }
}

console.log('\n=== 添加打开沙箱目录按钮完成 ===');
console.log('\n修改内容：');
console.log('1. 在 sandbox.rs 中添加了 open_temp_dir 命令');
console.log('2. 在 main.rs 中导入并注册了 open_temp_dir 命令');
console.log('3. 在 Settings.tsx 中添加了"打开沙箱目录"按钮');
console.log('4. 在 capabilities/main.json 中添加了 shell:allow-open 权限');
console.log('\n请重启应用测试"打开沙箱目录"按钮功能。');