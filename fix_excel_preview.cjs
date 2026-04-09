const fs = require('fs');
const path = require('path');

const sandboxPath = path.join(__dirname, 'src-tauri', 'src', 'sandbox.rs');
const backupPath = sandboxPath + '.backup2';

if (fs.existsSync(sandboxPath)) {
  fs.copyFileSync(sandboxPath, backupPath);
  console.log('已备份文件：' + backupPath);
}

let content = fs.readFileSync(sandboxPath, 'utf8');

const oldPreview = `#[command]
pub async fn preview_excel(file_path: String, max_rows: u32) -> Result<String, String> {
    println!("开始预览 Excel 文件：{}", file_path);
    
    if !std::path::Path::new(&file_path).exists() {
        println!("文件不存在：{}", file_path);
        return Err("文件不存在".to_string());
    }
    
    // 使用 Python 读取 Excel 文件的完整数据
    let python_code = "import pandas as pd\\nimport json\\n\\ntry:\\n    # 读取 Excel 文件\\n    df = pd.read_excel(r'"
        .to_string()
        + &file_path.replace('\\\\', "\\\\\\\\")
        + "', nrows="
        + &max_rows.to_string()
        + ")\\n    \\n    # 获取数据大小信息
    info = f\\\"File: {df.shape[0]} rows × {df.shape[1]} columns\\\\n\\\"\\n    info += f\\\"Columns: {', '.join(df.columns.tolist())}\\\\n\\\\n\\\"\\n    \\n    # 将数据转换为 JSON 格式（支持完整数据传输）\\n    data_json = df.to_json(orient='records', force_ascii=False)\\n    \\n    # 输出信息和数据\\n    print(info + data_json)\\nexcept Exception as e:\\n    print(f\\\"读取 Excel 文件失败：{str(e)}\\\")";
    
    
    let output = Command::new("python")
        .arg("-c")
        .arg(&python_code)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .output();
    
    match output {
        Ok(output) => {
            let stdout = String::from_utf8_lossy(&output.stdout).to_string();
            let stderr = String::from_utf8_lossy(&output.stderr).to_string();
            
            println!("Python stdout: {}", stdout);
            if !stderr.is_empty() {
                println!("Python stderr: {}", stderr);
            }
            
            if output.status.success() {
                Ok(stdout)
            } else {
                Err(format!("Python 执行失败：{}\\n{}", stderr, stdout))
            }
        }
        Err(e) => {
            println!("启动 Python 失败：{}", e);
            Err(format!("启动 Python 解释器失败：{}", e))
        }
    }
}`;

const newPreview = `#[command]
pub async fn preview_excel(file_path: String, max_rows: u32) -> Result<String, String> {
    println!("开始预览 Excel 文件：{}", file_path);
    
    if !std::path::Path::new(&file_path).exists() {
        println!("文件不存在：{}", file_path);
        return Err("文件不存在".to_string());
    }
    
    // 使用 Python 读取 Excel 文件的前几行，输出格式化的表格
    let python_code = "import pandas as pd\\nimport sys\\n\\ntry:\\n    # 读取 Excel 文件\\n    df = pd.read_excel(r'"
        .to_string()
        + &file_path.replace('\\\\', "\\\\\\\\")
        + "', nrows="
        + &max_rows.to_string()
        + ")\\n    \\n    # 获取数据大小信息\\n    info = f\\\"文件信息：{df.shape[0]} 行 × {df.shape[1]} 列\\\\n\\\\n\\\"\\n    info += f\\\"列名：{', '.join(df.columns.tolist())}\\\\n\\\\n\\\"\\n    \\n    # 将数据转换为格式化的表格文本\\n    table_str = df.to_string(index=False, na_rep='NaN', max_colwidth=50)\\n    \\n    # 输出信息\\n    print(info + table_str)\\nexcept Exception as e:\\n    print(f\\\"读取 Excel 文件失败：{str(e)}\\\", file=sys.stderr)\\n    sys.exit(1)";
    
    
    let output = Command::new("python")
        .arg("-c")
        .arg(&python_code)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .output();
    
    match output {
        Ok(output) => {
            let stdout = String::from_utf8_lossy(&output.stdout).to_string();
            let stderr = String::from_utf8_lossy(&output.stderr).to_string();
            
            println!("Python stdout: {}", stdout);
            if !stderr.is_empty() {
                println!("Python stderr: {}", stderr);
            }
            
            if output.status.success() {
                Ok(stdout)
            } else {
                Err(format!("Python 执行失败：{}\\n{}", stderr, stdout))
            }
        }
        Err(e) => {
            println!("启动 Python 失败：{}", e);
            Err(format!("启动 Python 解释器失败：{}", e))
        }
    }
}`;

if (content.includes(oldPreview)) {
  content = content.replace(oldPreview, newPreview);
  fs.writeFileSync(sandboxPath, content, 'utf8');
  console.log('✅ 已修复 preview_excel 函数：使用格式化表格输出，避免 JSON 乱码');
} else {
  console.log('❌ 未找到需要修改的代码');
}

console.log('修复完成！');
