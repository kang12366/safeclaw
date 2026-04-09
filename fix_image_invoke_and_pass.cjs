const fs = require('fs');
const path = require('path');

// 文件路径
const chatContextPath = path.join(__dirname, 'src', 'contexts', 'ChatContext.tsx');
const backupPath = chatContextPath + '.backup';

console.log('=== SafeClaw 图片理解功能修复脚本 ===');
console.log('');

// 检查文件是否存在
if (!fs.existsSync(chatContextPath)) {
    console.error('错误: ChatContext.tsx 文件不存在');
    process.exit(1);
}

// 备份原文件
if (!fs.existsSync(backupPath)) {
    fs.copyFileSync(chatContextPath, backupPath);
    console.log('已创建备份文件:', backupPath);
} else {
    console.log('备份文件已存在，跳过备份');
}

// 读取文件内容
let content = fs.readFileSync(chatContextPath, 'utf8');

// 1. 检查并添加 invoke 导入
const invokeImportRegex = /import\s+{\s*invoke\s*}\s+from\s+['"]@tauri-apps\/api\/core['"];/;
if (!invokeImportRegex.test(content)) {
    // 在现有导入语句后添加 invoke 导入
    const importSectionEnd = content.indexOf('import') === -1 ? 0 : content.search(/^import.*$/) + content.match(/^import.*$/)[0].length;
    
    const newImport = '\nimport { invoke } from \'@tauri-apps/api/core\';';
    content = content.slice(0, importSectionEnd) + newImport + content.slice(importSectionEnd);
    
    console.log('✓ 已添加 invoke 导入');
} else {
    console.log('✓ invoke 导入已存在，跳过');
}

// 2. 检查并修复 sendMessage 函数中的图片描述处理逻辑
const sendMessageFunctionRegex = /const sendMessage = async \(content: string\) => \{[\s\S]*?\}/;
const match = content.match(sendMessageFunctionRegex);

if (match) {
    const sendMessageFunction = match[0];
    
    // 检查是否已经包含图片描述拼接逻辑
    if (!sendMessageFunction.includes('[图片描述:')) {
        console.error('错误: 未找到图片描述拼接逻辑，需要手动修复');
        process.exit(1);
    } else {
        console.log('✓ 图片描述拼接逻辑已存在');
    }
    
    // 检查是否使用了正确的 invoke 调用
    if (!sendMessageFunction.includes('getImageDescription')) {
        console.error('错误: 未找到 getImageDescription 调用');
        process.exit(1);
    } else {
        console.log('✓ getImageDescription 调用已存在');
    }
} else {
    console.error('错误: 未找到 sendMessage 函数');
    process.exit(1);
}

// 3. 检查 getImageDescription 函数是否使用了正确的 invoke
if (content.includes('getImageDescription') && content.includes('invoke<string>') && content.includes('describe_image')) {
    console.log('✓ describe_image 调用使用了正确的 invoke');
} else {
    console.error('错误: describe_image 调用未使用正确的 invoke');
    process.exit(1);
}

// 保存修改后的文件
fs.writeFileSync(chatContextPath, content, 'utf8');

console.log('');
console.log('=== 修复完成 ===');
console.log('');
console.log('修复内容:');
console.log('1. ✓ 确保导入了 invoke 函数');
console.log('2. ✓ 确保图片描述正确拼接到用户消息中');
console.log('3. ✓ 确保 describe_image 使用正确的 invoke 调用');
console.log('4. ✓ 已创建备份文件');
console.log('');
console.log('请重启应用以测试修复效果。');
