import fs from 'fs';
import path from 'path';

function log(message) {
    console.log('[SafeClaw Module3] ' + message);
}

function backupFile(filePath) {
    if (fs.existsSync(filePath)) {
        const backupPath = filePath + '.backup';
        if (!fs.existsSync(backupPath)) {
            fs.copyFileSync(filePath, backupPath);
            log('已备份文件: ' + filePath + ' -> ' + backupPath);
        } else {
            log('备份文件已存在: ' + backupPath);
        }
    }
}

function readFile(filePath) {
    if (fs.existsSync(filePath)) {
        return fs.readFileSync(filePath, 'utf8');
    }
    return null;
}

function writeFile(filePath, content) {
    fs.writeFileSync(filePath, content);
    log('已创建/更新文件: ' + filePath);
}

function ensureDirectory(dirPath) {
    if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
        log('已创建目录: ' + dirPath);
    }
}

function main() {
    log('开始添加模块3：受限安全沙箱');
    
    const projectRoot = process.cwd();
    const tauriSrcDir = path.join(projectRoot, 'src-tauri', 'src');
    const frontendSrcDir = path.join(projectRoot, 'src');
    
    // 1. 创建后端沙箱文件
    const sandboxPath = path.join(tauriSrcDir, 'sandbox.rs');
    if (!fs.existsSync(sandboxPath)) {
        const sandboxContent = 'use std::collections::HashSet;\n' +
            'use std::fs;\n' +
            'use std::process::{Command, Stdio};\n' +
            'use std::path::{Path, PathBuf};\n' +
            'use tauri::{AppHandle, Manager};\n\n' +
            '// 白名单模块\n' +
            'const ALLOWED_MODULES: [&str; 10] = [\n' +
            '    "os.path",\n' +
            '    "docx",\n' +
            '    "openpyxl",\n' +
            '    "PIL",\n' +
            '    "pdfplumber",\n' +
            '    "csv",\n' +
            '    "json",\n' +
            '    "math",\n' +
            '    "re",\n' +
            '    "datetime",\n' +
            '];\n\n' +
            '// 禁止的危险函数和模块\n' +
            'const BLOCKED_PATTERNS: [&str; 15] = [\n' +
            '    "import os",\n' +
            '    "import subprocess",\n' +
            '    "import sys",\n' +
            '    "import shutil",\n' +
            '    "import glob",\n' +
            '    "import tempfile",\n' +
            '    "import threading",\n' +
            '    "import multiprocessing",\n' +
            '    "import socket",\n' +
            '    "import requests",\n' +
            '    "import urllib",\n' +
            '    "import http",\n' +
            '    "eval(",\n' +
            '    "exec(",\n' +
            '    "compile(",\n' +
            '];\n\n' +
            '// 验证Python代码安全性\n' +
            'fn validate_python_code(code: &str) -> Result<(), String> {\n' +
            '    // 检查import语句\n' +
            '    for line in code.lines() {\n' +
            '        let trimmed = line.trim();\n' +
            '        \n' +
            '        // 检查import语句\n' +
            '        if trimmed.starts_with("import ") {\n' +
            '            let module = trimmed.split_whitespace().nth(1).unwrap_or("");\n' +
            '            \n' +
            '            // 允许 os.path 但禁止其他 os 模块导入\n' +
            '            if module == "os" || module.starts_with("os.") && module != "os.path" {\n' +
            '                return Err(format!("禁止导入模块: {}", module));\n' +
            '            }\n' +
            '            \n' +
            '            // 检查其他模块\n' +
            '            if module != "os.path" && !ALLOWED_MODULES.contains(&module) && !module.starts_with(\'_\') {\n' +
            '                return Err(format!("禁止导入模块: {}", module));\n' +
            '            }\n' +
            '        } \n' +
            '        // 检查from语句\n' +
            '        else if trimmed.starts_with("from ") {\n' +
            '            let module_part = trimmed.split_whitespace().nth(1).unwrap_or("");\n' +
            '            \n' +
            '            // 允许 from os.path import，但禁止 from os import\n' +
            '            if module_part == "os" {\n' +
            '                return Err(format!("禁止从模块导入: {}", module_part));\n' +
            '            }\n' +
            '            \n' +
            '            // 检查其他模块\n' +
            '            if !ALLOWED_MODULES.contains(&module_part) && !module_part.starts_with(\'_\') {\n' +
            '                return Err(format!("禁止从模块导入: {}", module_part));\n' +
            '            }\n' +
            '        }\n' +
            '    }\n' +
            '    \n' +
            '    // 检查危险模式（排除 os.path 的安全用法）\n' +
            '    for pattern in BLOCKED_PATTERNS.iter() {\n' +
            '        if *pattern != "import os" && code.contains(pattern) {\n' +
            '            return Err(format!("检测到危险代码模式: {}", pattern));\n' +
            '        }\n' +
            '    }\n' +
            '    \n' +
            '    Ok(())\n' +
            '}\n\n' +
            '// 执行Python代码\n' +
            '#[tauri::command]\n' +
            'pub async fn execute_python(app_handle: AppHandle, code: String, files: Vec<(String, String)>) -> Result<String, String> {\n' +
            '    // 验证代码安全性\n' +
            '    validate_python_code(&code)?;\n' +
            '    \n' +
            '    // 创建临时目录\n' +
            '    let temp_dir = app_handle.path()\n' +
            '        .app_data_dir()\n' +
            '        .map_err(|e| format!("获取应用数据目录失败: {}", e))?\n' +
            '        .join("temp");\n' +
            '    \n' +
            '    fs::create_dir_all(&temp_dir)\n' +
            '        .map_err(|e| format!("创建临时目录失败: {}", e))?;\n' +
            '    \n' +
            '    // 写入上传的文件\n' +
            '    for (filename, content) in files {\n' +
            '        let file_path = temp_dir.join(&filename);\n' +
            '        fs::write(&file_path, content)\n' +
            '            .map_err(|e| format!("写入文件失败: {} - {}", filename, e))?;\n' +
            '    }\n' +
            '    \n' +
            '    // 写入Python代码文件\n' +
            '    let script_path = temp_dir.join("script.py");\n' +
            '    fs::write(&script_path, &code)\n' +
            '        .map_err(|e| format!("写入脚本文件失败: {}", e))?;\n' +
            '    \n' +
            '    // 设置环境变量\n' +
            '    let mut env = std::env::vars().collect::<Vec<_>>();\n' +
            '    env.push(("PYTHONPATH".to_string(), temp_dir.to_string_lossy().to_string()));\n' +
            '    \n' +
            '    // 执行Python代码\n' +
            '    let output = Command::new("python")\n' +
            '        .arg(&script_path)\n' +
            '        .env_clear()\n' +
            '        .envs(env)\n' +
            '        .current_dir(&temp_dir)\n' +
            '        .stdin(Stdio::null())\n' +
            '        .stdout(Stdio::piped())\n' +
            '        .stderr(Stdio::piped())\n' +
            '        .output()\n' +
            '        .map_err(|e| format!("执行Python失败: {}", e))?;\n' +
            '    \n' +
            '    // 读取输出\n' +
            '    let stdout = String::from_utf8_lossy(&output.stdout).to_string();\n' +
            '    let stderr = String::from_utf8_lossy(&output.stderr).to_string();\n' +
            '    \n' +
            '    if output.status.success() {\n' +
            '        Ok(stdout)\n' +
            '    } else {\n' +
            '        Err(format!("Python执行错误: {}", stderr))\n' +
            '    }\n' +
            '}\n';
        writeFile(sandboxPath, sandboxContent);
    } else {
        // 修复现有sandbox.rs
        let sandboxContent = readFile(sandboxPath);
        if (sandboxContent) {
            let updatedContent = sandboxContent
                .replace('use tauri::AppHandle;', 'use tauri::{AppHandle, Manager};')
                .replace('#[tauri::command]\nasync fn execute_python', '#[tauri::command]\npub async fn execute_python');
            if (updatedContent !== sandboxContent) {
                backupFile(sandboxPath);
                writeFile(sandboxPath, updatedContent);
                log('已修复sandbox.rs：添加pub关键字和Manager trait');
            }
        }
    }
    
    // 2. 更新main.rs
    const mainRsPath = path.join(tauriSrcDir, 'main.rs');
    backupFile(mainRsPath);
    
    let mainRsContent = readFile(mainRsPath);
    if (mainRsContent) {
        // 检查是否已导入Manager
        if (!mainRsContent.includes('use tauri::Manager;')) {
            // 更健壮的导入Manager的方式
            const tauriUseRegex = /use\s+tauri::\{([^}]*)\}/;
            const tauriUseMatch = mainRsContent.match(tauriUseRegex);
            
            if (tauriUseMatch) {
                // 如果已经有 use tauri::{...} 形式
                const existingImports = tauriUseMatch[1];
                if (!existingImports.includes('Manager')) {
                    mainRsContent = mainRsContent.replace(
                        tauriUseRegex,
                        'use tauri::{' + existingImports + ', Manager}'
                    );
                    log('已添加Manager trait导入（方式1）');
                }
            } else if (mainRsContent.includes('use tauri::')) {
                // 如果有 use tauri:: 形式
                mainRsContent = mainRsContent.replace('use tauri::', 'use tauri::{Manager, ');
                log('已添加Manager trait导入（方式2）');
            } else {
                // 如果没有任何tauri导入，在文件开头添加
                const firstImportIndex = mainRsContent.search(/^use\s+/m);
                if (firstImportIndex !== -1) {
                    const insertPos = mainRsContent.lastIndexOf('\n', firstImportIndex) + 1;
                    mainRsContent = mainRsContent.slice(0, insertPos) + 'use tauri::Manager;\n' + mainRsContent.slice(insertPos);
                    log('已添加Manager trait导入（方式3）');
                }
            }
        }
        
        // 检查是否已导入sandbox模块
        if (!mainRsContent.includes('mod sandbox;')) {
            // 找到mod声明的位置
            const modRegex = /^mod\s+\w+;/gm;
            const modMatches = [...mainRsContent.matchAll(modRegex)];
            
            if (modMatches.length > 0) {
                // 在最后一个mod声明后添加
                const lastModMatch = modMatches[modMatches.length - 1];
                const insertPos = lastModMatch.index + lastModMatch[0].length;
                mainRsContent = mainRsContent.slice(0, insertPos) + '\nmod sandbox;' + mainRsContent.slice(insertPos);
                log('已添加sandbox模块声明（方式1）');
            } else if (mainRsContent.includes('mod services;')) {
                // 回退方案：替换mod services
                mainRsContent = mainRsContent.replace('mod services;', 'mod sandbox;\nmod services;');
                log('已添加sandbox模块声明（方式2）');
            } else {
                // 在fn main前添加
                const mainFnIndex = mainRsContent.search(/^fn\s+main\s*\(/m);
                if (mainFnIndex !== -1) {
                    const insertPos = mainRsContent.lastIndexOf('\n', mainFnIndex) + 1;
                    mainRsContent = mainRsContent.slice(0, insertPos) + 'mod sandbox;\n' + mainRsContent.slice(insertPos);
                    log('已添加sandbox模块声明（方式3）');
                }
            }
        }
        
        // 检查是否已导入execute_python
        if (!mainRsContent.includes('use sandbox::execute_python;')) {
            // 找到其他use声明的位置
            const useRegex = /^use\s+[\w:]+;/gm;
            const useMatches = [...mainRsContent.matchAll(useRegex)];
            
            if (useMatches.length > 0) {
                // 在最后一个use声明后添加
                const lastUseMatch = useMatches[useMatches.length - 1];
                const insertPos = lastUseMatch.index + lastUseMatch[0].length;
                mainRsContent = mainRsContent.slice(0, insertPos) + '\nuse sandbox::execute_python;' + mainRsContent.slice(insertPos);
                log('已添加execute_python导入（方式1）');
            } else if (mainRsContent.includes('use services::config::ConfigManager;')) {
                // 回退方案：替换ConfigManager导入
                mainRsContent = mainRsContent.replace('use services::config::ConfigManager;', 'use services::config::ConfigManager;\nuse sandbox::execute_python;');
                log('已添加execute_python导入（方式2）');
            }
        }
        
        // 检查是否已注册execute_python命令
        if (!mainRsContent.includes('execute_python')) {
            // 使用更灵活的匹配方式
            const handlerRegex = /\.invoke_handler\s*\(\s*tauri::generate_handler!\s*\[([^\]]*)\]\s*\)/s;
            const handlerMatch = mainRsContent.match(handlerRegex);
            
            if (handlerMatch) {
                const existingCommands = handlerMatch[1];
                mainRsContent = mainRsContent.replace(
                    handlerRegex,
                    '.invoke_handler(tauri::generate_handler![' + existingCommands + '\n            execute_python])'
                );
                log('已注册execute_python命令（方式1）');
            } else {
                // 回退方案：匹配简单形式
                mainRsContent = mainRsContent.replace(
                    '.invoke_handler(tauri::generate_handler![',
                    '.invoke_handler(tauri::generate_handler![\n            execute_python,'
                );
                log('已注册execute_python命令（方式2）');
            }
        }
        
        writeFile(mainRsPath, mainRsContent);
    }
    
    // 3. 创建前端代码生成服务
    const codeGenPath = path.join(frontendSrcDir, 'services', 'codeGen.ts');
    if (!fs.existsSync(codeGenPath)) {
        ensureDirectory(path.join(frontendSrcDir, 'services'));
        const codeGenContent = 'import { llmService, Message } from \'./llm\';\n\n' +
            'export class CodeGenService {\n' +
            '    async generateCode(prompt, requirements = \'\') {\n' +
            '        const systemPrompt = "你是一个安全的Python代码生成助手。请生成符合以下要求的Python代码：\\n\\n安全要求：\\n- 只能导入白名单模块：os.path, docx, openpyxl, PIL, pdfplumber, csv, json, math, re, datetime\\n- 禁止使用系统命令、网络请求、文件系统操作（除了读取输入文件）\\n- 代码必须是自包含的，不需要额外的依赖\\n- 返回的代码必须是完整的、可执行的\\n\\n" + (requirements ? "用户需求：\\n" + requirements + "\\n\\n" : "") + "请只返回Python代码，不要包含任何解释或额外文本。";\n\n' +
            '        const messages = [\n' +
            '            { role: \'system\', content: systemPrompt },\n' +
            '            { role: \'user\', content: prompt }\n' +
            '        ];\n\n' +
            '        try {\n' +
            '            const code = await llmService.chat(messages);\n' +
            '            return this.extractCode(code);\n' +
            '        } catch (error) {\n' +
            '            console.error(\'代码生成失败:\', error);\n' +
            '            throw error;\n' +
            '        }\n' +
            '    }\n\n' +
            '    validateCode(code) {\n' +
            '        const allowedModules = [\n' +
            '            \'os.path\',\n' +
            '            \'docx\',\n' +
            '            \'openpyxl\',\n' +
            '            \'PIL\',\n' +
            '            \'pdfplumber\',\n' +
            '            \'csv\',\n' +
            '            \'json\',\n' +
            '            \'math\',\n' +
            '            \'re\',\n' +
            '            \'datetime\'\n' +
            '        ];\n\n' +
            '        const blockedPatterns = [\n' +
            '            \'import os\',\n' +
            '            \'import subprocess\',\n' +
            '            \'import sys\',\n' +
            '            \'import shutil\',\n' +
            '            \'import glob\',\n' +
            '            \'import tempfile\',\n' +
            '            \'import threading\',\n' +
            '            \'import multiprocessing\',\n' +
            '            \'import socket\',\n' +
            '            \'import requests\',\n' +
            '            \'import urllib\',\n' +
            '            \'import http\',\n' +
            '            \'eval(\',\n' +
            '            \'exec(\',\n' +
            '            \'compile(\'\n' +
            '        ];\n\n' +
            '        for (const pattern of blockedPatterns) {\n' +
            '            if (code.includes(pattern)) {\n' +
            '                return false;\n' +
            '            }\n' +
            '        }\n\n' +
            '        const importRegex = /import\\s+([\\w.]+)|from\\s+([\\w.]+)\\s+import/g;\n' +
            '        let match;\n' +
            '        while ((match = importRegex.exec(code)) !== null) {\n' +
            '            const module = match[1] || match[2];\n' +
            '            const baseModule = module.split(\'.\')[0];\n' +
            '            if (!allowedModules.some(m => m.startsWith(baseModule)) && !baseModule.startsWith(\'_\')) {\n' +
            '                return false;\n' +
            '            }\n' +
            '        }\n\n' +
            '        return true;\n' +
            '    }\n\n' +
            '    private extractCode(response) {\n' +
            '        const start = response.indexOf(\'\\`\\`\\`\');\n' +
            '        if (start !== -1) {\n' +
            '            const end = response.indexOf(\'\\`\\`\\`\', start + 3);\n' +
            '            if (end !== -1) {\n' +
            '                const codeWithLang = response.substring(start + 3, end);\n' +
            '                const firstNewline = codeWithLang.indexOf(\'\\n\');\n' +
            '                if (firstNewline !== -1) {\n' +
            '                    return codeWithLang.substring(firstNewline + 1).trim();\n' +
            '                }\n' +
            '            }\n' +
            '        }\n' +
            '        return response.trim();\n' +
            '    }\n\n' +
            '    async fixCode(code, error) {\n' +
            '        const systemPrompt = "这是一段有错误的Python代码：\\n\\n" + code + "\\n\\n错误信息：\\n" + error + "\\n\\n请修复这段代码，保持相同的功能，但解决错误。请只返回修复后的Python代码。";\n\n' +
            '        const messages = [\n' +
            '            { role: \'system\', content: systemPrompt },\n' +
            '            { role: \'user\', content: \'请修复这段代码\' }\n' +
            '        ];\n\n' +
            '        try {\n' +
            '            const fixedCode = await llmService.chat(messages);\n' +
            '            return this.extractCode(fixedCode);\n' +
            '        } catch (error) {\n' +
            '            console.error(\'代码修复失败:\', error);\n' +
            '            throw error;\n' +
            '        }\n' +
            '    }\n' +
            '}\n\n' +
            'export const codeGenService = new CodeGenService();\n';
        writeFile(codeGenPath, codeGenContent);
    }
    
    // 4. 更新ChatContext.tsx
    const chatContextPath = path.join(frontendSrcDir, 'contexts', 'ChatContext.tsx');
    backupFile(chatContextPath);
    
    let chatContextContent = readFile(chatContextPath);
    if (chatContextContent) {
        // 检查是否已导入invoke和codeGenService
        if (!chatContextContent.includes("import { invoke } from '@tauri-apps/api/core';")) {
            chatContextContent = chatContextContent.replace(
                "import { Message as LLMMessage, llmService } from '../services/llm';",
                "import { Message as LLMMessage, llmService } from '../services/llm';\nimport { invoke } from '@tauri-apps/api/core';"
            );
            log('已添加invoke导入');
        }
        if (!chatContextContent.includes("import { codeGenService } from '../services/codeGen';")) {
            chatContextContent = chatContextContent.replace(
                "import { Message as LLMMessage, llmService } from '../services/llm';",
                "import { Message as LLMMessage, llmService } from '../services/llm';\nimport { codeGenService } from '../services/codeGen';"
            );
            log('已添加codeGenService导入');
        }
        
        // 检查是否已有codeExecutionMode状态
        if (!chatContextContent.includes('codeExecutionMode')) {
            // 添加状态和方法
            chatContextContent = chatContextContent.replace(
                'interface ChatContextType {',
                'interface ChatContextType {\n  codeExecutionMode: boolean;\n  setCodeExecutionMode: (mode: boolean) => void;'
            );
            
            chatContextContent = chatContextContent.replace(
                'const [isLoading, setIsLoading] = useState(false);',
                'const [isLoading, setIsLoading] = useState(false);\n  const [codeExecutionMode, setCodeExecutionMode] = useState(false);'
            );
            
            chatContextContent = chatContextContent.replace(
                'const sendMessage = async (content: string) => {',
                'const sendMessage = async (content: string) => {\n    if (codeExecutionMode || content.trim().startsWith(\'/exec\')) {\n      // 代码执行模式\n      const codePrompt = content.trim().replace(/^\\/exec\\s*/, \'\');\n      await executeCode(codePrompt);\n      return;\n    }'
            );
            
            // 添加executeCode方法
            const executeCodeMethod = '\n' +
                '  // 执行代码\n' +
                '  const executeCode = async (prompt) => {\n' +
                '    try {\n' +
                '      // 生成代码\n' +
                '      const code = await codeGenService.generateCode(prompt);\n' +
                '      \n' +
                '      // 验证代码安全性\n' +
                '      if (!codeGenService.validateCode(code)) {\n' +
                '        const errorMsg = {\n' +
                '          id: Date.now().toString(),\n' +
                '          type: \'assistant\',\n' +
                '          content: \'代码验证失败：检测到潜在的安全风险\',\n' +
                '          timestamp: new Date(),\n' +
                '        };\n' +
                '        setMessages(prev => [...prev, errorMsg]);\n' +
                '        return;\n' +
                '      }\n' +
                '\n' +
                '      // 显示生成的代码\n' +
                '      const codeMsg = {\n' +
                '        id: Date.now().toString(),\n' +
                '        type: \'assistant\',\n' +
                '        content: \'生成的代码：\\n\\`\\`\\`python\\n\' + code + \'\\n\\`\\`\\`\',\n' +
                '        timestamp: new Date(),\n' +
                '      };\n' +
                '      setMessages(prev => [...prev, codeMsg]);\n' +
                '\n' +
                '      // 执行代码（最多重试3次）\n' +
                '      let result = \'\';\n' +
                '      let currentCode = code;\n' +
                '      let retryCount = 0;\n' +
                '\n' +
                '      while (retryCount < 3) {\n' +
                '        try {\n' +
                '          result = await invoke(\'execute_python\', {\n' +
                '            code: currentCode,\n' +
                '            files: []\n' +
                '          });\n' +
                '          break;\n' +
                '        } catch (error) {\n' +
                '          retryCount++;\n' +
                '          if (retryCount < 3) {\n' +
                '            // 尝试修复代码\n' +
                '            const fixMsg = {\n' +
                '              id: Date.now().toString(),\n' +
                '              type: \'assistant\',\n' +
                '              content: \'执行出错，尝试修复（\' + retryCount + \'/3）：\' + error.message,\n' +
                '              timestamp: new Date(),\n' +
                '            };\n' +
                '            setMessages(prev => [...prev, fixMsg]);\n' +
                '            \n' +
                '            currentCode = await codeGenService.fixCode(currentCode, error.message);\n' +
                '            \n' +
                '            const fixedCodeMsg = {\n' +
                '              id: Date.now().toString(),\n' +
                '              type: \'assistant\',\n' +
                '              content: \'修复后的代码：\\n\\`\\`\\`python\\n\' + currentCode + \'\\n\\`\\`\\`\',\n' +
                '              timestamp: new Date(),\n' +
                '            };\n' +
                '            setMessages(prev => [...prev, fixedCodeMsg]);\n' +
                '          } else {\n' +
                '            throw error;\n' +
                '          }\n' +
                '        }\n' +
                '      }\n' +
                '\n' +
                '      // 显示执行结果\n' +
                '      const resultMsg = {\n' +
                '        id: Date.now().toString(),\n' +
                '        type: \'assistant\',\n' +
                '        content: \'执行结果：\\n\\`\\`\\`\\n\' + result + \'\\n\\`\\`\\`\',\n' +
                '        timestamp: new Date(),\n' +
                '      };\n' +
                '      setMessages(prev => [...prev, resultMsg]);\n' +
                '\n' +
                '    } catch (error) {\n' +
                '      console.error(\'代码执行失败:\', error);\n' +
                '      const errorMsg = {\n' +
                '        id: Date.now().toString(),\n' +
                '        type: \'assistant\',\n' +
                '        content: \'代码执行失败：\' + error.message,\n' +
                '        timestamp: new Date(),\n' +
                '      };\n' +
                '      setMessages(prev => [...prev, errorMsg]);\n' +
                '    }\n' +
                '  };';
            
            chatContextContent = chatContextContent.replace(
                'const clearMessages = () => {',
                executeCodeMethod + '\n\n  const clearMessages = () => {'
            );
            
            // 更新Context.Provider
            chatContextContent = chatContextContent.replace(
                'value={{ messages, isLoading, sendMessage, clearMessages }}',
                'value={{ messages, isLoading, sendMessage, clearMessages, codeExecutionMode, setCodeExecutionMode }}'
            );
            
            writeFile(chatContextPath, chatContextContent);
            log('已更新ChatContext.tsx：添加代码执行功能');
        }
    }
    
    // 5. 更新Chat.tsx添加模式切换按钮
    const chatTsxPath = path.join(frontendSrcDir, 'components', 'Chat', 'Chat.tsx');
    backupFile(chatTsxPath);
    
    let chatTsxContent = readFile(chatTsxPath);
    if (chatTsxContent) {
        // 检查是否已添加模式切换功能
        if (!chatTsxContent.includes('codeExecutionMode')) {
            // 更新解构赋值
            chatTsxContent = chatTsxContent.replace(
                'const { messages, isLoading, sendMessage } = useChat();',
                'const { messages, isLoading, sendMessage, codeExecutionMode, setCodeExecutionMode } = useChat();'
            );
            
            // 添加模式切换按钮
            const modeToggle = '      <div className={styles.modeToggle}>\n' +
                '        <button\n' +
                '          className={styles.modeButton + (codeExecutionMode ? " " + styles.active : "")}\n' +
                '          onClick={() => setCodeExecutionMode(!codeExecutionMode)}\n' +
                '        >\n' +
                '          {codeExecutionMode ? \'代码执行模式\' : \'普通对话模式\'}\n' +
                '        </button>\n' +
                '      </div>';
            
            chatTsxContent = chatTsxContent.replace(
                '<div className={styles.chatContainer}>',
                '<div className={styles.chatContainer}>\n' + modeToggle
            );
            
            writeFile(chatTsxPath, chatTsxContent);
            log('已更新Chat.tsx：添加模式切换按钮');
        }
    }
    
    // 6. 添加CSS样式
    const chatCssPath = path.join(frontendSrcDir, 'components', 'Chat', 'Chat.module.css');
    backupFile(chatCssPath);
    
    let chatCssContent = readFile(chatCssPath);
    if (chatCssContent) {
        if (!chatCssContent.includes('.modeToggle')) {
            const modeStyles = '\n\n.modeToggle {\n' +
                '  display: flex;\n' +
                '  justify-content: center;\n' +
                '  padding: 10px;\n' +
                '  background-color: #f5f5f5;\n' +
                '  border-bottom: 1px solid #e0e0e0;\n' +
                '}\n' +
                '\n' +
                '.modeButton {\n' +
                '  padding: 8px 16px;\n' +
                '  border: 1px solid #ccc;\n' +
                '  border-radius: 4px;\n' +
                '  background-color: white;\n' +
                '  cursor: pointer;\n' +
                '  font-size: 14px;\n' +
                '  transition: all 0.2s;\n' +
                '}\n' +
                '\n' +
                '.modeButton:hover {\n' +
                '  background-color: #f0f0f0;\n' +
                '}\n' +
                '\n' +
                '.modeButton.active {\n' +
                '  background-color: #007acc;\n' +
                '  color: white;\n' +
                '  border-color: #007acc;\n' +
                '}';
            
            chatCssContent += modeStyles;
            writeFile(chatCssPath, chatCssContent);
            log('已更新Chat.module.css：添加模式切换样式');
        }
    }
    
    log('模块3添加完成！');
    log('请运行以下命令以完成安装：');
    log('1. npm install');
    log('2. npm run tauri dev');
}

if (import.meta.url === `file://${process.argv[1]}`) {
    main();
}

export { main };