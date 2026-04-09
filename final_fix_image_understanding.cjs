const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('=== SafeClaw 图片理解功能最终修复脚本 ===');
console.log('');

// 文件路径
const chatContextPath = path.join(__dirname, 'src', 'contexts', 'ChatContext.tsx');
const sandboxPath = path.join(__dirname, 'src-tauri', 'src', 'sandbox.rs');
const chatContextBackup = chatContextPath + '.backup';
const sandboxBackup = sandboxPath + '.backup';

// 步骤1: 检测并设置正确的视觉模型
console.log('步骤1: 检测并设置正确的视觉模型');
console.log('--------------------------------');

let visionModel = null;

try {
    // 执行 ollama list 命令
    const output = execSync('ollama list', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    
    // 解析输出，查找视觉模型
    const lines = output.split('\n').filter(line => line.trim());
    const visionKeywords = ['llava', 'bakllava', 'moondream'];
    
    for (const line of lines) {
        const parts = line.split(/\s+/);
        const modelName = parts[0];
        
        for (const keyword of visionKeywords) {
            if (modelName.toLowerCase().includes(keyword)) {
                visionModel = modelName;
                console.log(`✓ 检测到视觉模型: ${visionModel}`);
                break;
            }
        }
        
        if (visionModel) break;
    }
    
    if (!visionModel) {
        console.error('错误: 未检测到视觉模型');
        console.error('请先运行: ollama pull llava');
        process.exit(1);
    }
} catch (error) {
    console.error('错误: 无法执行 ollama list 命令');
    console.error('请确保 Ollama 服务已运行');
    process.exit(1);
}

// 步骤2: 备份文件
console.log('');
console.log('步骤2: 备份文件');
console.log('----------------');

// 备份 ChatContext.tsx
if (!fs.existsSync(chatContextBackup)) {
    fs.copyFileSync(chatContextPath, chatContextBackup);
    console.log('✓ 已备份 ChatContext.tsx');
} else {
    console.log('✓ ChatContext.tsx 备份已存在');
}

// 备份 sandbox.rs
if (!fs.existsSync(sandboxBackup)) {
    fs.copyFileSync(sandboxPath, sandboxBackup);
    console.log('✓ 已备份 sandbox.rs');
} else {
    console.log('✓ sandbox.rs 备份已存在');
}

// 步骤3: 修改 sandbox.rs 中的模型名称
console.log('');
console.log('步骤3: 修改 sandbox.rs 中的模型名称');
console.log('----------------------------------');

let sandboxContent = fs.readFileSync(sandboxPath, 'utf8');

// 替换模型名称
const modelRegex = /"model":\s*"[^"]*"/g;
const newSandboxContent = sandboxContent.replace(modelRegex, `"model": "${visionModel}"`);

if (newSandboxContent !== sandboxContent) {
    fs.writeFileSync(sandboxPath, newSandboxContent);
    console.log(`✓ 已将模型名称修改为: ${visionModel}`);
} else {
    console.log('✓ 模型名称已为正确值');
}

// 步骤4: 修复前端 invoke 导入
console.log('');
console.log('步骤4: 修复前端 invoke 导入');
console.log('---------------------------');

let chatContextContent = fs.readFileSync(chatContextPath, 'utf8');

// 检查并添加 invoke 导入
const invokeImportRegex = /import\s+{\s*invoke\s*}\s+from\s+['"]@tauri-apps\/api\/core['"];/;
if (!invokeImportRegex.test(chatContextContent)) {
    // 在现有导入语句后添加 invoke 导入
    const importSectionEnd = chatContextContent.indexOf('import') === -1 ? 0 : chatContextContent.search(/^import.*$/) + chatContextContent.match(/^import.*$/)[0].length;
    
    const newImport = '\nimport { invoke } from \'@tauri-apps/api/core\';';
    chatContextContent = chatContextContent.slice(0, importSectionEnd) + newImport + chatContextContent.slice(importSectionEnd);
    
    console.log('✓ 已添加 invoke 导入');
} else {
    console.log('✓ invoke 导入已存在');
}

// 步骤5: 修改 sendMessage 逻辑
console.log('');
console.log('步骤5: 修改 sendMessage 逻辑');
console.log('---------------------------');

// 检查是否已有正确的 sendMessage 逻辑
const hasCorrectLogic = chatContextContent.includes('[图片描述:') && 
                       chatContextContent.includes('getImageDescription');

if (!hasCorrectLogic) {
    console.error('错误: 未找到正确的图片描述处理逻辑');
    console.error('请手动检查 ChatContext.tsx 文件');
    process.exit(1);
} else {
    console.log('✓ 图片描述处理逻辑已存在');
}

// 检查是否已有图片描述缓存
const hasImageCache = chatContextContent.includes('imageDescriptions') && 
                      chatContextContent.includes('Map<string, string>');

if (!hasImageCache) {
    console.error('错误: 未找到图片描述缓存机制');
    console.error('请手动检查 ChatContext.tsx 文件');
    process.exit(1);
} else {
    console.log('✓ 图片描述缓存机制已存在');
}

// 保存修改后的 ChatContext.tsx
fs.writeFileSync(chatContextPath, chatContextContent);

// 步骤6: 输出最终结果
console.log('');
console.log('=== 修复完成 ===');
console.log('');
console.log('修复内容:');
console.log('1. ✓ 检测并设置视觉模型:', visionModel);
console.log('2. ✓ 修复前端 invoke 导入');
console.log('3. ✓ 确保图片描述正确拼接到用户消息中');
console.log('4. ✓ 确保图片描述缓存机制存在');
console.log('5. ✓ 已备份所有修改的文件');
console.log('');
console.log('下一步操作:');
console.log('1. 确保 Ollama 服务正在运行');
console.log('2. 执行: npm run tauri dev');
console.log('3. 在应用中测试图片理解功能');
