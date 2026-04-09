const fs = require('fs');
const path = require('path');

// 文件路径
const codeGenPath = path.join(__dirname, 'src', 'services', 'codeGen.ts');
const sandboxPath = path.join(__dirname, 'src-tauri', 'src', 'sandbox.rs');

// 备份文件
function backupFile(filePath, suffix = 'relaxed') {
    const backupPath = `${filePath}.${suffix}.backup`;
    if (!fs.existsSync(backupPath)) {
        fs.copyFileSync(filePath, backupPath);
        console.log(`已备份文件: ${backupPath}`);
        return true;
    } else {
        console.log(`备份文件已存在: ${backupPath}`);
        return false;
    }
}

// 修复 codeGen.ts
function fixCodeGen() {
    console.log('开始修复 codeGen.ts...');
    
    let content = fs.readFileSync(codeGenPath, 'utf8');
    let changesMade = false;
    
    // 检查并移除 blockedPatterns 中的文件操作模式
    const fileOperationPatterns = [
        'open\\(',
        'write\\(',
        'read\\(',
        'close\\(',
        'os\\.open',
        'os\\.write',
        'os\\.read',
        'os\\.close',
        'io\\.open',
        'io\\.write',
        'io\\.read',
        'io\\.close'
    ];
    
    const blockedPatternsRegex = /const blockedPatterns\s*=\s*\[[\s\S]*?\];/g;
    const blockedPatternsMatch = content.match(blockedPatternsRegex);
    
    if (blockedPatternsMatch) {
        let blockedPatternsContent = blockedPatternsMatch[0];
        let patternsRemoved = false;
        
        fileOperationPatterns.forEach(pattern => {
            const regex = new RegExp(`,\\s*['"]${pattern}['"]`, 'g');
            if (regex.test(blockedPatternsContent)) {
                blockedPatternsContent = blockedPatternsContent.replace(regex, '');
                patternsRemoved = true;
                console.log(`已移除 blockedPatterns 中的模式: ${pattern}`);
            }
        });
        
        // 清理可能产生的空数组项
        blockedPatternsContent = blockedPatternsContent
            .replace(/\[\s*,\s*/g, '[')
            .replace(/,\s*\]/g, ']')
            .replace(/,\s*,\s*/g, ', ');
        
        if (patternsRemoved) {
            content = content.replace(blockedPatternsRegex, blockedPatternsContent);
            changesMade = true;
        } else {
            console.log('blockedPatterns 中未发现文件操作模式');
        }
    }
    
    // 优化系统提示词，明确允许文件操作
    const oldSystemPrompt = `安全规则（必须严格遵守）：
1. 只能使用白名单库：os, os.path, shutil, docx, openpyxl, PIL, pdfplumber, csv, json, math, re, datetime
2. 禁止使用任何系统命令、网络请求、危险函数（如eval, exec, compile）
3. 所有文件操作必须使用相对路径，工作目录为临时目录 /tmp/safeclaw
4. 代码必须是自包含的，不需要额外的依赖
5. 返回的代码必须是完整的、可执行的`;
    
    const newSystemPrompt = `安全规则（必须严格遵守）：
1. 只能使用白名单库：os, os.path, shutil, docx, openpyxl, PIL, pdfplumber, csv, json, math, re, datetime
2. 禁止使用任何系统命令、网络请求、危险函数（如eval, exec, compile）
3. 所有文件操作必须使用相对路径，工作目录为临时目录 /tmp/safeclaw
4. 允许文件读写操作（open, write, read, close 等），但仅限于临时目录
5. 代码必须是自包含的，不需要额外的依赖
6. 返回的代码必须是完整的、可执行的`;
    
    if (content.includes(oldSystemPrompt)) {
        content = content.replace(oldSystemPrompt, newSystemPrompt);
        console.log('已更新系统提示词，明确允许文件操作');
        changesMade = true;
    }
    
    // 更新 llmValidateCode 中的提示词
    const oldLlmPrompt = `安全规则：
1. 只能使用白名单库：os, os.path, shutil, docx, openpyxl, PIL, pdfplumber, csv, json, math, re, datetime
2. 禁止使用任何系统命令、网络请求、危险函数（如eval, exec, compile）
3. 所有文件操作必须使用相对路径，工作目录为临时目录 /tmp/safeclaw`;
    
    const newLlmPrompt = `安全规则：
1. 只能使用白名单库：os, os.path, shutil, docx, openpyxl, PIL, pdfplumber, csv, json, math, re, datetime
2. 禁止使用任何系统命令、网络请求、危险函数（如eval, exec, compile）
3. 所有文件操作必须使用相对路径，工作目录为临时目录 /tmp/safeclaw
4. 允许文件读写操作（open, write, read, close 等），但仅限于临时目录`;
    
    if (content.includes(oldLlmPrompt)) {
        content = content.replace(oldLlmPrompt, newLlmPrompt);
        console.log('已更新 llmValidateCode 提示词');
        changesMade = true;
    }
    
    // 更新 fixCode 中的提示词
    const oldFixPrompt = `请修复这段代码，保持相同的功能，但解决错误。修复时必须严格遵守以下安全规则：
1. 只能使用白名单库：os, os.path, shutil, docx, openpyxl, PIL, pdfplumber, csv, json, math, re, datetime
2. 禁止使用任何系统命令、网络请求、危险函数
3. 所有文件操作必须使用相对路径，工作目录为临时目录 /tmp/safeclaw`;
    
    const newFixPrompt = `请修复这段代码，保持相同的功能，但解决错误。修复时必须严格遵守以下安全规则：
1. 只能使用白名单库：os, os.path, shutil, docx, openpyxl, PIL, pdfplumber, csv, json, math, re, datetime
2. 禁止使用任何系统命令、网络请求、危险函数
3. 所有文件操作必须使用相对路径，工作目录为临时目录 /tmp/safeclaw
4. 允许文件读写操作（open, write, read, close 等），但仅限于临时目录`;
    
    if (content.includes(oldFixPrompt)) {
        content = content.replace(oldFixPrompt, newFixPrompt);
        console.log('已更新 fixCode 提示词');
        changesMade = true;
    }
    
    if (changesMade) {
        fs.writeFileSync(codeGenPath, content);
        console.log('codeGen.ts 修复完成');
    } else {
        console.log('codeGen.ts 无需修改');
    }
    
    return changesMade;
}

// 修复 sandbox.rs
function fixSandbox() {
    console.log('开始修复 sandbox.rs...');
    
    let content = fs.readFileSync(sandboxPath, 'utf8');
    let changesMade = false;
    
    // 检查是否存在 BLOCKED_PATTERNS 或 validate_python_code 函数
    if (content.includes('BLOCKED_PATTERNS') || content.includes('validate_python_code')) {
        const fileOperationPatterns = [
            'open\\(',
            'write\\(',
            'read\\(',
            'close\\(',
            'os\\.open',
            'os\\.write',
            'os\\.read',
            'os\\.close',
            'io\\.open',
            'io\\.write',
            'io\\.read',
            'io\\.close'
        ];
        
        fileOperationPatterns.forEach(pattern => {
            const regex = new RegExp(`,\\s*["']${pattern}["']`, 'g');
            if (regex.test(content)) {
                content = content.replace(regex, '');
                console.log(`已移除 BLOCKED_PATTERNS 中的模式: ${pattern}`);
                changesMade = true;
            }
        });
        
        // 清理可能产生的空数组项
        content = content
            .replace(/\[\s*,\s*/g, '[')
            .replace(/,\s*\]/g, ']')
            .replace(/,\s*,\s*/g, ', ');
        
        if (changesMade) {
            fs.writeFileSync(sandboxPath, content);
            console.log('sandbox.rs 修复完成');
        } else {
            console.log('sandbox.rs 中未发现文件操作模式');
        }
    } else {
        console.log('sandbox.rs 中未找到 BLOCKED_PATTERNS 或 validate_python_code，跳过修复');
    }
    
    // 检查工作目录设置
    if (content.includes('current_dir(temp_dir)')) {
        console.log('✅ sandbox.rs 已正确设置工作目录为临时目录');
    } else {
        console.log('⚠️  sandbox.rs 可能未正确设置工作目录');
    }
    
    return changesMade;
}

// 验证修复结果
function verifyFix() {
    console.log('\n=== 验证修复结果 ===');
    
    // 验证 codeGen.ts
    const codeGenContent = fs.readFileSync(codeGenPath, 'utf8');
    
    // 检查 blockedPatterns
    const blockedPatternsRegex = /const blockedPatterns\s*=\s*\[[\s\S]*?\];/g;
    const blockedPatternsMatch = codeGenContent.match(blockedPatternsRegex);
    
    if (blockedPatternsMatch) {
        console.log('当前 blockedPatterns:');
        const patterns = blockedPatternsMatch[0]
            .replace(/const blockedPatterns\s*=\s*\[/, '')
            .replace(/\];/, '')
            .split(',')
            .map(p => p.trim().replace(/['"]/g, ''))
            .filter(p => p);
        
        patterns.forEach(pattern => {
            console.log(`  - ${pattern}`);
        });
        
        const fileOpsFound = patterns.some(p => 
            ['open(', 'write(', 'read(', 'close('].includes(p)
        );
        
        console.log('文件操作模式检查:', fileOpsFound ? '❌ 仍存在文件操作模式' : '✅ 无文件操作模式');
    }
    
    // 检查系统提示词
    const hasFileOperationPermission = codeGenContent.includes('允许文件读写操作');
    console.log('系统提示词更新:', hasFileOperationPermission ? '✅ 已明确允许文件操作' : '❌ 未更新系统提示词');
    
    // 验证 sandbox.rs
    const sandboxContent = fs.readFileSync(sandboxPath, 'utf8');
    
    const fileOpsInSandbox = [
        'open(', 'write(', 'read(', 'close(',
        'os.open', 'os.write', 'os.read', 'os.close'
    ].some(pattern => {
        // 转义特殊字符
        const escapedPattern = pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`,\\s*["']${escapedPattern}["']`);
        return regex.test(sandboxContent);
    });
    
    console.log('sandbox.rs 文件操作模式检查:', fileOpsInSandbox ? '❌ 仍存在文件操作模式' : '✅ 无文件操作模式');
}

// 主函数
function main() {
    console.log('开始彻底修复安全校验规则...');
    
    // 备份文件
    const backup1 = backupFile(codeGenPath);
    const backup2 = backupFile(sandboxPath);
    
    // 修复文件
    const codeGenChanged = fixCodeGen();
    const sandboxChanged = fixSandbox();
    
    // 验证修复结果
    verifyFix();
    
    console.log('\n=== 修复总结 ===');
    console.log('文件备份:', (backup1 || backup2) ? '✅ 已备份' : '❌ 未备份');
    console.log('codeGen.ts 修改:', codeGenChanged ? '✅ 已修改' : '❌ 未修改');
    console.log('sandbox.rs 修改:', sandboxChanged ? '✅ 已修改' : '❌ 未修改');
    console.log('总体状态:', (codeGenChanged || sandboxChanged) ? '✅ 修复完成' : '✅ 无需修改');
    
    console.log('\n修复完成！合法的文件操作现在应该可以通过安全校验了。');
}

// 执行脚本
main();
