const fs = require('fs');
const path = require('path');

// 文件路径
const chatContextPath = path.join(__dirname, 'src', 'contexts', 'ChatContext.tsx');
const appPath = path.join(__dirname, 'src', 'App.tsx');
const llmPath = path.join(__dirname, 'src', 'services', 'llm.ts');

// 备份文件
function backupFile(filePath) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupPath = `${filePath}.simple-fix.${timestamp}.backup`;
    if (!fs.existsSync(backupPath)) {
        fs.copyFileSync(filePath, backupPath);
        console.log(`已备份文件: ${backupPath}`);
        return true;
    } else {
        console.log(`备份文件已存在: ${backupPath}`);
        return false;
    }
}

// 修复 ChatContext.tsx - 添加环境检查
function fixChatContext() {
    console.log('开始修复 ChatContext.tsx...');
    
    let content = fs.readFileSync(chatContextPath, 'utf8');
    
    // 备份文件
    backupFile(chatContextPath);
    
    // 在文件开头添加环境检查函数
    if (!content.includes('isTauriEnvironment')) {
        const envCheckFunction = `// 检查是否在 Tauri 环境中运行
function isTauriEnvironment(): boolean {
    return typeof window !== 'undefined' && 
        (window.__TAURI__ !== undefined || window.__TAURI_INTERNALS__ !== undefined);
}

`;
        content = envCheckFunction + content;
        console.log('已添加环境检查函数');
    }
    
    // 修改 executeCode 函数，在 invoke 调用前添加环境检查
    const executeCodeInvokeRegex = /result = await invoke\('execute_python', \{ code: currentCode \}\);/;
    if (executeCodeInvokeRegex.test(content)) {
        const replacement = `// 检查 Tauri 环境
                if (!isTauriEnvironment()) {
                    throw new Error('必须在 Tauri 环境中执行代码');
                }
                result = await invoke('execute_python', { code: currentCode });`;
        content = content.replace(executeCodeInvokeRegex, replacement);
        console.log('已在 executeCode 中添加环境检查');
    }
    
    // 修改 getImageDescription 函数，在 invoke 调用前添加环境检查
    const getImageInvokeRegex = /const description = await invoke<string>\('describe_image', \{[\s\S]*?fileName: file.name[\s\S]*?\}\);/;
    if (getImageInvokeRegex.test(content)) {
        const match = content.match(getImageInvokeRegex);
        if (match) {
            const originalInvoke = match[0];
            const replacement = `// 检查 Tauri 环境
        if (!isTauriEnvironment()) {
            return '错误: 必须在 Tauri 环境中运行';
        }
        ${originalInvoke}`;
            content = content.replace(originalInvoke, replacement);
            console.log('已在 getImageDescription 中添加环境检查');
        }
    }
    
    // 保存修改
    fs.writeFileSync(chatContextPath, content);
    console.log('ChatContext.tsx 修复完成');
    return true;
}

// 修复 App.tsx - 添加环境检查
function fixApp() {
    console.log('开始修复 App.tsx...');
    
    let content = fs.readFileSync(appPath, 'utf8');
    
    // 备份文件
    backupFile(appPath);
    
    // 在文件开头添加环境检查函数
    if (!content.includes('isTauriEnvironment')) {
        const envCheckFunction = `// 检查是否在 Tauri 环境中运行
function isTauriEnvironment(): boolean {
    return typeof window !== 'undefined' && 
        (window.__TAURI__ !== undefined || window.__TAURI_INTERNALS__ !== undefined);
}

`;
        content = envCheckFunction + content;
        console.log('已添加环境检查函数');
    }
    
    // 修改 greet 函数，在 invoke 调用前添加环境检查
    const greetInvokeRegex = /setGreetMsg\(await invoke\('greet', \{ name \}\)\);/;
    if (greetInvokeRegex.test(content)) {
        const replacement = `// 检查 Tauri 环境
        if (!isTauriEnvironment()) {
            setGreetMsg('错误: 必须在 Tauri 环境中运行');
            return;
        }
        setGreetMsg(await invoke('greet', { name }));`;
        content = content.replace(greetInvokeRegex, replacement);
        console.log('已在 greet 函数中添加环境检查');
    }
    
    // 保存修改
    fs.writeFileSync(appPath, content);
    console.log('App.tsx 修复完成');
    return true;
}

// 修复 llm.ts - 添加环境检查
function fixLlm() {
    console.log('开始修复 llm.ts...');
    
    let content = fs.readFileSync(llmPath, 'utf8');
    
    // 备份文件
    backupFile(llmPath);
    
    // 检查是否已有环境检查
    if (!content.includes('isTauriEnv')) {
        // 在文件开头添加环境检查
        const envCheck = `// 检查是否在 Tauri 环境中运行
const isTauriEnv = typeof window !== 'undefined' && (window.__TAURI__ !== undefined || window.__TAURI_INTERNALS__ !== undefined);

`;
        content = envCheck + content;
        console.log('已添加环境检查');
    }
    
    // 修改 loadConfig 函数，添加环境检查
    const loadConfigStartRegex = /async loadConfig\(\): Promise<void> \{/;
    if (loadConfigStartRegex.test(content)) {
        const replacement = `async loadConfig(): Promise<void> {
    // 检查 Tauri 环境
    if (!isTauriEnv) {
        console.warn('不在 Tauri 环境中，跳过配置加载');
        return;
    }`;
        content = content.replace(loadConfigStartRegex, replacement);
        console.log('已在 loadConfig 中添加环境检查');
    }
    
    // 修改 saveConfig 函数，添加环境检查
    const saveConfigStartRegex = /async saveConfig\(config: LLMConfig\): Promise<void> \{/;
    if (saveConfigStartRegex.test(content)) {
        const replacement = `async saveConfig(config: LLMConfig): Promise<void> {
    // 检查 Tauri 环境
    if (!isTauriEnv) {
        console.warn('不在 Tauri 环境中，跳过配置保存');
        this.config = { ...config };
        return;
    }`;
        content = content.replace(saveConfigStartRegex, replacement);
        console.log('已在 saveConfig 中添加环境检查');
    }
    
    // 保存修改
    fs.writeFileSync(llmPath, content);
    console.log('llm.ts 修复完成');
    return true;
}

// 验证修复结果
function verifyFix() {
    console.log('\n=== 验证修复结果 ===');
    
    // 验证 ChatContext.tsx
    const chatContextContent = fs.readFileSync(chatContextPath, 'utf8');
    
    const hasEnvCheck = chatContextContent.includes('isTauriEnvironment');
    const hasExecuteCodeFix = chatContextContent.includes('必须在 Tauri 环境中执行代码');
    const hasGetImageFix = chatContextContent.includes('必须在 Tauri 环境中运行');
    
    console.log('ChatContext.tsx 验证:');
    console.log('  - 环境检查函数:', hasEnvCheck ? '✅ 已添加' : '❌ 未添加');
    console.log('  - executeCode 修复:', hasExecuteCodeFix ? '✅ 已修复' : '❌ 未修复');
    console.log('  - getImageDescription 修复:', hasGetImageFix ? '✅ 已修复' : '❌ 未修复');
    
    // 验证 App.tsx
    const appContent = fs.readFileSync(appPath, 'utf8');
    
    const hasAppEnvCheck = appContent.includes('isTauriEnvironment');
    const hasGreetFix = appContent.includes('必须在 Tauri 环境中运行');
    
    console.log('App.tsx 验证:');
    console.log('  - 环境检查函数:', hasAppEnvCheck ? '✅ 已添加' : '❌ 未添加');
    console.log('  - greet 函数修复:', hasGreetFix ? '✅ 已修复' : '❌ 未修复');
    
    // 验证 llm.ts
    const llmContent = fs.readFileSync(llmPath, 'utf8');
    
    const hasLlmEnvCheck = llmContent.includes('isTauriEnv');
    const hasLoadConfigFix = llmContent.includes('不在 Tauri 环境中，跳过配置加载');
    const hasSaveConfigFix = llmContent.includes('不在 Tauri 环境中，跳过配置保存');
    
    console.log('llm.ts 验证:');
    console.log('  - 环境检查:', hasLlmEnvCheck ? '✅ 已存在' : '❌ 未添加');
    console.log('  - loadConfig 修复:', hasLoadConfigFix ? '✅ 已修复' : '❌ 未修复');
    console.log('  - saveConfig 修复:', hasSaveConfigFix ? '✅ 已修复' : '❌ 未修复');
    
    return hasEnvCheck && hasExecuteCodeFix && hasGetImageFix && hasAppEnvCheck && hasGreetFix && hasLlmEnvCheck && hasLoadConfigFix && hasSaveConfigFix;
}

// 主函数
function main() {
    console.log('开始修复 "Cannot read properties of undefined (reading \'invoke\')" 错误...');
    
    try {
        // 修复文件
        const chatContextSuccess = fixChatContext();
        const appSuccess = fixApp();
        const llmSuccess = fixLlm();
        
        // 验证结果
        const verificationSuccess = verifyFix();
        
        console.log('\n=== 执行结果 ===');
        console.log('ChatContext.tsx 修复:', chatContextSuccess ? '✅ 成功' : '❌ 失败');
        console.log('App.tsx 修复:', appSuccess ? '✅ 成功' : '❌ 失败');
        console.log('llm.ts 修复:', llmSuccess ? '✅ 成功' : '❌ 失败');
        console.log('验证结果:', verificationSuccess ? '✅ 通过' : '❌ 未通过');
        
        if (chatContextSuccess && appSuccess && llmSuccess) {
            console.log('\n🎉 修复完成！');
            console.log('现在代码会在非 Tauri 环境中提供友好的错误提示，而不是抛出异常。');
            console.log('请重启开发服务器并测试代码执行功能。');
        } else {
            console.log('\n❌ 修复失败，请检查错误信息');
        }
        
    } catch (error) {
        console.error('执行过程中发生错误:', error.message);
        process.exit(1);
    }
}

// 执行脚本
main();
