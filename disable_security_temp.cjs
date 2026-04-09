const fs = require('fs');
const path = require('path');

// 文件路径
const codeGenPath = path.join(__dirname, 'src', 'services', 'codeGen.ts');
const sandboxPath = path.join(__dirname, 'src-tauri', 'src', 'sandbox.rs');

// 备份文件
function backupFile(filePath) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupPath = `${filePath}.security-disabled.${timestamp}.backup`;
    fs.copyFileSync(filePath, backupPath);
    console.log(`已备份文件: ${backupPath}`);
    return backupPath;
}

// 禁用 codeGen.ts 中的安全校验
function disableCodeGenSecurity() {
    console.log('开始禁用 codeGen.ts 中的安全校验...');
    
    let content = fs.readFileSync(codeGenPath, 'utf8');
    
    // 备份原文件
    const backupPath = backupFile(codeGenPath);
    
    // 找到 validateCode 方法并替换为直接返回 true
    const validateCodeRegex = /validateCode\(code: string\): boolean \{[\s\S]*?return true;\s*\}/;
    const match = content.match(validateCodeRegex);
    
    if (match) {
        console.log('已找到 validateCode 方法，准备替换...');
        
        // 替换为简化版本
        const newValidateCode = `validateCode(code: string): boolean {
        // 临时禁用安全校验 - 用于测试
        console.log('安全校验已临时禁用');
        return true;
    }`;
        
        content = content.replace(validateCodeRegex, newValidateCode);
        console.log('已将 validateCode 方法替换为直接返回 true');
    } else {
        // 如果找不到完整的方法，尝试另一种方式
        console.log('尝试查找并替换 validateCode 方法...');
        const simpleValidateCodeRegex = /validateCode\([^{]*\{[\s\S]*?return.*?;\s*\}/;
        const simpleMatch = content.match(simpleValidateCodeRegex);
        
        if (simpleMatch) {
            const newValidateCode = `validateCode(code: string): boolean {
        // 临时禁用安全校验 - 用于测试
        console.log('安全校验已临时禁用');
        return true;
    }`;
            content = content.replace(simpleMatch[0], newValidateCode);
            console.log('已将 validateCode 方法替换为直接返回 true');
        } else {
            console.error('未找到 validateCode 方法');
            return false;
        }
    }
    
    // 注释掉 blockedPatterns 相关的代码
    const blockedPatternsRegex = /const blockedPatterns\s*=\s*\[[\s\S]*?\];/g;
    content = content.replace(blockedPatternsRegex, '// 临时注释掉 blockedPatterns - 安全校验已禁用\n        // const blockedPatterns = [\n        //     \'import subprocess\',\n        //     \'import sys\',\n        //     \'import glob\',\n        //     \'import tempfile\',\n        //     \'import threading\',\n        //     \'import multiprocessing\',\n        //     \'import socket\',\n        //     \'import requests\',\n        //     \'import urllib\',\n        //     \'import http\',\n        //     \'eval(\',\n        //     \'exec(\',\n        //     \'compile(\',\n        //     \'__import__\'\n        // ];');
    
    // 注释掉 blockedPatterns 检查循环
    const blockedPatternsCheckRegex = /for \(const pattern of blockedPatterns\) \{[\s\S]*?\}/g;
    content = content.replace(blockedPatternsCheckRegex, '// 临时注释掉 blockedPatterns 检查 - 安全校验已禁用');
    
    // 保存修改
    fs.writeFileSync(codeGenPath, content);
    console.log('codeGen.ts 安全校验已禁用');
    return true;
}

// 禁用 sandbox.rs 中的安全校验
function disableSandboxSecurity() {
    console.log('开始禁用 sandbox.rs 中的安全校验...');
    
    let content = fs.readFileSync(sandboxPath, 'utf8');
    
    // 备份原文件
    const backupPath = backupFile(sandboxPath);
    
    // 查找 validate_python_code 函数
    const validateFunctionRegex = /fn validate_python_code\([^{]*\{[\s\S]*?\}/;
    const match = content.match(validateFunctionRegex);
    
    if (match) {
        console.log('已找到 validate_python_code 函数，准备修改...');
        
        // 获取函数声明部分
        const functionMatch = content.match(/fn validate_python_code\([^{]*\{/);
        if (functionMatch) {
            const functionDeclaration = functionMatch[0];
            const newFunction = `${functionDeclaration}\n        // 临时禁用安全校验 - 用于测试\n        return Ok(());\n    }`;
            
            content = content.replace(match[0], newFunction);
            console.log('已在 validate_python_code 函数开头添加 return Ok(())');
        } else {
            console.error('无法获取函数声明部分');
            return false;
        }
    } else {
        console.log('未找到 validate_python_code 函数，跳过修改');
        return true;
    }
    
    // 检查并确保工作目录设置正确
    if (content.includes('current_dir(temp_dir)')) {
        console.log('✅ sandbox.rs 已正确设置工作目录为临时目录');
    } else {
        console.log('⚠️  sandbox.rs 可能未正确设置工作目录');
    }
    
    // 保存修改
    fs.writeFileSync(sandboxPath, content);
    console.log('sandbox.rs 安全校验已禁用');
    return true;
}

// 验证修复结果
function verifySecurityDisabled() {
    console.log('\n=== 验证安全校验禁用结果 ===');
    
    // 验证 codeGen.ts
    const codeGenContent = fs.readFileSync(codeGenPath, 'utf8');
    
    const hasDirectReturn = codeGenContent.includes('return true;') && codeGenContent.includes('安全校验已临时禁用');
    const hasBlockedPatternsCommented = codeGenContent.includes('// 临时注释掉 blockedPatterns');
    
    console.log('codeGen.ts 验证:');
    console.log('  - 直接返回 true:', hasDirectReturn ? '✅ 已禁用' : '❌ 未禁用');
    console.log('  - blockedPatterns 已注释:', hasBlockedPatternsCommented ? '✅ 已注释' : '❌ 未注释');
    
    // 验证 sandbox.rs
    const sandboxContent = fs.readFileSync(sandboxPath, 'utf8');
    
    const hasEarlyReturn = sandboxContent.includes('return Ok(());') && sandboxContent.includes('临时禁用安全校验');
    
    console.log('sandbox.rs 验证:');
    console.log('  - 提前返回 Ok(())', hasEarlyReturn ? '✅ 已禁用' : '❌ 未禁用');
    
    return hasDirectReturn && hasBlockedPatternsCommented && hasEarlyReturn;
}

// 显示使用说明
function showUsageInstructions() {
    console.log('\n=== 使用说明 ===');
    console.log('1. 重启开发服务器: npm run dev');
    console.log('2. 在应用中测试代码执行功能');
    console.log('3. 测试代码示例:');
    console.log('   ```python');
    console.log('   # 创建一个名为 test.txt 的文件，内容为 Hello');
    console.log('   with open("test.txt", "w") as f:');
    console.log('       f.write("Hello")');
    console.log('   print("文件创建成功")');
    console.log('   ```');
    console.log('4. 测试完成后，使用备份文件恢复安全校验');
    console.log('   - codeGen.ts: 从 .security-disabled.*.backup 恢复');
    console.log('   - sandbox.rs: 从 .security-disabled.*.backup 恢复');
}

// 主函数
function main() {
    console.log('开始临时禁用所有安全校验...');
    
    try {
        // 禁用 codeGen.ts 安全校验
        const codeGenSuccess = disableCodeGenSecurity();
        
        // 禁用 sandbox.rs 安全校验
        const sandboxSuccess = disableSandboxSecurity();
        
        // 验证结果
        const verificationSuccess = verifySecurityDisabled();
        
        console.log('\n=== 执行结果 ===');
        console.log('codeGen.ts 禁用:', codeGenSuccess ? '✅ 成功' : '❌ 失败');
        console.log('sandbox.rs 禁用:', sandboxSuccess ? '✅ 成功' : '❌ 失败');
        console.log('验证结果:', verificationSuccess ? '✅ 通过' : '❌ 未通过');
        
        if (codeGenSuccess && sandboxSuccess) {
            console.log('\n🎉 安全校验已临时禁用！');
            showUsageInstructions();
        } else {
            console.log('\n❌ 安全校验禁用失败，请检查错误信息');
        }
        
    } catch (error) {
        console.error('执行过程中发生错误:', error.message);
        process.exit(1);
    }
}

// 执行脚本
main();
