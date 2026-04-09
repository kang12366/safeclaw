const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// 项目根目录
const projectRoot = process.cwd();

// 文件路径
const mainRsPath = path.join(projectRoot, 'src-tauri', 'src', 'main.rs');
const sandboxRsPath = path.join(projectRoot, 'src-tauri', 'src', 'sandbox.rs');
const chatContextPath = path.join(projectRoot, 'src', 'contexts', 'ChatContext.tsx');

// 日志函数
function log(message, type = 'info') {
    const timestamp = new Date().toISOString();
    const prefix = type === 'error' ? '[ERROR]' : type === 'warning' ? '[WARNING]' : '[INFO]';
    console.log(`${timestamp} ${prefix} ${message}`);
}

// 备份文件
function backupFile(filePath) {
    if (fs.existsSync(filePath)) {
        const backupPath = `${filePath}.bak.${Date.now()}`;
        fs.copyFileSync(filePath, backupPath);
        log(`已备份文件: ${filePath} -> ${backupPath}`);
        return backupPath;
    }
    return null;
}

// 检查并修复 main.rs 中的命令注册
function checkMainRs() {
    log('检查 main.rs 中的 describe_image 命令注册...');
    
    if (!fs.existsSync(mainRsPath)) {
        log('main.rs 文件不存在', 'error');
        return false;
    }
    
    const content = fs.readFileSync(mainRsPath, 'utf8');
    
    // 检查是否导入了 describe_image
    const importCheck = content.includes('describe_image');
    const invokeCheck = content.includes('.invoke_handler(describe_image)');
    
    if (!importCheck || !invokeCheck) {
        log('describe_image 命令未在 main.rs 中注册', 'warning');
        
        // 备份文件
        backupFile(mainRsPath);
        
        // 修复导入
        if (!importCheck) {
            log('添加 describe_image 导入...');
            const updatedContent = content.replace(
                /use sandbox::\{([^}]+)\};/,
                (match, imports) => {
                    if (!imports.includes('describe_image')) {
                        return `use sandbox::{${imports}, describe_image};`;
                    }
                    return match;
                }
            );
            fs.writeFileSync(mainRsPath, updatedContent);
        }
        
        // 修复 invoke_handler 注册
        if (!invokeCheck) {
            log('添加 describe_image invoke_handler 注册...');
            const updatedContent = fs.readFileSync(mainRsPath, 'utf8').replace(
                /\.invoke_handler\(([^)]+)\)/,
                (match, handlers) => {
                    if (!handlers.includes('describe_image')) {
                        return `.invoke_handler(${handlers}, describe_image)`;
                    }
                    return match;
                }
            );
            fs.writeFileSync(mainRsPath, updatedContent);
        }
        
        log('main.rs 修复完成');
        return true;
    } else {
        log('describe_image 命令已正确注册');
        return true;
    }
}

// 检查并修复 sandbox.rs 中的 describe_image 函数
function checkSandboxRs() {
    log('检查 sandbox.rs 中的 describe_image 函数...');
    
    if (!fs.existsSync(sandboxRsPath)) {
        log('sandbox.rs 文件不存在', 'error');
        return false;
    }
    
    const content = fs.readFileSync(sandboxRsPath, 'utf8');
    
    // 检查模型名是否为 llava
    const modelCheck = content.includes('llava:latest') || content.includes('"llava"');
    
    // 检查提示词是否为"详细描述图片内容"
    const promptCheck = content.includes('详细描述图片内容');
    
    if (!modelCheck || !promptCheck) {
        log('describe_image 函数配置不正确', 'warning');
        
        // 备份文件
        backupFile(sandboxRsPath);
        
        // 这里可以添加更复杂的修复逻辑，但为了安全起见，只提示用户
        log('请手动检查 sandbox.rs 中的 describe_image 函数，确保：');
        log('1. 模型名为 "llava:latest"');
        log('2. 提示词为 "详细描述图片内容"');
        return false;
    } else {
        log('describe_image 函数配置正确');
        return true;
    }
}

// 检查并修复前端 ChatContext.tsx 中的前缀处理
function checkChatContext() {
    log('检查 ChatContext.tsx 中的图片前缀处理...');
    
    if (!fs.existsSync(chatContextPath)) {
        log('ChatContext.tsx 文件不存在', 'error');
        return false;
    }
    
    const content = fs.readFileSync(chatContextPath, 'utf8');
    
    // 检查是否有移除前缀的代码
    const prefixCheck = content.includes("replace(/^data:image\\/[^;]+;base64,/, '')");
    
    if (!prefixCheck) {
        log('前端未移除图片前缀', 'warning');
        
        // 备份文件
        backupFile(chatContextPath);
        
        // 查找 getImageDescription 函数并添加前缀处理
        const updatedContent = content.replace(
            /const getImageDescription = async \(file: FileInfo\): Promise<string>=> \{([\s\S]+?)(?=\};\s*\/\/)/,
            (match, funcContent) => {
                // 检查是否已经有前缀处理逻辑
                if (!funcContent.includes("replace(/^data:image\\/[^;]+;base64,/, ''")) {
                    // 在验证文件内容后添加前缀处理
                    return `const getImageDescription = async (file: FileInfo): Promise<string> => {${funcContent.replace(
                        /\/\/ 验证文件内容[\s\S]+?if \(!file\.content\) \{[\s\S]+?return '文件内容为空';[\s\S]+?\}/,
                        match => {
                            return `${match}\n      \n      // 移除图片前缀（如果有）\n      let base64Data = file.content;\n      if (base64Data && base64Data.startsWith('data:image/')) {\n        base64Data = base64Data.replace(/^data:image\\/[^;]+;base64,/, '');\n        console.log('已移除图片前缀');\n      }`;
                        }
                    )}`;
                }
                return match;
            }
        );
        
        // 更新 invoke 调用的参数
        const finalContent = updatedContent.replace(
            /await invoke<string>\('describe_image', \{([\s\S]+?)\}\);/,
            (match, params) => {
                if (params.includes('imageBase64: base64Data')) {
                    return match;
                }
                return `await invoke<string>('describe_image', {\n        imageBase64: base64Data,\n        fileName: file.name,\n        baseUrl: config.baseUrl,\n      });`;
            }
        );
        
        fs.writeFileSync(chatContextPath, finalContent);
        log('ChatContext.tsx 修复完成，已添加前缀处理逻辑');
        return true;
    } else {
        log('前端已正确处理图片前缀');
        return true;
    }
}

// 检查 Ollama 服务和模型
function checkOllama() {
    log('检查 Ollama 服务和模型...');
    
    try {
        // 检查 Ollama 是否安装
        execSync('ollama --version', { stdio: 'ignore' });
        log('Ollama 已安装');
        
        // 检查服务是否运行
        try {
            execSync('curl -s http://localhost:11434/api/tags', { stdio: 'ignore', timeout: 2000 });
            log('Ollama 服务正在运行');
        } catch (error) {
            log('Ollama 服务未运行，请启动服务: ollama serve', 'warning');
        }
        
        // 检查 llava 模型是否安装
        try {
            const output = execSync('ollama list', { encoding: 'utf8' });
            if (output.includes('llava')) {
                log('llava 模型已安装');
            } else {
                log('llava 模型未安装，请运行: ollama pull llava', 'warning');
            }
        } catch (error) {
            log('无法检查模型状态', 'error');
        }
        
    } catch (error) {
        log('Ollama 未安装，请先安装 Ollama', 'error');
        return false;
    }
    
    return true;
}

// 主函数
function main() {
    log('开始诊断图片描述问题...');
    
    let success = true;
    
    // 检查并修复 main.rs
    if (!checkMainRs()) {
        success = false;
    }
    
    // 检查 sandbox.rs
    if (!checkSandboxRs()) {
        success = false;
    }
    
    // 检查并修复 ChatContext.tsx
    if (!checkChatContext()) {
        success = false;
    }
    
    // 检查 Ollama
    if (!checkOllama()) {
        success = false;
    }
    
    log('\n诊断完成！');
    log('请重启应用并测试图片上传功能。');
    log('如果问题仍然存在，请检查以下几点：');
    log('1. Ollama 服务是否运行');
    log('2. llava 模型是否已安装');
    log('3. 网络连接是否正常');
    log('4. 图片文件格式是否支持');
}

// 运行脚本
if (require.main === module) {
    main();
}

module.exports = {
    checkMainRs,
    checkSandboxRs,
    checkChatContext,
    checkOllama,
    main
};
