const fs = require('fs');
const path = require('path');

const sandboxPath = path.join(__dirname, 'src-tauri', 'src', 'sandbox.rs');
const backupPath = sandboxPath + '.backup3';

if (fs.existsSync(sandboxPath)) {
  fs.copyFileSync(sandboxPath, backupPath);
  console.log('已备份文件：' + backupPath);
}

let content = fs.readFileSync(sandboxPath, 'utf8');

// 在 execute_python 函数中添加文件复制逻辑
const oldExecute = `pub async fn execute_python(code: String, app_handle: tauri::AppHandle) -> Result<String, String> {
    println!("执行 Python 代码，长度：{} 字符", code.len());

    let temp_dir = app_handle.path().app_data_dir()
        .map_err(|e| format!("获取应用数据目录失败：{}", e))?
        .join("temp");

    if let Err(e) = std::fs::create_dir_all(&temp_dir) {
        println!("创建临时目录失败：{}", e);
        return Err(format!("创建临时目录失败：{}", e));
    }

    println!("使用沙箱目录：{}", temp_dir.to_string_lossy());

    let script_path = temp_dir.join(format!("safeclaw_script_{}.py", std::process::id()));`;

const newExecute = `pub async fn execute_python(code: String, app_handle: tauri::AppHandle) -> Result<String, String> {
    println!("执行 Python 代码，长度：{} 字符", code.len());

    let temp_dir = app_handle.path().app_data_dir()
        .map_err(|e| format!("获取应用数据目录失败：{}", e))?
        .join("temp");

    if let Err(e) = std::fs::create_dir_all(&temp_dir) {
        println!("创建临时目录失败：{}", e);
        return Err(format!("创建临时目录失败：{}", e));
    }

    println!("使用沙箱目录：{}", temp_dir.to_string_lossy());

    // 从代码中提取文件名并复制文件到沙箱目录
    if let Some(file_name) = extract_file_name_from_code(&code) {
        if let Some(source_path) = find_uploaded_file(&file_name) {
            let dest_path = temp_dir.join(&file_name);
            if let Err(e) = std::fs::copy(&source_path, &dest_path) {
                println!("复制文件到沙箱目录失败：{}", e);
            } else {
                println!("已复制文件到沙箱目录：{} -> {}", source_path.display(), dest_path.display());
            }
        } else {
            println!("未找到上传的文件：{}", file_name);
        }
    }

    let script_path = temp_dir.join(format!("safeclaw_script_{}.py", std::process::id()));`;

content = content.replace(oldExecute, newExecute);

// 添加辅助函数
const helper_functions = `
fn extract_file_name_from_code(code: &str) -> Option<String> {
    // 从代码中提取文件名，例如：pd.read_excel('文件名.xlsx')
    if let Some(start) = code.find("pd.read_excel('") {
        let start = start + 15;
        if let Some(end) = code[start..].find('\'') {
            return Some(code[start..start + end].to_string());
        }
    }
    if let Some(start) = code.find("pd.read_excel(\"") {
        let start = start + 15;
        if let Some(end) = code[start..].find('\"') {
            return Some(code[start..start + end].to_string());
        }
    }
    None
}

fn find_uploaded_file(file_name: &str) -> Option<std::path::PathBuf> {
    // 在常见的上传目录中查找文件
    let search_dirs = [
        std::env::temp_dir(),
        std::env::current_dir().ok()?,
    ];
    
    for dir in &search_dirs {
        let file_path = dir.join(file_name);
        if file_path.exists() {
            return Some(file_path);
        }
    }
    
    None
}

`;

// 在文件末尾添加辅助函数
if (!content.includes("fn extract_file_name_from_code")) {
    content = content + helper_functions;
}

fs.writeFileSync(sandboxPath, content, 'utf8');
console.log('✅ 已修改 execute_python 函数：自动复制上传文件到沙箱目录');
console.log('修复完成！');
