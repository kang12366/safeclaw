const fs = require('fs');
const path = require('path');

// 文件路径
const codeGenPath = path.join(__dirname, 'src', 'services', 'codeGen.ts');
const sandboxPath = path.join(__dirname, 'src-tauri', 'src', 'sandbox.rs');

// 备份文件
function backupFile(filePath) {
    const backupPath = `${filePath}.backup`;
    if (!fs.existsSync(backupPath)) {
        fs.copyFileSync(filePath, backupPath);
        console.log(`已备份: ${backupPath}`);
    }
}

// 修复 codeGen.ts
function fixCodeGen() {
    console.log('开始修复 codeGen.ts...');
    
    let content = fs.readFileSync(codeGenPath, 'utf8');
    
    // 更新系统提示词，明确文件操作使用相对路径和临时目录
    const oldSystemPrompt = `你是一个安全的Python代码生成助手。请生成符合以下严格安全规则的Python代码：

安全规则（必须严格遵守）：
1. 只能使用白名单库：os, os.path, shutil, docx, openpyxl, PIL, pdfplumber, csv, json, math, re, datetime
2. 禁止使用任何系统命令、网络请求、危险函数（如eval, exec, compile）
3. 所有文件操作必须在临时目录 /tmp/safeclaw 内进行
4. 代码必须是自包含的，不需要额外的依赖
5. 返回的代码必须是完整的、可执行的`;

    const newSystemPrompt = `你是一个安全的Python代码生成助手。请生成符合以下严格安全规则的Python代码：

安全规则（必须严格遵守）：
1. 只能使用白名单库：os, os.path, shutil, docx, openpyxl, PIL, pdfplumber, csv, json, math, re, datetime
2. 禁止使用任何系统命令、网络请求、危险函数（如eval, exec, compile）
3. 所有文件操作必须使用相对路径，工作目录为临时目录 /tmp/safeclaw
4. 代码必须是自包含的，不需要额外的依赖
5. 返回的代码必须是完整的、可执行的`;

    content = content.replace(oldSystemPrompt, newSystemPrompt);
    
    // 更新 llmValidateCode 中的系统提示词
    const oldLlmPrompt = `安全规则：
1. 只能使用白名单库：os, os.path, shutil, docx, openpyxl, PIL, pdfplumber, csv, json, math, re, datetime
2. 禁止使用任何系统命令、网络请求、危险函数（如eval, exec, compile）
3. 所有文件操作必须在临时目录 /tmp/safeclaw 内进行`;

    const newLlmPrompt = `安全规则：
1. 只能使用白名单库：os, os.path, shutil, docx, openpyxl, PIL, pdfplumber, csv, json, math, re, datetime
2. 禁止使用任何系统命令、网络请求、危险函数（如eval, exec, compile）
3. 所有文件操作必须使用相对路径，工作目录为临时目录 /tmp/safeclaw`;

    content = content.replace(oldLlmPrompt, newLlmPrompt);
    
    // 更新 fixCode 中的系统提示词
    const oldFixPrompt = `请修复这段代码，保持相同的功能，但解决错误。修复时必须严格遵守以下安全规则：
1. 只能使用白名单库：os, os.path, shutil, docx, openpyxl, PIL, pdfplumber, csv, json, math, re, datetime
2. 禁止使用任何系统命令、网络请求、危险函数
3. 所有文件操作必须在临时目录 /tmp/safeclaw 内进行`;

    const newFixPrompt = `请修复这段代码，保持相同的功能，但解决错误。修复时必须严格遵守以下安全规则：
1. 只能使用白名单库：os, os.path, shutil, docx, openpyxl, PIL, pdfplumber, csv, json, math, re, datetime
2. 禁止使用任何系统命令、网络请求、危险函数
3. 所有文件操作必须使用相对路径，工作目录为临时目录 /tmp/safeclaw`;

    content = content.replace(oldFixPrompt, newFixPrompt);
    
    fs.writeFileSync(codeGenPath, content);
    console.log('codeGen.ts 修复完成');
}

// 修复 sandbox.rs
function fixSandbox() {
    console.log('开始修复 sandbox.rs...');
    
    let content = fs.readFileSync(sandboxPath, 'utf8');
    
    // 检查是否存在 BLOCKED_PATTERNS
    if (content.includes('BLOCKED_PATTERNS')) {
        // 如果存在，移除 open( 等合法文件操作模式
        // 这里假设 BLOCKED_PATTERNS 的格式类似于：
        // const BLOCKED_PATTERNS = ["open(", "write(", ...];
        content = content.replace(
            /const BLOCKED_PATTERNS\s*=\s*\[[\s\S]*?\];/g,
            match => {
                return match
                    .replace(/,\s*["']open\(["'][^]]*/g, '')
                    .replace(/,\s*["']write\(["'][^]]*/g, '')
                    .replace(/,\s*["']os\.open\(["'][^]]*/g, '')
                    .replace(/,\s*["']os\.write\(["'][^]]*/g, '')
                    .replace(/,\s*["']io\.open\(["'][^]]*/g, '')
                    .replace(/,\s*["']io\.write\(["'][^]]*/g, '')
                    .replace(/\[\s*,\s*/g, '[')
                    .replace(/,\s*\]/g, ']');
            }
        );
        console.log('sandbox.rs 中的 BLOCKED_PATTERNS 已更新');
    } else {
        console.log('sandbox.rs 中未找到 BLOCKED_PATTERNS，跳过修复');
    }
    
    fs.writeFileSync(sandboxPath, content);
    console.log('sandbox.rs 修复完成');
}

// 主函数
function main() {
    console.log('开始修复安全规则...');
    
    // 备份文件
    backupFile(codeGenPath);
    backupFile(sandboxPath);
    
    // 修复文件
    fixCodeGen();
    fixSandbox();
    
    console.log('所有修复完成！');
}

// 执行脚本
main();
