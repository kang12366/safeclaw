const fs = require('fs');
const path = require('path');

console.log('=== SafeClaw codeGen.ts 补充修复脚本 ===');
console.log('开始修复剩余问题...\n');

const projectRoot = __dirname;
const codeGenPath = path.join(projectRoot, 'src', 'services', 'codeGen.ts');

let codeGenContent = fs.readFileSync(codeGenPath, 'utf8');

// 修复第9行重复的危险函数描述
const oldDangerousDuplicate = '危险函数（如eval, exec, compile, subprocess, os.system）（如eval, exec, compile, subprocess, os.system）';
const newDangerousSingle = '危险函数（如eval, exec, compile, subprocess, os.system）';
codeGenContent = codeGenContent.replace(oldDangerousDuplicate, newDangerousSingle);

// 更新 llmValidateCode 函数中的提示词
const oldLlmPrompt = `安全规则：
1. 只能使用白名单库：os, os.path, shutil, docx, openpyxl, PIL, pdfplumber, csv, json, math, re, datetime
2. 禁止使用任何系统命令、网络请求、危险函数（如eval, exec, compile）
3. 所有文件操作必须使用相对路径，工作目录为临时目录 /tmp/safeclaw
4. 允许文件读写操作（open, write, read, close 等），但仅限于临时目录

请仔细检查代码，判断是否安全。只返回 "安全" 或 "不安全"，不要添加任何额外解释。`;

const newLlmPrompt = `安全规则：
1. 只能使用白名单库：os, os.path, shutil, docx, openpyxl, PIL, pdfplumber, csv, json, math, re, datetime
2. 禁止使用任何系统命令、网络请求、危险函数（如eval, exec, compile, subprocess, os.system）
3. 所有文件操作必须使用相对路径（如 ./test.txt），工作目录为沙箱临时目录
4. 允许文件读写操作（open, write, read, close 等），但仅限于临时目录

请仔细检查代码，判断是否安全。只返回 "安全" 或 "不安全"，不要添加任何额外解释。`;

codeGenContent = codeGenContent.replace(oldLlmPrompt, newLlmPrompt);

// 更新 fixCode 函数中的提示词
const oldFixPrompt = `请修复这段代码，保持相同的功能，但解决错误。修复时必须严格遵守以下安全规则：
1. 只能使用白名单库：os, os.path, shutil, docx, openpyxl, PIL, pdfplumber, csv, json, math, re, datetime
2. 禁止使用任何系统命令、网络请求、危险函数
3. 所有文件操作必须使用相对路径，工作目录为临时目录 /tmp/safeclaw
4. 允许文件读写操作（open, write, read, close 等），但仅限于临时目录

请只返回修复后的Python代码，不要包含任何解释。`;

const newFixPrompt = `请修复这段代码，保持相同的功能，但解决错误。修复时必须严格遵守以下安全规则：
1. 只能使用白名单库：os, os.path, shutil, docx, openpyxl, PIL, pdfplumber, csv, json, math, re, datetime
2. 禁止使用任何系统命令、网络请求、危险函数（如eval, exec, compile, subprocess, os.system）
3. 所有文件操作必须使用相对路径（如 ./test.txt），工作目录为沙箱临时目录
4. 允许文件读写操作（open, write, read, close 等），但仅限于临时目录

请只返回修复后的Python代码，不要包含任何解释。`;

codeGenContent = codeGenContent.replace(oldFixPrompt, newFixPrompt);

// 保存修复后的文件
fs.writeFileSync(codeGenPath, codeGenContent);
console.log('✓ 已修复 codeGen.ts 中的所有问题');

console.log('\n=== 补充修复完成 ===');