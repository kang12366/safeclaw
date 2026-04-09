const fs = require('fs');
const path = require('path');

// 文件路径
const chatContextPath = path.join(__dirname, 'src', 'contexts', 'ChatContext.tsx');

// 备份文件
function backupFile(filePath) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupPath = `${filePath}.invoke-import.${timestamp}.backup`;
    if (!fs.existsSync(backupPath)) {
        fs.copyFileSync(filePath, backupPath);
        console.log(`✅ 已备份文件: ${backupPath}`);
        return true;
    } else {
        console.log(`⚠️  备份文件已存在: ${backupPath}`);
        return false;
    }
}

// 修复 ChatContext.tsx
function fixChatContext() {
    console.log('开始修复 ChatContext.tsx...');
    
    let content = fs.readFileSync(chatContextPath, 'utf8');
    let changesMade = false;
    
    // 1. 检查并添加 invoke 导入
    const invokeImportRegex = /import\s+{[^}]*invoke[^}]*}\s+from\s+['"]@tauri-apps\/api\/core['"]/;
    
    if (!invokeImportRegex.test(content)) {
        console.log('🔍 未找到 invoke 导入，正在添加...');
        
        // 找到导入区域，在最后一个导入语句后添加
        const importSectionRegex = /(import.*?from.*?;\s*)$/gm;
        const importMatches = [...content.matchAll(importSectionRegex)];
        
        if (importMatches.length > 0) {
            const lastImportLine = importMatches[importMatches.length - 1][0];
            const newImportLine = lastImportLine + '\nimport { invoke } from \'@tauri-apps/api/core\';';
            content = content.replace(lastImportLine, newImportLine);
            changesMade = true;
            console.log('✅ 已添加 invoke 导入');
        } else {
            // 如果没有找到导入语句，在文件开头添加
            content = 'import { invoke } from \'@tauri-apps/api/core\';\n\n' + content;
            changesMade = true;
            console.log('✅ 已在文件开头添加 invoke 导入');
        }
    } else {
        console.log('✅ invoke 导入已存在');
    }
    
    // 2. 扫描 executeCode 和 sendMessage 函数，替换 window.__TAURI__.invoke
    const tauriInvokeRegex = /window\.__TAURI__\.invoke/g;
    const tauriInvokeMatches = content.match(tauriInvokeRegex);
    
    if (tauriInvokeMatches) {
        console.log(`🔍 找到 ${tauriInvokeMatches.length} 处 window.__TAURI__.invoke 的使用`);
        
        // 只在 executeCode 和 sendMessage 函数内替换
        const executeCodeRegex = /const executeCode = async \(.*?\) => {[\s\S]*?};/;
        const sendMessageRegex = /const sendMessage = async \(.*?\) => {[\s\S]*?};/;
        
        const executeCodeMatch = content.match(executeCodeRegex);
        const sendMessageMatch = content.match(sendMessageRegex);
        
        if (executeCodeMatch) {
            let executeCodeContent = executeCodeMatch[0];
            const executeCodeReplacements = (executeCodeContent.match(tauriInvokeRegex) || []).length;
            if (executeCodeReplacements > 0) {
                executeCodeContent = executeCodeContent.replace(tauriInvokeRegex, 'invoke');
                content = content.replace(executeCodeMatch[0], executeCodeContent);
                changesMade = true;
                console.log(`✅ 在 executeCode 函数中替换了 ${executeCodeReplacements} 处 window.__TAURI__.invoke`);
            }
        }
        
        if (sendMessageMatch) {
            let sendMessageContent = sendMessageMatch[0];
            const sendMessageReplacements = (sendMessageContent.match(tauriInvokeRegex) || []).length;
            if (sendMessageReplacements > 0) {
                sendMessageContent = sendMessageContent.replace(tauriInvokeRegex, 'invoke');
                content = content.replace(sendMessageMatch[0], sendMessageContent);
                changesMade = true;
                console.log(`✅ 在 sendMessage 函数中替换了 ${sendMessageReplacements} 处 window.__TAURI__.invoke`);
            }
        }
        
        if (!executeCodeMatch && !sendMessageMatch) {
            console.log('⚠️  未找到 executeCode 或 sendMessage 函数，但发现了 window.__TAURI__.invoke 的使用');
            // 如果找不到函数，全局替换
            content = content.replace(tauriInvokeRegex, 'invoke');
            changesMade = true;
            console.log(`✅ 全局替换了 ${tauriInvokeMatches.length} 处 window.__TAURI__.invoke`);
        }
    } else {
        console.log('✅ 未发现 window.__TAURI__.invoke 的使用');
    }
    
    // 3. 检查是否有局部变量覆盖 invoke
    const invokeVariableRegex = /(let|const|var)\s+invoke\s*=/g;
    const variableMatches = content.match(invokeVariableRegex);
    
    if (variableMatches) {
        console.log(`⚠️  发现 ${variableMatches.length} 处可能覆盖 invoke 的变量定义:`);
        
        // 找到所有匹配的行
        const lines = content.split('\n');
        lines.forEach((line, index) => {
            if (invokeVariableRegex.test(line)) {
                console.log(`  第 ${index + 1} 行: ${line.trim()}`);
            }
        });
        
        console.log('⚠️  请手动检查这些变量定义，避免覆盖导入的 invoke');
    } else {
        console.log('✅ 未发现覆盖 invoke 的变量定义');
    }
    
    // 保存修改
    if (changesMade) {
        fs.writeFileSync(chatContextPath, content);
        console.log('✅ ChatContext.tsx 修复完成');
    } else {
        console.log('✅ ChatContext.tsx 无需修改');
    }
    
    return changesMade;
}

// 验证修复结果
function verifyFix() {
    console.log('\n=== 验证修复结果 ===');
    
    const content = fs.readFileSync(chatContextPath, 'utf8');
    
    // 验证导入
    const hasInvokeImport = /import\s+{[^}]*invoke[^}]*}\s+from\s+['"]@tauri-apps\/api\/core['"]/.test(content);
    console.log('1. invoke 导入检查:', hasInvokeImport ? '✅ 已存在' : '❌ 缺失');
    
    // 验证 window.__TAURI__.invoke 已替换
    const hasTauriInvoke = /window\.__TAURI__\.invoke/.test(content);
    console.log('2. window.__TAURI__.invoke 检查:', hasTauriInvoke ? '❌ 仍存在' : '✅ 已替换');
    
    // 验证 invoke 调用
    const invokeCalls = (content.match(/invoke\(/g) || []).length;
    console.log(`3. invoke 调用数量: ${invokeCalls}`);
    
    // 检查局部变量覆盖
    const hasLocalInvoke = /(let|const|var)\s+invoke\s*=/.test(content);
    console.log('4. 局部变量覆盖检查:', hasLocalInvoke ? '⚠️  存在覆盖风险' : '✅ 无覆盖');
    
    return hasInvokeImport && !hasTauriInvoke;
}

// 显示使用说明
function showUsageInstructions() {
    console.log('\n=== 使用说明 ===');
    console.log('1. 重启开发服务器: npm run dev');
    console.log('2. 在应用中测试代码执行功能');
    console.log('3. 如果仍有问题，请检查控制台错误信息');
    console.log('4. 如需恢复原始文件，请使用备份文件: *.invoke-import.*.backup');
}

// 主函数
function main() {
    console.log('开始修复 ChatContext.tsx 中的 invoke 导入和调用问题...');
    
    try {
        // 备份文件
        const backupSuccess = backupFile(chatContextPath);
        
        // 修复文件
        const fixSuccess = fixChatContext();
        
        // 验证结果
        const verificationSuccess = verifyFix();
        
        console.log('\n=== 执行结果 ===');
        console.log('文件备份:', backupSuccess ? '✅ 成功' : '❌ 失败');
        console.log('修复操作:', fixSuccess ? '✅ 成功' : '❌ 失败');
        console.log('验证结果:', verificationSuccess ? '✅ 通过' : '❌ 未通过');
        
        if (fixSuccess && verificationSuccess) {
            console.log('\n🎉 修复完成！');
            showUsageInstructions();
        } else {
            console.log('\n❌ 修复未完全成功，请检查日志信息');
        }
        
    } catch (error) {
        console.error('执行过程中发生错误:', error.message);
        process.exit(1);
    }
}

// 执行脚本
main();
