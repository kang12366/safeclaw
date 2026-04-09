const fs = require('fs');
const path = require('path');

console.log('=== SafeClaw 改进打开沙箱目录功能脚本 ===');
console.log('开始修改 sandbox.rs，添加 LAST_WORKING_DIR 功能...\n');

const projectRoot = __dirname;

// 1. 修改 sandbox.rs
console.log('1. 修改 sandbox.rs');
const sandboxPath = path.join(projectRoot, 'src-tauri', 'src', 'sandbox.rs');
const sandboxBackupPath = sandboxPath + '.backup';

let sandboxContent = fs.readFileSync(sandboxPath, 'utf8');

// 备份文件
if (!fs.existsSync(sandboxBackupPath)) {
    fs.writeFileSync(sandboxBackupPath, sandboxContent);
    console.log('   ✓ 已备份 sandbox.rs');
}

// 添加全局静态变量 LAST_WORKING_DIR
const globalVarPattern = /use std::process::\{Command, Stdio\};/;
const globalVarCode = `use std::process::{Command, Stdio};
use std::sync::Mutex;

// 全局静态变量，存储最近一次代码执行的工作目录
static LAST_WORKING_DIR: Mutex<Option<String>> = Mutex::new(None);`;

if (!sandboxContent.includes('LAST_WORKING_DIR')) {
    sandboxContent = sandboxContent.replace(globalVarPattern, globalVarCode);
    console.log('   ✓ 已添加 LAST_WORKING_DIR 全局变量');
} else {
    console.log('   ⚠️  LAST_WORKING_DIR 全局变量已存在，跳过');
}

// 修改 execute_python 函数，存储工作目录
const executePythonPattern = /\/\/ 创建临时目录[\s\S]*?let temp_dir = std::env::temp_dir\(\)\.join\("safeclaw"\);[\s\S]*?if let Err\(e\) = fs::create_dir_all\(&temp_dir\) {[\s\S]*?return Err\("创建临时目录失败"\.to_string\(\)\);[\s\S]*?}/;
const executePythonMatch = sandboxContent.match(executePythonPattern);

if (executePythonMatch) {
    const originalCode = executePythonMatch[0];
    const newCode = `// 创建临时目录
  let temp_dir = std::env::temp_dir().join("safeclaw");
  if let Err(e) = fs::create_dir_all(&temp_dir) {
    println!("创建临时目录失败: {}", e);
    return Err("创建临时目录失败".to_string());
  }
  
  // 存储工作目录到全局变量
  let dir_str = temp_dir.to_string_lossy().to_string();
  *LAST_WORKING_DIR.lock().unwrap() = Some(dir_str);
  println!("存储工作目录: {}", dir_str);`;
    
    sandboxContent = sandboxContent.replace(originalCode, newCode);
    console.log('   ✓ 已修改 execute_python 函数，添加工作目录存储');
} else {
    console.log('   ⚠️  未找到 execute_python 函数中的临时目录创建部分，跳过');
}

// 修改 open_temp_dir 函数，优先使用 LAST_WORKING_DIR
const openTempDirPattern = /#[command][\s\S]*?pub async fn open_temp_dir\(app_handle: tauri::AppHandle\) -> Result<String, String> {[\s\S]*?println\!("开始打开沙箱临时目录");[\s\S]*?}/s;
const openTempDirMatch = sandboxContent.match(openTempDirPattern);

if (openTempDirMatch) {
    const originalCode = openTempDirMatch[0];
    const newCode = `#[command]
pub async fn open_temp_dir(app_handle: tauri::AppHandle) -> Result<String, String> {
    println!("开始打开沙箱临时目录");
    
    // 优先使用最近一次代码执行的工作目录
    let target_dir = if let Some(dir_str) = LAST_WORKING_DIR.lock().unwrap().clone() {
        println!("使用最近一次工作目录: {}", dir_str);
        std::path::PathBuf::from(dir_str)
    } else {
        // 获取应用数据目录并创建临时目录
        let temp_dir = app_handle.path().app_data_dir()
            .map_err(|e| format!("获取应用数据目录失败: {}", e))?
            .join("temp");
        
        // 确保临时目录存在
        if let Err(e) = std::fs::create_dir_all(&temp_dir) {
            println!("创建临时目录失败: {}", e);
            return Err(format!("创建临时目录失败: {}", e));
        }
        
        println!("使用默认沙箱目录: {}", temp_dir.to_string_lossy());
        temp_dir
    };
    
    println!("打开目录: {}", target_dir.to_string_lossy());
    
    // 根据操作系统选择打开命令
    let result = if cfg!(target_os = "windows") {
        std::process::Command::new("explorer")
            .arg(target_dir.to_str().ok_or("路径转换失败")?)
            .spawn()
            .map_err(|e| format!("执行 explorer 失败: {}", e))
    } else if cfg!(target_os = "macos") {
        std::process::Command::new("open")
            .arg(target_dir.to_str().ok_or("路径转换失败")?)
            .spawn()
            .map_err(|e| format!("执行 open 失败: {}", e))
    } else {
        std::process::Command::new("xdg-open")
            .arg(target_dir.to_str().ok_or("路径转换失败")?)
            .spawn()
            .map_err(|e| format!("执行 xdg-open 失败: {}", e))
    };
    
    match result {
        Ok(_) => {
            println!("成功打开沙箱目录");
            Ok("成功打开沙箱目录".to_string())
        },
        Err(e) => {
            println!("打开沙箱目录失败: {}", e);
            Err(e)
        }
    }
}`;
    
    sandboxContent = sandboxContent.replace(originalCode, newCode);
    console.log('   ✓ 已修改 open_temp_dir 函数，优先使用 LAST_WORKING_DIR');
} else {
    console.log('   ⚠️  未找到 open_temp_dir 函数，跳过');
}

// 保存修改后的文件
fs.writeFileSync(sandboxPath, sandboxContent);

// 2. 修改 main.rs（如果需要添加 use 语句）
console.log('\n2. 修改 main.rs');
const mainPath = path.join(projectRoot, 'src-tauri', 'src', 'main.rs');
const mainBackupPath = mainPath + '.backup';

if (!fs.existsSync(mainBackupPath)) {
    fs.writeFileSync(mainBackupPath, fs.readFileSync(mainPath, 'utf8'));
    console.log('   ✓ 已备份 main.rs');
}

console.log('\n=== 改进打开沙箱目录功能完成 ===');
console.log('\n修改内容：');
console.log('1. 在 sandbox.rs 中添加了 LAST_WORKING_DIR 全局静态变量');
console.log('2. 在 execute_python 函数中添加了工作目录存储逻辑');
console.log('3. 修改了 open_temp_dir 函数，优先使用最近一次代码执行的工作目录');
console.log('\n使用说明：');
console.log('1. 执行 Python 代码（如创建文件）');
console.log('2. 点击"打开沙箱目录"按钮');
console.log('3. 将直接打开包含生成文件的目录');
console.log('\n请运行 `npm run tauri dev` 测试功能。');
