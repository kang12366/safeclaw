const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('=== 检查Excel文件内容 ===\n');

// 定义沙箱目录
const sandboxDir = `${process.env.APPDATA}\\com.safeclaw.app\\temp`;

// 查找Excel文件
function findExcelFiles() {
    console.log('查找Excel文件...');
    
    if (!fs.existsSync(sandboxDir)) {
        console.log(`❌ 沙箱目录不存在: ${sandboxDir}`);
        return [];
    }
    
    const files = fs.readdirSync(sandboxDir);
    const excelFiles = files.filter(file => file.endsWith('.xlsx'));
    
    console.log(`找到 ${excelFiles.length} 个Excel文件:`);
    excelFiles.forEach(file => {
        const filePath = path.join(sandboxDir, file);
        const stats = fs.statSync(filePath);
        console.log(`- ${file} (${stats.size} 字节)`);
    });
    
    return excelFiles;
}

// 检查Excel文件内容
function checkExcelContent(fileName) {
    const filePath = path.join(sandboxDir, fileName);
    
    if (!fs.existsSync(filePath)) {
        console.log(`❌ 文件不存在: ${filePath}`);
        return;
    }
    
    console.log(`\n检查文件: ${fileName}`);
    
    // 使用Python脚本读取Excel文件内容
    const pythonCode = `
import pandas as pd
import os

file_path = r'${filePath.replace('\\', '\\\\')}'

try:
    # 获取Excel文件的所有工作表名称
    excel_file = pd.ExcelFile(file_path)
    sheet_names = excel_file.sheet_names
    
    print('工作表列表:', sheet_names)
    
    # 读取每个工作表的数据
    for sheet_name in sheet_names:
        print(f'\\n=== 工作表: {sheet_name} ===')
        df = pd.read_excel(file_path, sheet_name=sheet_name)
        print(f'数据形状: {df.shape}')
        print(f'列名: {list(df.columns)}')
        print('前5行数据:')
        print(df.head())
        
        if '统计分析' in sheet_name:
            print('\\n统计分析内容:')
            for index, row in df.iterrows():
                print(f'{row.iloc[0]}: {row.iloc[1]}')
                
except Exception as e:
    print(f'读取Excel文件失败: {str(e)}')
    import traceback
    traceback.print_exc()
`;
    
    try {
        const result = execSync(`python -c "${pythonCode}"`, { encoding: 'utf8' });
        console.log(result);
    } catch (error) {
        console.error('Python脚本执行失败:', error.message);
        if (error.stdout) console.log('输出:', error.stdout.toString());
        if (error.stderr) console.log('错误:', error.stderr.toString());
    }
}

// 检查生成Excel文件的Python代码
function checkPythonCode() {
    console.log('\n检查生成Excel文件的Python代码...');
    
    const pythonFiles = [];
    const files = fs.readdirSync(sandboxDir);
    
    files.forEach(file => {
        if (file.endsWith('.py')) {
            pythonFiles.push(file);
        }
    });
    
    if (pythonFiles.length > 0) {
        console.log('找到Python脚本文件:');
        pythonFiles.forEach(file => {
            console.log(`- ${file}`);
        });
        
        // 检查第一个Python文件
        const firstPythonFile = pythonFiles[0];
        const pythonFilePath = path.join(sandboxDir, firstPythonFile);
        
        console.log(`\n查看 ${firstPythonFile} 内容:`);
        const pythonContent = fs.readFileSync(pythonFilePath, 'utf8');
        console.log(pythonContent);
        
    } else {
        console.log('未找到Python脚本文件');
    }
}

// 主函数
function main() {
    try {
        const excelFiles = findExcelFiles();
        
        if (excelFiles.length > 0) {
            // 检查第一个Excel文件
            const firstExcelFile = excelFiles[0];
            checkExcelContent(firstExcelFile);
            
            // 如果有多个Excel文件，检查第二个（可能是分析结果）
            if (excelFiles.length > 1) {
                const secondExcelFile = excelFiles.find(f => f.includes('分析结果')) || excelFiles[1];
                if (secondExcelFile !== firstExcelFile) {
                    checkExcelContent(secondExcelFile);
                }
            }
        }
        
        // 检查Python代码
        checkPythonCode();
        
        console.log('\n=== 检查完成 ===');
        
    } catch (error) {
        console.error('检查过程中发生错误:', error.message);
        process.exit(1);
    }
}

// 运行检查
main();
