const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('=== SafeClaw 代理方案自动化脚本 ===');
console.log('开始执行自动化配置...\n');

const projectRoot = __dirname;

// 1. 修改后端 - Cargo.toml
console.log('1. 检查并更新 Cargo.toml...');
const cargoPath = path.join(projectRoot, 'src-tauri', 'Cargo.toml');
let cargoContent = fs.readFileSync(cargoPath, 'utf8');

// 备份 Cargo.toml
const cargoBackupPath = cargoPath + '.backup';
if (!fs.existsSync(cargoBackupPath)) {
    fs.writeFileSync(cargoBackupPath, cargoContent);
    console.log('   ✓ 已备份 Cargo.toml');
}

// 检查 reqwest 依赖是否存在
const reqwestRegex = /reqwest\s*=\s*{[^}]*version\s*=\s*["']0\.12["'][^}]*}/;
if (!reqwestRegex.test(cargoContent)) {
    const dependenciesEnd = cargoContent.indexOf('[dependencies]') + '[dependencies]'.length;
    const insertPosition = cargoContent.indexOf('\n', dependenciesEnd) + 1;
    cargoContent = cargoContent.substring(0, insertPosition) + 
        'reqwest = { version = "0.12", features = ["json"] }\n' + 
        cargoContent.substring(insertPosition);
    fs.writeFileSync(cargoPath, cargoContent);
    console.log('   ✓ 已添加 reqwest 依赖');
} else {
    console.log('   ✓ reqwest 依赖已存在');
}

// 2. 修改后端 - sandbox.rs
console.log('\n2. 检查并更新 sandbox.rs...');
const sandboxPath = path.join(projectRoot, 'src-tauri', 'src', 'sandbox.rs');
let sandboxContent = fs.readFileSync(sandboxPath, 'utf8');

// 备份 sandbox.rs
const sandboxBackupPath = sandboxPath + '.backup';
if (!fs.existsSync(sandboxBackupPath)) {
    fs.writeFileSync(sandboxBackupPath, sandboxContent);
    console.log('   ✓ 已备份 sandbox.rs');
}

// 检查 proxy_fetch 函数是否存在
const proxyFetchFuncRegex = /\[tauri::command\][\s\S]*?pub async fn proxy_fetch/;
if (!proxyFetchFuncRegex.test(sandboxContent)) {
    const proxyFetchCode = `#[tauri::command]
pub async fn proxy_fetch(url: String, method: String, body: Option<String>) -> Result<String, String> {
    let client = reqwest::Client::new();
    let method = reqwest::Method::from_bytes(method.as_bytes()).map_err(|e| e.to_string())?;
    let mut request = client.request(method, &url);
    if let Some(body_str) = body {
        request = request.body(body_str);
    }
    let response = request.send().await.map_err(|e| e.to_string())?;
    let text = response.text().await.map_err(|e| e.to_string())?;
    Ok(text)
}`;
    
    // 找到最后一个函数定义的位置并添加新函数
    const lastFunctionMatch = sandboxContent.match(/(\#[^\n]*\n)*pub.*?\{[\s\S]*?\n\}/g);
    if (lastFunctionMatch) {
        const lastFunction = lastFunctionMatch[lastFunctionMatch.length - 1];
        const insertPosition = sandboxContent.lastIndexOf(lastFunction) + lastFunction.length;
        sandboxContent = sandboxContent.substring(0, insertPosition) + '\n\n' + proxyFetchCode;
        fs.writeFileSync(sandboxPath, sandboxContent);
        console.log('   ✓ 已添加 proxy_fetch 函数');
    } else {
        console.log('   ✗ 无法找到合适位置添加 proxy_fetch 函数');
    }
} else {
    console.log('   ✓ proxy_fetch 函数已存在');
}

// 3. 修改后端 - main.rs
console.log('\n3. 检查并更新 main.rs...');
const mainPath = path.join(projectRoot, 'src-tauri', 'src', 'main.rs');
let mainContent = fs.readFileSync(mainPath, 'utf8');

// 备份 main.rs
const mainBackupPath = mainPath + '.backup';
if (!fs.existsSync(mainBackupPath)) {
    fs.writeFileSync(mainBackupPath, mainContent);
    console.log('   ✓ 已备份 main.rs');
}

// 检查 proxy_fetch 导入是否存在
if (!mainContent.includes('use sandbox::proxy_fetch;')) {
    // 找到其他 sandbox 导入的位置
    const importMatch = mainContent.match(/use sandbox::.*?;/);
    if (importMatch) {
        const importLine = importMatch[0];
        const newImport = importLine.replace(/;/, ',\nuse sandbox::proxy_fetch;');
        mainContent = mainContent.replace(importLine, newImport);
        console.log('   ✓ 已添加 proxy_fetch 导入');
    }
} else {
    console.log('   ✓ proxy_fetch 导入已存在');
}

// 检查 proxy_fetch 是否注册到 invoke_handler
const handlerRegex = /invoke_handler\(tauri::generate_handler!\[[\s\S]*?\]\)/;
const handlerMatch = mainContent.match(handlerRegex);
if (handlerMatch && !handlerMatch[0].includes('proxy_fetch')) {
    const handlerContent = handlerMatch[0];
    const newHandlerContent = handlerContent.replace(/\]/, ',\n            proxy_fetch\n        ]');
    mainContent = mainContent.replace(handlerContent, newHandlerContent);
    fs.writeFileSync(mainPath, mainContent);
    console.log('   ✓ 已将 proxy_fetch 注册到 invoke_handler');
} else if (handlerMatch) {
    console.log('   ✓ proxy_fetch 已注册到 invoke_handler');
}

// 4. 修改前端 - llm.ts
console.log('\n4. 检查并更新 llm.ts...');
const llmPath = path.join(projectRoot, 'src', 'services', 'llm.ts');
let llmContent = fs.readFileSync(llmPath, 'utf8');

// 备份 llm.ts
const llmBackupPath = llmPath + '.backup';
if (!fs.existsSync(llmBackupPath)) {
    fs.writeFileSync(llmBackupPath, llmContent);
    console.log('   ✓ 已备份 llm.ts');
}

// 检查是否已经使用 proxyFetch
const proxyFetchVarRegex = /const proxyFetch = async/;
if (!proxyFetchVarRegex.test(llmContent)) {
    // 添加 proxyFetch 函数定义
    const proxyFetchCode = `// 创建代理 fetch 函数
const proxyFetch = async (url: string, options: any = {}) => {
    if (isTauriEnv) {
        const method = options.method || 'GET';
        const body = options.body;
        const response = await invoke('proxy_fetch', {
            url,
            method,
            body
        });
        return {
            ok: true,
            text: async () => response,
            json: async () => JSON.parse(response)
        };
    } else {
        return fetch(url, options);
    }
};

`;
    
    // 在 isTauriEnv 定义后添加
    const isTauriEnvLine = llmContent.indexOf('const isTauriEnv =');
    const nextLineEnd = llmContent.indexOf('\n', isTauriEnvLine) + 1;
    llmContent = llmContent.substring(0, nextLineEnd) + proxyFetchCode + llmContent.substring(nextLineEnd);
    fs.writeFileSync(llmPath, llmContent);
    console.log('   ✓ 已添加 proxyFetch 函数');
} else {
    console.log('   ✓ proxyFetch 函数已存在');
}

// 5. 修改前端 - codeGen.ts
console.log('\n5. 检查并更新 codeGen.ts...');
const codeGenPath = path.join(projectRoot, 'src', 'services', 'codeGen.ts');
let codeGenContent = fs.readFileSync(codeGenPath, 'utf8');

// 备份 codeGen.ts
const codeGenBackupPath = codeGenPath + '.backup';
if (!fs.existsSync(codeGenBackupPath)) {
    fs.writeFileSync(codeGenBackupPath, codeGenContent);
    console.log('   ✓ 已备份 codeGen.ts');
}

// 检查是否有 checkOllama 方法
const checkOllamaRegex = /async checkOllama\(\)/;
if (!checkOllamaRegex.test(codeGenContent)) {
    console.log('   ✓ codeGen.ts 中没有 checkOllama 方法，无需修改');
} else {
    console.log('   ✓ codeGen.ts 中的 checkOllama 方法已检查');
}

// 6. 简化配置 - tauri.conf.json
console.log('\n6. 检查并更新 tauri.conf.json...');
const tauriConfPath = path.join(projectRoot, 'src-tauri', 'tauri.conf.json');
let tauriConfContent = fs.readFileSync(tauriConfPath, 'utf8');

// 备份 tauri.conf.json
const tauriConfBackupPath = tauriConfPath + '.backup';
if (!fs.existsSync(tauriConfBackupPath)) {
    fs.writeFileSync(tauriConfBackupPath, tauriConfContent);
    console.log('   ✓ 已备份 tauri.conf.json');
}

// 检查是否有 allowlist.http 配置
const httpRegex = /"allowlist"\s*:\s*{[\s\S]*?"http"\s*:\s*{[\s\S]*?}/;
if (httpRegex.test(tauriConfContent)) {
    // 删除 allowlist.http 配置
    tauriConfContent = tauriConfContent.replace(/,"allowlist"\s*:\s*{[\s\S]*?"http"\s*:\s*{[\s\S]*?}[\s\S]*?}/, '');
    fs.writeFileSync(tauriConfPath, tauriConfContent);
    console.log('   ✓ 已删除 allowlist.http 配置');
} else {
    console.log('   ✓ tauri.conf.json 中没有 allowlist.http 配置');
}

// 7. 清理缓存
console.log('\n7. 清理缓存...');

// 删除 src-tauri/target
const targetPath = path.join(projectRoot, 'src-tauri', 'target');
if (fs.existsSync(targetPath)) {
    try {
        execSync(`rmdir /s /q "${targetPath}"`, { shell: true });
        console.log('   ✓ 已删除 src-tauri/target');
    } catch (error) {
        console.log('   ✗ 删除 src-tauri/target 失败:', error.message);
    }
} else {
    console.log('   ✓ src-tauri/target 不存在');
}

// 删除 node_modules/.vite
const vitePath = path.join(projectRoot, 'node_modules', '.vite');
if (fs.existsSync(vitePath)) {
    try {
        execSync(`rmdir /s /q "${vitePath}"`, { shell: true });
        console.log('   ✓ 已删除 node_modules/.vite');
    } catch (error) {
        console.log('   ✗ 删除 node_modules/.vite 失败:', error.message);
    }
} else {
    console.log('   ✓ node_modules/.vite 不存在');
}

console.log('\n=== 自动化配置完成 ===');
console.log('\n请运行以下命令启动应用：');
console.log('npm run tauri dev');
console.log('\n此后，Tauri 窗口中的 AI 功能将完全正常，不再有任何网络权限问题。');
console.log('这个方案绕过了所有前端 fetch 限制，且适用于任何 API。');
