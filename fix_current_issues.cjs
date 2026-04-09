const fs = require('fs');
const path = require('path');

console.log('=== SafeClaw 当前问题修复脚本 ===');
console.log('开始修复所有当前问题...\n');

const projectRoot = __dirname;

// 1. 检查 tauri.conf.json 中的 dialog.confirm 权限
console.log('1. 检查 tauri.conf.json 中的 dialog.confirm 权限');
const tauriConfPath = path.join(projectRoot, 'src-tauri', 'tauri.conf.json');
const tauriConfBackupPath = tauriConfPath + '.backup';

let tauriConfContent = fs.readFileSync(tauriConfPath, 'utf8');

// 备份文件
if (!fs.existsSync(tauriConfBackupPath)) {
    fs.writeFileSync(tauriConfBackupPath, tauriConfContent);
    console.log('   ✓ 已备份 tauri.conf.json');
}

// 检查并添加 allowlist 配置
let tauriConf = JSON.parse(tauriConfContent);

if (!tauriConf.app.allowlist) {
    tauriConf.app.allowlist = {};
}

if (!tauriConf.app.allowlist.dialog) {
    tauriConf.app.allowlist.dialog = {};
}

tauriConf.app.allowlist.dialog.confirm = true;

fs.writeFileSync(tauriConfPath, JSON.stringify(tauriConf, null, 2));
console.log('   ✓ 已确保 dialog.confirm 权限已添加');

// 2. 修改 codeGen.ts 中的系统提示词，使用相对路径
console.log('\n2. 修改 codeGen.ts 中的系统提示词');
const codeGenPath = path.join(projectRoot, 'src', 'services', 'codeGen.ts');
const codeGenBackupPath = codeGenPath + '.backup';

let codeGenContent = fs.readFileSync(codeGenPath, 'utf8');

// 备份文件
if (!fs.existsSync(codeGenBackupPath)) {
    fs.writeFileSync(codeGenBackupPath, codeGenContent);
    console.log('   ✓ 已备份 codeGen.ts');
}

// 更新系统提示词中的路径说明 - 使用字符串替换而不是模板字符串
const oldPathPattern1 = '工作目录为临时目录 /tmp/safeclaw';
const newPathPattern1 = '工作目录为沙箱临时目录';

const oldPathPattern2 = '使用 /tmp/safeclaw 目录';
const newPathPattern2 = '使用相对路径（如 ./test.txt）';

const oldPathPattern3 = '所有文件操作必须使用相对路径';
const newPathPattern3 = '所有文件操作必须使用相对路径（如 ./test.txt）';

const oldDangerousPattern1 = '危险函数（如eval, exec, compile）';
const newDangerousPattern1 = '危险函数（如eval, exec, compile, subprocess, os.system）';

const oldDangerousPattern2 = '危险函数';
const newDangerousPattern2 = '危险函数（如eval, exec, compile, subprocess, os.system）';

// 替换提示词中的路径和危险函数说明
codeGenContent = codeGenContent.replace(oldPathPattern1, newPathPattern1);
codeGenContent = codeGenContent.replace(oldPathPattern2, newPathPattern2);
codeGenContent = codeGenContent.replace(oldPathPattern3, newPathPattern3);
codeGenContent = codeGenContent.replace(oldDangerousPattern1, newDangerousPattern1);
codeGenContent = codeGenContent.replace(oldDangerousPattern2, newDangerousPattern2);

// 移除重复的规则行
codeGenContent = codeGenContent.replace(/4\. 允许文件读写操作（open, write, read, close 等），但仅限于临时目录\n4\. 允许文件读写操作（open, write, read, close 等），但仅限于临时目录/g, '4. 允许文件读写操作（open, write, read, close 等），但仅限于临时目录');

// 3. 修改 validateCode 方法，移除 open、write 等模式的拦截
const oldValidateCode = '    validateCode(_code: string): boolean {\n        // 临时禁用安全校验 - 用于测试\n        console.log(\'安全校验已临时禁用\');\n        return true;\n    }';

const newValidateCode = '    validateCode(code: string): boolean {\n        // 安全校验：只拦截真正危险的模式\n        const dangerousPatterns = [\n            /eval\\(/gi,\n            /exec\\(/gi,\n            /compile\\(/gi,\n            /subprocess\\./gi,\n            /os\\.system\\(/gi,\n            /os\\.popen\\(/gi,\n            /os\\.fork\\(/gi,\n            /os\\.exec/gi,\n            /__import__\\(/gi,\n            /open\\([\'"].*\\\\/[\'"]/gi, // 禁止使用绝对路径\n        ];\n        \n        for (const pattern of dangerousPatterns) {\n            if (pattern.test(code)) {\n                console.log(\'代码包含危险操作:\', pattern);\n                return false;\n            }\n        }\n        \n        console.log(\'代码安全校验通过\');\n        return true;\n    }';

codeGenContent = codeGenContent.replace(oldValidateCode, newValidateCode);

// 保存 codeGen.ts
fs.writeFileSync(codeGenPath, codeGenContent);
console.log('   ✓ 已更新系统提示词和 validateCode 方法');

// 4. 修改 ChatContext.tsx，在执行结果中添加文件保存位置提示
console.log('\n3. 修改 ChatContext.tsx，添加文件位置提示');
const chatContextPath = path.join(projectRoot, 'src', 'contexts', 'ChatContext.tsx');
const chatContextBackupPath = chatContextPath + '.backup';

let chatContextContent = fs.readFileSync(chatContextPath, 'utf8');

// 备份文件
if (!fs.existsSync(chatContextBackupPath)) {
    fs.writeFileSync(chatContextBackupPath, chatContextContent);
    console.log('   ✓ 已备份 ChatContext.tsx');
}

// 替换执行结果消息
const oldExecuteResult = '      // 添加执行结果消息\n      const resultMessage: Message = {\n        id: (Date.now() + 2).toString(),\n        type: \'assistant\',\n        content: `代码执行成功！\\n\\n${result}`,\n        timestamp: new Date()\n      };';

const newExecuteResult = '      // 添加执行结果消息\n      let resultContent = `代码执行成功！\\n\\n${result}\\n\\n`;\n      \n      // 如果代码涉及文件操作，提示用户文件位置\n      if (code.includes(\'open(\') || code.includes(\'write\') || code.includes(\'save\')) {\n        resultContent += \'\\n📁 文件保存位置提示：\\n\';\n        resultContent += \'生成的文件保存在沙箱临时目录中。\\n\';\n        resultContent += \'在 Windows 上：%APPDATA%\\\\SafeClaw\\\\temp\\n\';\n        resultContent += \'在 macOS 上：~/Library/Application Support/SafeClaw/temp\\n\';\n        resultContent += \'在 Linux 上：~/.config/safeclaw/temp\';\n      }\n      \n      const resultMessage: Message = {\n        id: (Date.now() + 2).toString(),\n        type: \'assistant\',\n        content: resultContent,\n        timestamp: new Date()\n      };';

chatContextContent = chatContextContent.replace(oldExecuteResult, newExecuteResult);
fs.writeFileSync(chatContextPath, chatContextContent);
console.log('   ✓ 已更新执行结果消息，添加文件位置提示');

// 5. 检查 sandbox.rs 中的安全规则
console.log('\n4. 检查 sandbox.rs 中的安全规则');
const sandboxPath = path.join(projectRoot, 'src-tauri', 'src', 'sandbox.rs');
const sandboxBackupPath = sandboxPath + '.backup';

// 备份文件
let sandboxContent = fs.readFileSync(sandboxPath, 'utf8');
if (!fs.existsSync(sandboxBackupPath)) {
    fs.writeFileSync(sandboxBackupPath, sandboxContent);
    console.log('   ✓ 已备份 sandbox.rs');
}

// 检查是否有 BLOCKED_PATTERNS 和 validate_python_code
if (!sandboxContent.includes('BLOCKED_PATTERNS') && !sandboxContent.includes('validate_python_code')) {
    console.log('   ✓ sandbox.rs 中没有 BLOCKED_PATTERNS 和 validate_python_code，无需修改');
} else {
    console.log('   ⚠️  sandbox.rs 中有安全验证代码，需要手动检查');
}

console.log('\n=== 当前问题修复完成 ===');
console.log('\n修复内容：');
console.log('1. 在 tauri.conf.json 中确保了 dialog.confirm 权限');
console.log('2. 修改了 codeGen.ts 中的系统提示词，使用相对路径（如 ./test.txt）');
console.log('3. 更新了 validateCode 方法，只拦截真正危险的模式（eval, exec, subprocess, os.system 等）');
console.log('4. 在执行结果中添加了文件保存位置提示');
console.log('\n请重启应用测试文件创建和确认对话框功能。');