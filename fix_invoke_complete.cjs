const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// 文件路径
const chatContextPath = path.join(__dirname, 'src', 'contexts', 'ChatContext.tsx');
const mainRsPath = path.join(__dirname, 'src-tauri', 'src', 'main.rs');
const sandboxRsPath = path.join(__dirname, 'src-tauri', 'src', 'sandbox.rs');

function log(message) {
    console.log(`[${new Date().toISOString()}] ${message}`);
}

function backupFile(filePath) {
    const backupPath = `${filePath}.backup.${new Date().toISOString().replace(/[:.]/g, '-')}`;
    fs.copyFileSync(filePath, backupPath);
    log(`备份文件已创建: ${backupPath}`);
    return backupPath;
}

function deleteDirRecursive(dir) {
    try {
        if (fs.existsSync(dir)) {
            fs.readdirSync(dir).forEach((file) => {
                const curPath = path.join(dir, file);
                if (fs.lstatSync(curPath).isDirectory()) {
                    deleteDirRecursive(curPath);
                } else {
                    fs.unlinkSync(curPath);
                }
            });
            fs.rmdirSync(dir);
            return true;
        }
        return false;
    } catch (error) {
        log(`删除目录失败 ${dir}: ${error.message}`);
        return false;
    }
}

function fixInvokeComplete() {
    log('=== 开始彻底修复 invoke 未定义问题 ===');
    
    try {
        let allSuccess = true;
        
        // 1. 检查并修复 ChatContext.tsx
        log('=== 处理 ChatContext.tsx ===');
        if (!fs.existsSync(chatContextPath)) {
            log(`错误: 文件不存在 - ${chatContextPath}`);
            return false;
        }
        
        let content = fs.readFileSync(chatContextPath, 'utf8');
        backupFile(chatContextPath);
        
        // 检查并添加 invoke 导入
        const invokeImportRegex = /import\s+{[^}]*invoke[^}]*}\s+from\s+['"]@tauri-apps\/api\/core['"]/;
        if (!invokeImportRegex.test(content)) {
            log('添加 invoke 导入');
            content = "import { invoke } from '@tauri-apps/api/core';\n" + content;
        } else {
            log('invoke 导入已存在');
        }
        
        // 检查是否有 window.__TAURI__.invoke 调用
        const windowInvokeRegex = /window\.__TAURI__\.invoke/g;
        const windowInvokeMatches = content.match(windowInvokeRegex);
        if (windowInvokeMatches && windowInvokeMatches.length > 0) {
            log(`替换 ${windowInvokeMatches.length} 处 window.__TAURI__.invoke 为 invoke`);
            content = content.replace(windowInvokeRegex, 'invoke');
        } else {
            log('未发现 window.__TAURI__.invoke 调用');
        }
        
        // 在 executeCode 函数中添加更多调试信息
        const executeCodeRegex = /(const\s+executeCode\s*=\s*async\s*\([^)]*\)\s*=>\s*\{)/;
        const debugLogs = `
    console.log('=== invoke 调试信息 ===');
    console.log('invoke:', invoke);
    console.log('invoke type:', typeof invoke);
    console.log('是否为函数:', typeof invoke === 'function');`;
        
        if (executeCodeRegex.test(content)) {
            content = content.replace(executeCodeRegex, `$1${debugLogs}`);
            log('已添加详细调试日志');
        } else {
            log('警告: 未找到 executeCode 函数');
            allSuccess = false;
        }
        
        // 保存 ChatContext.tsx
        fs.writeFileSync(chatContextPath, content, 'utf8');
        log('ChatContext.tsx 修复完成');
        
        // 2. 检查并修复 main.rs
        log('=== 处理 main.rs ===');
        if (!fs.existsSync(mainRsPath)) {
            log(`错误: 文件不存在 - ${mainRsPath}`);
            return false;
        }
        
        let mainRsContent = fs.readFileSync(mainRsPath, 'utf8');
        backupFile(mainRsPath);
        
        // 确保导入 execute_python
        if (!mainRsContent.includes('use sandbox::execute_python;')) {
            const importPosition = mainRsContent.indexOf('use sandbox::describe_image;');
            if (importPosition !== -1) {
                const insertAfter = mainRsContent.indexOf(';', importPosition) + 1;
                mainRsContent = mainRsContent.slice(0, insertAfter) + '\nuse sandbox::execute_python;' + mainRsContent.slice(insertAfter);
                log('已添加 execute_python 导入');
            }
        }
        
        // 确保 invoke_handler 注册了 execute_python
        const invokeHandlerRegex = /invoke_handler\(tauri::generate_handler!\[\s*([\s\S]*?)\s*\]\)/;
        const match = mainRsContent.match(invokeHandlerRegex);
        
        if (match) {
            const handlerList = match[1];
            if (!handlerList.includes('execute_python')) {
                mainRsContent = mainRsContent.replace(
                    handlerList,
                    handlerList + '\n            execute_python,'
                );
                log('已在 invoke_handler 中注册 execute_python');
            }
        }
        
        // 保存 main.rs
        fs.writeFileSync(mainRsPath, mainRsContent, 'utf8');
        log('main.rs 修复完成');
        
        // 3. 检查 sandbox.rs 中的 execute_python 函数
        log('=== 检查 sandbox.rs ===');
        if (!fs.existsSync(sandboxRsPath)) {
            log(`错误: 文件不存在 - ${sandboxRsPath}`);
            return false;
        }
        
        const sandboxContent = fs.readFileSync(sandboxRsPath, 'utf8');
        if (!sandboxContent.includes('pub async fn execute_python')) {
            log('警告: sandbox.rs 中未找到 execute_python 函数');
            allSuccess = false;
        } else {
            log('sandbox.rs 中存在 execute_python 函数');
        }
        
        // 4. 清理缓存
        log('=== 清理缓存 ===');
        
        // 删除 Vite 缓存
        const viteCachePath = path.join(__dirname, 'node_modules', '.vite');
        deleteDirRecursive(viteCachePath);
        
        // 删除 Tauri 构建缓存
        const tauriTargetPath = path.join(__dirname, 'src-tauri', 'target');
        deleteDirRecursive(tauriTargetPath);
        
        // 删除 dist 目录
        const distPath = path.join(__dirname, 'dist');
        deleteDirRecursive(distPath);
        
        log('所有缓存已清理');
        
        // 5. 重新构建项目
        log('=== 重新构建项目 ===');
        
        try {
            log('安装依赖...');
            execSync('npm install', { stdio: 'inherit', cwd: __dirname });
            log('依赖安装完成');
            
            log('构建前端...');
            execSync('npm run build', { stdio: 'inherit', cwd: __dirname });
            log('前端构建完成');
            
            log('构建 Tauri 应用...');
            execSync('npm run tauri build', { stdio: 'inherit', cwd: __dirname });
            log('Tauri 应用构建完成');
            
        } catch (error) {
            log(`构建失败: ${error.message}`);
            allSuccess = false;
        }
        
        log('=== 修复完成 ===');
        log('请重启应用以确保所有更改生效');
        
        return allSuccess;
        
    } catch (error) {
        log(`修复过程中发生错误: ${error.message}`);
        return false;
    }
}

// 执行修复
const success = fixInvokeComplete();
process.exit(success ? 0 : 1);
