const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// 文件路径
const chatContextPath = path.join(__dirname, 'src', 'contexts', 'ChatContext.tsx');
const mainRsPath = path.join(__dirname, 'src-tauri', 'src', 'main.rs');
const packageJsonPath = path.join(__dirname, 'package.json');
const viteCachePath = path.join(__dirname, 'node_modules', '.vite');

function log(message) {
    console.log(`[${new Date().toISOString()}] ${message}`);
}

function backupFile(filePath) {
    const backupPath = `${filePath}.backup.${new Date().toISOString().replace(/[:.]/g, '-')}`;
    fs.copyFileSync(filePath, backupPath);
    log(`备份文件已创建: ${backupPath}`);
    return backupPath;
}

function deleteViteCache() {
    try {
        if (fs.existsSync(viteCachePath)) {
            const deleteDirRecursive = (dir) => {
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
                }
            };
            deleteDirRecursive(viteCachePath);
            log('Vite 缓存目录已删除');
            return true;
        } else {
            log('Vite 缓存目录不存在');
            return false;
        }
    } catch (error) {
        log(`删除 Vite 缓存失败: ${error.message}`);
        return false;
    }
}

function fixInvokeDefinitive() {
    log('=== 开始全面修复 invoke 未定义问题 ===');
    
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
            const insertPosition = content.indexOf('import * as dialog') !== -1 
                ? content.indexOf('import * as dialog')
                : content.indexOf('import React');
            
            if (insertPosition !== -1) {
                content = content.slice(0, insertPosition) + "import { invoke } from '@tauri-apps/api/core';\n" + content.slice(insertPosition);
            } else {
                content = "import { invoke } from '@tauri-apps/api/core';\n" + content;
            }
        } else {
            log('invoke 导入已存在');
        }
        
        // 检查变量遮蔽
        const variableShadowingRegex = /(let|const|var)\s+\s*invoke\s*=/g;
        const shadowingMatches = content.match(variableShadowingRegex);
        if (shadowingMatches && shadowingMatches.length > 0) {
            log(`警告: 发现 ${shadowingMatches.length} 处变量遮蔽`);
            allSuccess = false;
        } else {
            log('未发现变量遮蔽');
        }
        
        // 在 executeCode 函数开头添加调试日志
        const executeCodeRegex = /(const\s+executeCode\s*=\s*async\s*\([^)]*\)\s*=>\s*\{)/;
        const debugLog = 'console.log(\'invoke type:\', typeof invoke);';
        
        if (executeCodeRegex.test(content)) {
            content = content.replace(executeCodeRegex, `$1\n    ${debugLog}`);
            log('已添加调试日志');
        } else {
            log('警告: 未找到 executeCode 函数');
            allSuccess = false;
        }
        
        // 保存 ChatContext.tsx
        fs.writeFileSync(chatContextPath, content, 'utf8');
        log('ChatContext.tsx 修复完成');
        
        // 2. 检查 package.json 中 @tauri-apps/api 版本
        log('=== 检查 @tauri-apps/api 版本 ===');
        const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
        const apiVersion = packageJson.dependencies['@tauri-apps/api'];
        log(`当前 @tauri-apps/api 版本: ${apiVersion}`);
        // 这里可以添加版本检查逻辑，暂不自动更新
        
        // 3. 删除 Vite 缓存
        log('=== 删除 Vite 缓存 ===');
        deleteViteCache();
        
        // 4. 检查并修复 main.rs 中的命令注册
        log('=== 处理 main.rs ===');
        if (!fs.existsSync(mainRsPath)) {
            log(`错误: 文件不存在 - ${mainRsPath}`);
            return false;
        }
        
        let mainRsContent = fs.readFileSync(mainRsPath, 'utf8');
        backupFile(mainRsPath);
        
        // 检查是否导入了 execute_python
        if (!mainRsContent.includes('use sandbox::execute_python;')) {
            // 在其他 sandbox 导入后添加
            const importPosition = mainRsContent.indexOf('use sandbox::describe_image;');
            if (importPosition !== -1) {
                const insertAfter = mainRsContent.indexOf(';', importPosition) + 1;
                mainRsContent = mainRsContent.slice(0, insertAfter) + '\nuse sandbox::execute_python;' + mainRsContent.slice(insertAfter);
                log('已添加 execute_python 导入');
            }
        } else {
            log('execute_python 导入已存在');
        }
        
        // 检查 invoke_handler 是否注册了 execute_python
        const invokeHandlerRegex = /invoke_handler\(tauri::generate_handler!\[\s*([\s\S]*?)\s*\]\)/;
        const match = mainRsContent.match(invokeHandlerRegex);
        
        if (match) {
            const handlerList = match[1];
            if (!handlerList.includes('execute_python')) {
                // 在 handler 列表末尾添加 execute_python
                const lastCommaPos = handlerList.lastIndexOf(',');
                if (lastCommaPos !== -1) {
                    mainRsContent = mainRsContent.replace(
                        handlerList,
                        handlerList.slice(0, lastCommaPos + 1) + '\n            execute_python,' + handlerList.slice(lastCommaPos + 1)
                    );
                    log('已在 invoke_handler 中注册 execute_python');
                } else {
                    log('警告: 无法找到合适位置添加 execute_python 到 handler 列表');
                    allSuccess = false;
                }
            } else {
                log('execute_python 已在 invoke_handler 中注册');
            }
        } else {
            log('警告: 未找到 invoke_handler');
            allSuccess = false;
        }
        
        // 保存 main.rs
        fs.writeFileSync(mainRsPath, mainRsContent, 'utf8');
        log('main.rs 修复完成');
        
        // 5. 构建项目验证修复
        log('=== 构建项目验证修复 ===');
        try {
            execSync('npm run build', { stdio: 'inherit', cwd: __dirname });
            log('构建成功！');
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
const success = fixInvokeDefinitive();
process.exit(success ? 0 : 1);
