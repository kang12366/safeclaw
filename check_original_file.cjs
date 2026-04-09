const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('=== 检查原始学生成绩表 ===\n');

// 定义沙箱目录
const sandboxDir = `${process.env.APPDATA}\\com.safeclaw.app\\temp`;
const excelFile = path.join(sandboxDir, '学生成绩表.xlsx');

console.log(`文件路径: ${excelFile}`);

if (!fs.existsSync(excelFile)) {
    console.log('❌ 文件不存在');
    process.exit(1);
}

console.log(`文件大小: ${fs.statSync(excelFile).size} 字节`);

// 读取Excel文件内容
try {
    const pythonCode = `
import pandas as pd

file_path = r'${excelFile.replace('\\', '\\\\')}'
excel_file = pd.ExcelFile(file_path)
sheet_names = excel_file.sheet_names

print('工作表列表:', sheet_names)

for sheet_name in sheet_names:
    df = pd.read_excel(file_path, sheet_name=sheet_name)
    print(f'\\n--- 工作表: {sheet_name} ---')
    print(f'数据形状: {df.shape}')
    print(f'列名: {list(df.columns)}')
    print('数据内容:')
    print(df.to_string(index=False))
`;
    
    const result = execSync(`python -c "${pythonCode}"`, { encoding: 'utf8' });
    console.log(result);
    
} catch (error) {
    console.error('读取Excel文件失败:', error.message);
    if (error.stdout) console.log('输出:', error.stdout.toString());
    if (error.stderr) console.log('错误:', error.stderr.toString());
}
