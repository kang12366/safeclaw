const fs = require('fs');
const path = require('path');

console.log('=== 读取Excel文件内容 ===\n');

// 定义沙箱目录
const sandboxDir = `${process.env.APPDATA}\\com.safeclaw.app\\temp`;

// 创建一个简单的Python脚本读取Excel
const excelFile = path.join(sandboxDir, 'test_scores_分析结果.xlsx');

// 创建Python脚本
const pythonScript = `
import pandas as pd

# 读取Excel文件
try:
    # 获取所有工作表名称
    excel_file = pd.ExcelFile(r'${excelFile.replace('\\', '\\\\')}')
    sheet_names = excel_file.sheet_names
    
    print('工作表:', sheet_names)
    
    # 读取每个工作表
    for sheet_name in sheet_names:
        df = pd.read_excel(excel_file, sheet_name=sheet_name)
        print(f'\\n{sheet_name}:')
        print(df.to_csv(sep='\\t', index=False))
        
except Exception as e:
    print(f'错误: {e}')
    import traceback
    traceback.print_exc()
`;

// 写入临时Python文件
const tempScript = path.join(sandboxDir, 'read_excel_temp.py');
fs.writeFileSync(tempScript, pythonScript);

// 运行Python脚本
try {
    const { execSync } = require('child_process');
    const result = execSync(`python "${tempScript}"`, { encoding: 'utf8' });
    console.log('Excel文件内容:');
    console.log(result);
    
    // 删除临时文件
    fs.unlinkSync(tempScript);
    
} catch (error) {
    console.error('读取Excel文件失败:', error.message);
    if (error.stdout) console.log('输出:', error.stdout.toString());
    if (error.stderr) console.log('错误:', error.stderr.toString());
}
