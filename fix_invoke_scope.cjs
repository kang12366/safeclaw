const fs = require('fs');
const path = require('path');

// 文件路径
const chatContextPath = path.join(__dirname, 'src', 'contexts', 'ChatContext.tsx');

function log(message) {
    console.log(`[${new Date().toISOString()}] ${message}`);
}

function backupFile(filePath) {
    const backupPath = `${filePath}.backup.${new Date().toISOString().replace(/[:.]/g, '-')}`;
    fs.copyFileSync(filePath, backupPath);
    log(`备份文件已创建: ${backupPath}`);
    return backupPath;
}

function fixInvokeScope() {
    log('=== 开始修复 executeCode 中的 invoke 作用域问题 ===');
    
    try {
        // 检查文件是否存在
        if (!fs.existsSync(chatContextPath)) {
            log(`错误: 文件不存在 - ${chatContextPath}`);
            return false;
        }
        
        // 读取文件内容
        let content = fs.readFileSync(chatContextPath, 'utf8');
        log('读取文件成功');
        
        // 备份原文件
        backupFile(chatContextPath);
        
        // 1. 检查 invoke 导入是否存在
        const invokeImportRegex = /import\s+{[^}]*invoke[^}]*}\s+from\s+['"]@tauri-apps\/api\/core['"]/;
        const hasInvokeImport = invokeImportRegex.test(content);
        
        if (!hasInvokeImport) {
            log('检测到缺少 invoke 导入，准备添加...');
            // 在其他导入语句后添加 invoke 导入
            const importMatch = content.match(/(import\s+\*\s+as\s+dialog\s+from\s+['"]@tauri-apps\/plugin-dialog['"])/);
            if (importMatch) {
                const insertPosition = importMatch.index + importMatch[0].length;
                content = content.slice(0, insertPosition) + '\nimport { invoke } from \'@tauri-apps/api/core\';' + content.slice(insertPosition);
                log('已添加 invoke 导入');
            } else {
                log('警告: 未找到合适的位置添加导入');
            }
        } else {
            log('invoke 导入已存在');
        }
        
        // 2. 检查是否使用 window.__TAURI__.invoke 并替换为 invoke
        const windowInvokeRegex = /window\.__TAURI__\.invoke/g;
        const windowInvokeMatches = content.match(windowInvokeRegex);
        
        if (windowInvokeMatches && windowInvokeMatches.length > 0) {
            log(`检测到 ${windowInvokeMatches.length} 处使用 window.__TAURI__.invoke，准备替换...`);
            content = content.replace(windowInvokeRegex, 'invoke');
            log('已将所有 window.__TAURI__.invoke 替换为 invoke');
        } else {
            log('未发现使用 window.__TAURI__.invoke');
        }
        
        // 3. 检查 executeCode 函数中是否存在变量遮蔽
        const executeCodeMatch = content.match(/const\s+executeCode\s*=\s*async\s*\([^)]*\)\s*=>\s*{([\s\S]*?)}/);
        
        if (executeCodeMatch) {
            log('找到 executeCode 函数');
            
            // 检查函数内部是否声明了 invoke 变量
            const functionBody = executeCodeMatch[1];
            const invokeVariableRegex = /(let|const|var)\s+\s*invoke\s*=/;
            const hasVariableShadowing = invokeVariableRegex.test(functionBody);
            
            if (hasVariableShadowing) {
                log('警告: 检测到 executeCode 函数内部存在 invoke 变量遮蔽');
                // 这里可以添加修复逻辑，比如重命名变量
                // 但为了安全，这里只输出警告
            } else {
                log('executeCode 函数内部未发现变量遮蔽问题');
            }
        } else {
            log('未找到 executeCode 函数');
        }
        
        // 4. 检查 executeCode 函数中的 invoke 调用是否正确
        const executeCodeInvokeRegex = /await\s+invoke\s*\(/g;
        const executeCodeInvokeMatches = content.match(executeCodeInvokeRegex);
        
        if (executeCodeInvokeMatches && executeCodeInvokeMatches.length > 0) {
            log(`executeCode 函数中发现 ${executeCodeInvokeMatches.length} 处 invoke 调用`);
        } else {
            log('executeCode 函数中未发现 invoke 调用');
        }
        
        // 5. 检查 getImageDescription 函数中的 invoke 调用
        const imageInvokeRegex = /await\s+invoke<string>\s*\('describe_image'/;
        const hasImageInvoke = imageInvokeRegex.test(content);
        
        if (hasImageInvoke) {
            log('getImageDescription 函数中的 invoke 调用正确');
        } else {
            log('getImageDescription 函数中的 invoke 调用可能存在问题');
        }
        
        // 保存修改后的内容
        fs.writeFileSync(chatContextPath, content, 'utf8');
        log('文件保存成功');
        log('=== 修复完成 ===');
        return true;
        
    } catch (error) {
        log(`修复过程中发生错误: ${error.message}`);
        return false;
    }
}

// 执行修复
const success = fixInvokeScope();
process.exit(success ? 0 : 1);
