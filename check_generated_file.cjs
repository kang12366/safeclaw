const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('=== 检查生成的Excel文件内容 ===\n');

// 定义沙箱目录
const sandboxDir = `${process.env.APPDATA}\\com.safeclaw.app\\temp`;

// 查找最新生成的Excel文件
function findLatestExcel() {
    console.log('查找最新生成的Excel文件...');
    
    const files = fs.readdirSync(sandboxDir);
    const excelFiles = files.filter(file => file.endsWith('.xlsx'));
    
    if (excelFiles.length === 0) {
        console.log('❌ 未找到Excel文件');
        return null;
    }
    
    console.log(`找到 ${excelFiles.length} 个Excel文件:`);
    excelFiles.forEach(file => {
        const filePath = path.join(sandboxDir, file);
        const stats = fs.statSync(filePath);
        console.log(`- ${file} (${stats.size} 字节, 修改时间: ${stats.mtime})`);
    });
    
    // 返回最新的文件
    const latestFile = excelFiles.reduce((latest, current) => {
        const latestPath = path.join(sandboxDir, latest);
        const currentPath = path.join(sandboxDir, current);
        return fs.statSync(latestPath).mtime > fs.statSync(currentPath).mtime ? latest : current;
    });
    
    return path.join(sandboxDir, latestFile);
}

// 读取Excel文件内容
function readExcelContent(filePath) {
    console.log(`\n读取文件内容: ${path.basename(filePath)}`);
    
    try {
        const pythonCode = `
import pandas as pd

file_path = r'${filePath.replace('\\', '\\\\')}'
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
}

// 检查系统提示词
function checkSystemPrompt() {
    console.log('\n=== 检查系统提示词 ===');
    
    const codeGenPath = path.join(__dirname, 'src/services/codeGen.ts');
    
    if (!fs.existsSync(codeGenPath)) {
        console.log('❌ codeGen.ts 文件不存在');
        return;
    }
    
    const content = fs.readFileSync(codeGenPath, 'utf8');
    
    // 查找教学辅助相关的系统提示词
    const teachingAssistMatch = content.match(/teaching_assist.*?systemPrompt.*?`([\s\S]*?)`/s);
    
    if (teachingAssistMatch) {
        const systemPrompt = teachingAssistMatch[1];
        console.log('找到教学辅助系统提示词');
        
        // 检查关键功能
        const hasDataConversion = systemPrompt.includes('pd.to_numeric');
        const hasSmartDetection = systemPrompt.includes('寻找数值列');
        const hasTwoSheets = systemPrompt.includes('原始数据') && systemPrompt.includes('统计分析');
        const hasFileOutput = systemPrompt.includes('生成文件路径');
        
        console.log(`- 数据类型转换: ${hasDataConversion ? '✅' : '❌'}`);
        console.log(`- 智能列检测: ${hasSmartDetection ? '✅' : '❌'}`);
        console.log(`- 双工作表输出: ${hasTwoSheets ? '✅' : '❌'}`);
        console.log(`- 文件路径输出: ${hasFileOutput ? '✅' : '❌'}`);
        
    } else {
        console.log('❌ 未找到教学辅助系统提示词');
    }
}

// 主函数
function main() {
    try {
        const excelPath = findLatestExcel();
        
        if (excelPath) {
            readExcelContent(excelPath);
        }
        
        checkSystemPrompt();
        
    } catch (error) {
        console.error('检查过程中发生错误:', error.message);
        process.exit(1);
    }
}

// 运行检查
main();
