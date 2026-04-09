const fs = require('fs');
const path = require('path');

// 文件路径
const chatContextPath = path.join(__dirname, 'src', 'contexts', 'ChatContext.tsx');
const appPath = path.join(__dirname, 'src', 'App.tsx');
const llmPath = path.join(__dirname, 'src', 'services', 'llm.ts');

// 备份文件
function backupFile(filePath) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupPath = `${filePath}.invoke-fix.${timestamp}.backup`;
    if (!fs.existsSync(backupPath)) {
        fs.copyFileSync(filePath, backupPath);
        console.log(`已备份文件: ${backupPath}`);
        return true;
    } else {
        console.log(`备份文件已存在: ${backupPath}`);
        return false;
    }
}

// 修复 ChatContext.tsx
function fixChatContext() {
    console.log('开始修复 ChatContext.tsx...');
    
    let content = fs.readFileSync(chatContextPath, 'utf8');
    
    // 备份文件
    backupFile(chatContextPath);
    
    // 添加环境检查函数
    const envCheckFunction = `// 检查是否在 Tauri 环境中运行
function isTauriEnvironment(): boolean {
    return typeof window !== 'undefined' && 
        (window.__TAURI__ !== undefined || window.__TAURI_INTERNALS__ !== undefined);
}`;
    
    // 在导入语句后添加环境检查函数
    const importSectionRegex = /(import.*?from.*?;\s*)$/gm;
    const importMatch = [...content.matchAll(importSectionRegex)];
    
    if (importMatch.length > 0) {
        const lastImportLine = importMatch[importMatch.length - 1][0];
        content = content.replace(lastImportLine, lastImportLine + '\n\n' + envCheckFunction);
        console.log('已添加环境检查函数');
    }
    
    // 修改 executeCode 函数，添加环境检查和错误处理
    const executeCodeRegex = /const executeCode = async \(code: string, _prompt: string\) => {[\s\S]*?};/;
    const executeCodeMatch = content.match(executeCodeRegex);
    
    if (executeCodeMatch) {
        const originalExecuteCode = executeCodeMatch[0];
        
        const newExecuteCode = `const executeCode = async (code: string, _prompt: string) => {
    console.log('=== 开始执行代码 ===');
    
    // 检查 Tauri 环境
    if (!isTauriEnvironment()) {
        console.error('错误: 必须在 Tauri 环境中执行代码');
        const errorMessage: Message = {
            id: (Date.now() + 1).toString(),
            type: 'assistant',
            content: '错误: 必须在 Tauri 环境中执行代码',
            timestamp: new Date()
        };
        setMessages(prev => [...prev, errorMessage]);
        return;
    }
    
    try {
        // 分析代码操作摘要
        const action = codeGenService.analyzeCodeAction(code);
        
        // 弹出确认对话框
        const confirmed = await dialog.confirm(\`即将\${action}，是否继续？\`);
        
        if (!confirmed) {
            console.log('用户取消代码执行');
            const cancelMessage: Message = {
                id: (Date.now() + 1).toString(),
                type: 'assistant',
                content: '代码执行已取消',
                timestamp: new Date()
            };
            setMessages(prev => [...prev, cancelMessage]);
            return;
        }
        
        // 添加代码执行消息
        const codeMessage: Message = {
            id: (Date.now() + 1).toString(),
            type: 'assistant',
            content: \`\`\`python\n\${code}\n\`\`\`\`,
            timestamp: new Date()
        };
        setMessages(prev => [...prev, codeMessage]);
        
        // 执行代码（最多重试3次）
        let result = '';
        let currentCode = code;
        let retryCount = 0;
        const maxRetries = 3;
        
        while (retryCount < maxRetries) {
            try {
                console.log(\`执行代码，尝试 \${retryCount + 1}/\${maxRetries}\`);
                result = await invoke('execute_python', { code: currentCode });
                console.log('代码执行成功:', result);
                break;
            } catch (error) {
                retryCount++;
                const errorMessage = error instanceof Error ? error.message : '执行失败';
                console.error(\`代码执行失败 (\${retryCount}/\${maxRetries}):\`, errorMessage);
                
                if (retryCount >= maxRetries) {
                    throw new Error('代码执行失败，请检查代码逻辑');
                }
                
                // 尝试修复代码
                console.log('尝试修复代码...');
                try {
                    currentCode = await codeGenService.fixCode(currentCode, errorMessage);
                    console.log('代码修复成功');
                } catch (fixError) {
                    console.error('代码修复失败:', fixError);
                    throw new Error('代码修复失败，请检查代码逻辑');
                }
            }
        }
        
        // 添加执行结果消息
        const resultMessage: Message = {
            id: (Date.now() + 2).toString(),
            type: 'assistant',
            content: \`代码执行成功！\\n\\n\${result}\`,
            timestamp: new Date()
        };
        setMessages(prev => [...prev, resultMessage]);
        
    } catch (error) {
        console.error('代码执行失败:', error);
        
        // 添加错误消息（友好反馈）
        const errorMessage: Message = {
            id: (Date.now() + 2).toString(),
            type: 'assistant',
            content: \`代码执行遇到问题：\\n\\n\${error instanceof Error ? error.message : '未知错误'}\`,
            timestamp: new Date()
        };
        setMessages(prev => [...prev, errorMessage]);
    }
};`;
        
        content = content.replace(originalExecuteCode, newExecuteCode);
        console.log('已修改 executeCode 函数，添加环境检查和错误处理');
    }
    
    // 修改 getImageDescription 函数，添加环境检查
    const getImageDescriptionRegex = /const getImageDescription = async \(file: FileInfo\): Promise<string> => {[\s\S]*?};/;
    const getImageDescriptionMatch = content.match(getImageDescriptionRegex);
    
    if (getImageDescriptionMatch) {
        const originalGetImageDescription = getImageDescriptionMatch[0];
        
        const newGetImageDescription = `const getImageDescription = async (file: FileInfo): Promise<string> => {
    console.log('=== 开始获取图片描述 ===');
    console.log('文件名:', file.name);
    
    // 检查 Tauri 环境
    if (!isTauriEnvironment()) {
        console.error('错误: 必须在 Tauri 环境中获取图片描述');
        return '错误: 必须在 Tauri 环境中运行';
    }
    
    // 检查缓存中是否已有描述
    if (imageDescriptions.has(file.name)) {
        const cached = imageDescriptions.get(file.name);
        console.log('使用缓存的图片描述');
        return cached || '';
    }

    try {
        console.log('验证文件内容');
        
        // 验证文件内容
        if (!file.content) {
            console.error('文件内容为空');
            return '文件内容为空';
        }
        
        console.log('提取 base64 数据');
        
        // 从 base64 内容中提取纯 base64 数据（移除 data:image/xxx;base64, 前缀）
        const base64Data = file.content.replace(/^data:image\/[^;]+;base64,/, '') || '';
        
        if (base64Data.length === 0) {
            console.error('处理后的数据为空');
            return '图片数据无效';
        }
        
        console.log('调用后端 describe_image 命令');
        console.log('base64 数据长度:', base64Data.length);
        
        const description = await invoke<string>('describe_image', {
            imageBase64: base64Data,
            fileName: file.name
        });
        
        console.log('获取到图片描述:', description.substring(0, 100) + '...');
        return description;
    } catch (error) {
        console.error('获取图片描述失败:', error);
        return error instanceof Error ? error.message : '无法获取图片描述';
    }
};`;
        
        content = content.replace(originalGetImageDescription, newGetImageDescription);
        console.log('已修改 getImageDescription 函数，添加环境检查');
    }
    
    // 保存修改
    fs.writeFileSync(chatContextPath, content);
    console.log('ChatContext.tsx 修复完成');
    return true;
}

// 修复 App.tsx
function fixApp() {
    console.log('开始修复 App.tsx...');
    
    let content = fs.readFileSync(appPath, 'utf8');
    
    // 备份文件
    backupFile(appPath);
    
    // 添加环境检查函数
    const envCheckFunction = `// 检查是否在 Tauri 环境中运行
function isTauriEnvironment(): boolean {
    return typeof window !== 'undefined' && 
        (window.__TAURI__ !== undefined || window.__TAURI_INTERNALS__ !== undefined);
}`;
    
    // 在导入语句后添加环境检查函数
    const importSectionRegex = /(import.*?from.*?;\s*)$/gm;
    const importMatch = [...content.matchAll(importSectionRegex)];
    
    if (importMatch.length > 0) {
        const lastImportLine = importMatch[importMatch.length - 1][0];
        content = content.replace(lastImportLine, lastImportLine + '\n\n' + envCheckFunction);
        console.log('已添加环境检查函数');
    }
    
    // 修改 greet 函数，添加环境检查
    const greetFunctionRegex = /async function greet\(\) \{[\s\S]*?\}/;
    const greetFunctionMatch = content.match(greetFunctionRegex);
    
    if (greetFunctionMatch) {
        const originalGreet = greetFunctionMatch[0];
        
        const newGreet = `async function greet() {
    // 检查 Tauri 环境
    if (!isTauriEnvironment()) {
        setGreetMsg('错误: 必须在 Tauri 环境中运行');
        return;
    }
    
    try {
        setGreetMsg(await invoke('greet', { name }));
    } catch (error) {
        console.error('Greet error:', error);
        setGreetMsg('调用失败: ' + (error instanceof Error ? error.message : '未知错误'));
    }
}`;
        
        content = content.replace(originalGreet, newGreet);
        console.log('已修改 greet 函数，添加环境检查和错误处理');
    }
    
    // 保存修改
    fs.writeFileSync(appPath, content);
    console.log('App.tsx 修复完成');
    return true;
}

// 修复 llm.ts
function fixLlm() {
    console.log('开始修复 llm.ts...');
    
    let content = fs.readFileSync(llmPath, 'utf8');
    
    // 备份文件
    backupFile(llmPath);
    
    // 检查是否已有环境检查
    if (!content.includes('isTauriEnv')) {
        // 添加环境检查
        const envCheck = `// 检查是否在 Tauri 环境中运行
const isTauriEnv = typeof window !== 'undefined' && (window.__TAURI__ !== undefined || window.__TAURI_INTERNALS__ !== undefined);`;
        
        content = envCheck + '\n\n' + content;
        console.log('已添加环境检查');
    }
    
    // 修改 loadConfig 和 saveConfig 函数，添加环境检查
    const loadConfigRegex = /async loadConfig\(\): Promise<void> \{[\s\S]*?\}/;
    const loadConfigMatch = content.match(loadConfigRegex);
    
    if (loadConfigMatch) {
        const originalLoadConfig = loadConfigMatch[0];
        
        const newLoadConfig = `async loadConfig(): Promise<void> {
    // 检查 Tauri 环境
    if (!isTauriEnv) {
        console.warn('不在 Tauri 环境中，跳过配置加载');
        return;
    }
    
    try {
        const provider = await invoke<string>('get_config', { key: 'llm_provider' });
        const apiKey = await invoke<string>('get_config', { key: 'llm_api_key' });
        const baseUrl = await invoke<string>('get_config', { key: 'llm_base_url' });
        const model = await invoke<string>('get_config', { key: 'llm_model' });
        const maxTokens = await invoke<string>('get_config', { key: 'llm_max_tokens' });
        const temperature = await invoke<string>('get_config', { key: 'llm_temperature' });

        this.config.provider = (provider as any) || defaultLLMConfig.provider;
        if (apiKey) this.config.apiKey = apiKey;
        if (baseUrl) this.config.baseUrl = baseUrl;
        if (model) this.config.model = model;
        if (maxTokens) this.config.maxTokens = parseInt(maxTokens, 10);
        if (temperature) this.config.temperature = parseFloat(temperature);
    } catch (e) {
        console.warn('Failed to load LLM config, using default', e);
    }
}`;
        
        content = content.replace(originalLoadConfig, newLoadConfig);
        console.log('已修改 loadConfig 函数，添加环境检查');
    }
    
    const saveConfigRegex = /async saveConfig\(config: LLMConfig\): Promise<void> \{[\s\S]*?\}/;
    const saveConfigMatch = content.match(saveConfigRegex);
    
    if (saveConfigMatch) {
        const originalSaveConfig = saveConfigMatch[0];
        
        const newSaveConfig = `async saveConfig(config: LLMConfig): Promise<void> {
    // 检查 Tauri 环境
    if (!isTauriEnv) {
        console.warn('不在 Tauri 环境中，跳过配置保存');
        this.config = { ...config };
        return;
    }
    
    await invoke('set_config', { key: 'llm_provider', value: config.provider });
    if (config.apiKey) await invoke('set_config', { key: 'llm_api_key', value: config.apiKey });
    await invoke('set_config', { key: 'llm_base_url', value: config.baseUrl });
    await invoke('set_config', { key: 'llm_model', value: config.model });
    await invoke('set_config', { key: 'llm_max_tokens', value: config.maxTokens.toString() });
    await invoke('set_config', { key: 'llm_temperature', value: config.temperature.toString() });
    this.config = { ...config };
}`;
        
        content = content.replace(originalSaveConfig, newSaveConfig);
        console.log('已修改 saveConfig 函数，添加环境检查');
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
    const hasGetImageFix = chatContextContent.includes('必须在 Tauri 环境中获取图片描述');
    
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
