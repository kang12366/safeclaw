const fs = require('fs');
const path = require('path');

const sandboxPath = path.join(__dirname, 'src-tauri', 'src', 'sandbox.rs');

let content = fs.readFileSync(sandboxPath, 'utf8');

// 替换 Python 代码部分
const oldPython = `    let python_code = "import pandas as pd\\nimport json\\n\\ntry:\\n    # 读取 Excel 文件\\n    df = pd.read_excel(r'";`;
const newPython = `    let python_code = "import pandas as pd\\nimport sys\\n\\ntry:\\n    # 读取 Excel 文件\\n    df = pd.read_excel(r'";`;

content = content.replace(oldPython, newPython);

const oldInfo = `info = f\\"File: {df.shape[0]} rows × {df.shape[1]} columns\\\\n\\"\\n    info += f\\"Columns: {', '.join(df.columns.tolist())}\\\\n\\\\n\\"\\n    \\n    # 将数据转换为 JSON 格式（支持完整数据传输）\\n    data_json = df.to_json(orient='records', force_ascii=False)\\n    \\n    # 输出信息和数据\\n    print(info + data_json)\\nexcept Exception as e:\\n    print(f\\"读取 Excel 文件失败：{str(e)}\\")";`;
const newInfo = `info = f\\"文件信息：{df.shape[0]} 行 × {df.shape[1]} 列\\\\n\\"\\n    info += f\\"列名：{', '.join(df.columns.tolist())}\\\\n\\\\n\\"\\n    \\n    # 将数据转换为格式化的表格文本\\n    table_str = df.to_string(index=False, na_rep='NaN', max_colwidth=50)\\n    \\n    # 输出信息\\n    print(info + table_str)\\nexcept Exception as e:\\n    print(f\\"读取 Excel 文件失败：{str(e)}\\", file=sys.stderr)\\n    sys.exit(1)";`;

content = content.replace(oldInfo, newInfo);

fs.writeFileSync(sandboxPath, content, 'utf8');
console.log('✅ 已修复 preview_excel 函数：使用格式化表格输出，避免 JSON 乱码');
