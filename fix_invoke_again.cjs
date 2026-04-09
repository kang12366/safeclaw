const fs = require('fs');
const path = require('path');

// 文件路径
const chatContextPath = path.join(__dirname, 'src', 'contexts', 'ChatContext.tsx');

// 备份文件
function backupFile(filePath) {
    const backupPath = `${filePath}.invoke.backup`;
    if (!fs.existsSync(backupPath)) {
        fs.copyFileSync(filePath, backupPath);
        console.log(`已备份文件: ${backupPath}`);
    } else {
        console.log(`备份文件已存在: ${backupPath}`);
    }
}

// 修复ChatContext.tsx
function fixChatContext() {
    console.log('开始检查和修复 ChatContext.tsx...');
    
    let content = fs.readFileSync(chatContextPath, 'utf8');
    
    // 检查是否已导入 invoke
    const invokeImportRegex = /import\s+{[^}]*invoke[^}]*}\s+from\s+['"]@tauri-apps\/api\/core['"]/;
    
    if (!invokeImportRegex.test(content)) {
        console.log('未找到 invoke 导入，需要添加...');
        
        // 在其他导入之后添加 invoke 导入
        const importSectionRegex = /(import.*?from.*?;[\s\S]*?)(?=\n\w)/;
        const match = content.match(importSectionRegex);
        
        if (match) {
            const importSection = match[1];
            const newImportSection = importSection + '\nimport { invoke } from \'@tauri-apps/api/core\';';
            content = content.replace(importSection, newImportSection);
            console.log('已添加 invoke 导入');
        } else {
            // 如果没有找到导入部分，在文件开头添加
            const newContent = 'import { invoke } from \'@tauri-apps/api/core\';\n' + content;
            content = newContent;
            console.log('已在文件开头添加 invoke 导入');
        }
    } else {
        console.log('invoke 导入已存在');
    }
    
    // 检查并修复 window.__TAURI__.invoke 的使用
    const tauriInvokeRegex = /window\.__TAURI__\.invoke/g;
    const tauriInvokeMatches = content.match(tauriInvokeRegex);
    
    if (tauriInvokeMatches) {
        console.log(`找到 ${tauriInvokeMatches.length} 处 window.__TAURI__.invoke 的使用，需要修复...`);
        content = content.replace(tauriInvokeRegex, 'invoke');
        console.log('已将所有 window.__TAURI__.invoke 替换为 invoke');
    } else {
        console.log('未发现 window.__TAURI__.invoke 的使用');
    }
    
    // 检查是否有同名变量覆盖 invoke
    const invokeVariableRegex = /(let|const|var)\s+invoke\s*=/g;
    const variableMatches = content.match(invokeVariableRegex);
    
    if (variableMatches) {
        console.log(`警告: 发现 ${variableMatches.length} 处可能覆盖 invoke 的变量定义`);
        console.log('请手动检查这些变量定义，避免覆盖导入的 invoke');
    } else {
        console.log('未发现覆盖 invoke 的变量定义');
    }
    
    // 保存修改
    fs.writeFileSync(chatContextPath, content);
    console.log('ChatContext.tsx 修复完成');
    
    // 输出详细日志
    console.log('\n=== 修复详情 ===');
    console.log('1. invoke 导入检查:', invokeImportRegex.test(content) ? '✅ 已存在' : '❌ 缺失');
    console.log('2. window.__TAURI__.invoke 使用:', tauriInvokeMatches ? `${tauriInvokeMatches.length} 处已修复` : '✅ 无问题');
    console.log('3. 变量覆盖检查:', variableMatches ? `${variableMatches.length} 处需要注意` : '✅ 无问题');
    
    // 显示当前的导入行
    const importLines = content.split('\n').filter(line => line.includes('@tauri-apps/api/core'));
    if (importLines.length > 0) {
        console.log('当前导入行:', importLines[0].trim());
    }
    
    // 显示所有 invoke 调用位置
    const invokeLines = content.split('\n').map((line, index) => ({ line: line.trim(), lineNumber: index + 1 }))
        .filter(item => item.line.includes('invoke('));
    
    console.log(`\n发现 ${invokeLines.length} 处 invoke 调用:`);
    invokeLines.forEach(item => {
        console.log(`  第 ${item.lineNumber} 行: ${item.line}`);
    });
}

// 主函数
function main() {
    console.log('开始修复 invoke 调用问题...');
    
    // 备份文件
    backupFile(chatContextPath);
    
    // 修复文件
    fixChatContext();
    
    console.log('\n修复完成！');
}

// 执行脚本
main();
