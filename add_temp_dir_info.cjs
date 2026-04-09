const fs = require('fs');
const path = require('path');

console.log('=== SafeClaw 添加临时目录信息脚本 ===');
console.log('开始添加临时目录信息功能...\n');

const projectRoot = __dirname;

// 1. 修改 sandbox.rs，添加 get_temp_dir 命令
console.log('1. 修改 sandbox.rs，添加 get_temp_dir 命令');
const sandboxPath = path.join(projectRoot, 'src-tauri', 'src', 'sandbox.rs');
const sandboxBackupPath = sandboxPath + '.backup';

let sandboxContent = fs.readFileSync(sandboxPath, 'utf8');

// 备份文件
if (!fs.existsSync(sandboxBackupPath)) {
    fs.writeFileSync(sandboxBackupPath, sandboxContent);
    console.log('   ✓ 已备份 sandbox.rs');
}

// 添加 get_temp_dir 命令
const getTempDirCommand = `
#[command]
pub async fn get_temp_dir(app_handle: tauri::AppHandle) -> Result<String, String> {
    println!("开始获取临时目录路径");
    
    // 获取应用数据目录并创建临时目录
    let temp_dir = app_handle.path().app_data_dir()
        .map_err(|e| format!("获取应用数据目录失败: {}", e))?
        .join("temp");
    
    // 确保临时目录存在
    if let Err(e) = std::fs::create_dir_all(&temp_dir) {
        println!("创建临时目录失败: {}", e);
        return Err(format!("创建临时目录失败: {}", e));
    }
    
    println!("临时目录: {}", temp_dir.to_string_lossy());
    Ok(temp_dir.to_string_lossy().to_string())
}`;

// 在文件末尾添加命令
if (!sandboxContent.includes('get_temp_dir')) {
    sandboxContent += getTempDirCommand;
    fs.writeFileSync(sandboxPath, sandboxContent);
    console.log('   ✓ 已添加 get_temp_dir 命令');
} else {
    console.log('   ⚠️  get_temp_dir 命令已存在，跳过');
}

// 2. 修改 main.rs，导入并注册 get_temp_dir 命令
console.log('\n2. 修改 main.rs，导入并注册 get_temp_dir 命令');
const mainPath = path.join(projectRoot, 'src-tauri', 'src', 'main.rs');
const mainBackupPath = mainPath + '.backup';

let mainContent = fs.readFileSync(mainPath, 'utf8');

// 备份文件
if (!fs.existsSync(mainBackupPath)) {
    fs.writeFileSync(mainBackupPath, mainContent);
    console.log('   ✓ 已备份 main.rs');
}

// 检查并添加导入
if (!mainContent.includes('get_temp_dir')) {
    // 找到 use sandbox:: 行
    const useSandboxRegex = /use sandbox::([^;]+);/;
    const match = mainContent.match(useSandboxRegex);
    
    if (match) {
        const existingImports = match[1];
        if (!existingImports.includes('get_temp_dir')) {
            const newImports = existingImports + ', get_temp_dir';
            mainContent = mainContent.replace(
                useSandboxRegex,
                `use sandbox::${newImports};`
            );
            console.log('   ✓ 已添加 get_temp_dir 导入');
        }
    }
    
    // 检查并添加到 invoke_handler
    if (!mainContent.includes('get_temp_dir')) {
        const invokeHandlerRegex = /invoke_handler\(\s*\[([^\]]+)\]\s*\)/s;
        const handlerMatch = mainContent.match(invokeHandlerRegex);
        
        if (handlerMatch) {
            const existingHandlers = handlerMatch[1];
            if (!existingHandlers.includes('get_temp_dir')) {
                const newHandlers = existingHandlers + ',\n            get_temp_dir';
                mainContent = mainContent.replace(
                    invokeHandlerRegex,
                    `invoke_handler([${newHandlers}] )`
                );
                console.log('   ✓ 已注册 get_temp_dir 命令');
            }
        }
    }
    
    fs.writeFileSync(mainPath, mainContent);
} else {
    console.log('   ⚠️  get_temp_dir 已在 main.rs 中注册，跳过');
}

// 3. 修改 ChatContext.tsx，在 executeCode 中调用 get_temp_dir
console.log('\n3. 修改 ChatContext.tsx，添加临时目录信息显示');
const chatContextPath = path.join(projectRoot, 'src', 'contexts', 'ChatContext.tsx');
const chatContextBackupPath = chatContextPath + '.backup';

if (fs.existsSync(chatContextPath)) {
    let chatContextContent = fs.readFileSync(chatContextPath, 'utf8');
    
    // 备份文件
    if (!fs.existsSync(chatContextBackupPath)) {
        fs.writeFileSync(chatContextBackupPath, chatContextContent);
        console.log('   ✓ 已备份 ChatContext.tsx');
    }
    
    // 检查是否需要添加 invoke 导入
    if (!chatContextContent.includes("import { invoke } from '@tauri-apps/api/core'")) {
        const importRegex = /import React.*from 'react';/;
        chatContextContent = chatContextContent.replace(
            importRegex,
            "import React from 'react';\nimport { invoke } from '@tauri-apps/api/core';"
        );
        console.log('   ✓ 已添加 invoke 导入');
    }
    
    // 修改文件操作提示部分，使用动态获取的临时目录路径
    const fileOperationHintPattern = /\/\/ 如果代码涉及文件操作，提示用户文件位置[\s\S]*?}\n\n      const resultMessage: Message = {/s;
    const match = chatContextContent.match(fileOperationHintPattern);
    
    if (match) {
        const originalHint = match[0];
        
        // 创建新的文件操作提示部分
        const newHint = `// 如果代码涉及文件操作，提示用户文件位置
      if (code.includes('open(') || code.includes('write') || code.includes('save') || code.includes('file') || code.includes('mkdir')) {
        try {
          const tempDir = await invoke('get_temp_dir');
          resultContent += '\\n\\n📁 文件保存位置：\\n';
          resultContent += '生成的文件保存在：' + tempDir;
        } catch (error) {
          console.error('获取临时目录失败:', error);
          resultContent += '\\n\\n📁 文件保存位置提示：\\n';
          resultContent += '生成的文件保存在沙箱临时目录中。\\n';
          resultContent += '在 Windows 上：%APPDATA%\\\\SafeClaw\\\\temp\\n';
          resultContent += '在 macOS 上：~/Library/Application Support/SafeClaw/temp\\n';
          resultContent += '在 Linux 上：~/.config/safeclaw/temp';
        }
      }

      const resultMessage: Message = {`;
        
        chatContextContent = chatContextContent.replace(originalHint, newHint);
        fs.writeFileSync(chatContextPath, chatContextContent);
        console.log('   ✓ 已修改文件操作提示，添加动态临时目录路径');
    } else {
        console.log('   ⚠️  未找到文件操作提示部分，跳过修改');
    }
} else {
    console.log('   ⚠️  ChatContext.tsx 文件不存在');
}

console.log('\n=== 添加临时目录信息功能完成 ===');
console.log('\n修改内容：');
console.log('1. 在 sandbox.rs 中添加了 get_temp_dir 命令');
console.log('2. 在 main.rs 中导入并注册了 get_temp_dir 命令');
console.log('3. 在 ChatContext.tsx 中修改了文件操作提示，添加动态临时目录路径');
console.log('\n请重启应用测试功能。');
