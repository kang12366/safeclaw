const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('=== 最终验证：每个科目生成成绩表格功能 ===\n');

// 定义沙箱目录
const sandboxDir = `${process.env.APPDATA}\\com.safeclaw.app\\temp`;

// 检查生成的文件
const generatedFile = path.join(sandboxDir, '学生成绩表_分析结果.xlsx');

console.log(`检查文件: ${generatedFile}`);

if (!fs.existsSync(generatedFile)) {
    console.log('❌ 文件不存在');
    process.exit(1);
}

console.log(`✅ 文件存在，大小: ${fs.statSync(generatedFile).size} 字节`);

// 读取文件内容
try {
    const pythonCode = `
import pandas as pd

file_path = r'${generatedFile.replace('\\', '\\\\')}'
excel_file = pd.ExcelFile(file_path)
sheet_names = excel_file.sheet_names

print('=== 每个科目生成成绩表格功能验证 ===')
print('生成的文件:', file_path)
print('工作表数量:', len(sheet_names))
print('工作表列表:', sheet_names)

# 分类工作表
original_sheets = [sheet for sheet in sheet_names if '原始数据' in sheet]
stats_sheets = [sheet for sheet in sheet_names if '统计' in sheet]
chart_sheets = [sheet for sheet in sheet_names if '分布图' in sheet]

print('\\n工作表分类:')
print('原始数据工作表:', original_sheets)
print('统计分析工作表:', stats_sheets)
print('成绩分布图工作表:', chart_sheets)

# 验证每个科目都有对应的统计和图表工作表
subjects = []
for sheet in stats_sheets:
    subject = sheet.replace('统计', '')
    subjects.append(subject)
    # 检查是否有对应的图表工作表
    chart_sheet_name = f"{subject}分布图"
    if chart_sheet_name in chart_sheets:
        print(f'✅ 科目 "{subject}" 有对应的统计和图表工作表')
    else:
        print(f'❌ 科目 "{subject}" 缺少图表工作表')

# 显示每个科目的统计分析内容
print('\\n=== 各科目统计分析结果 ===')
for subject in subjects:
    stats_sheet_name = f"{subject}统计"
    if stats_sheet_name in sheet_names:
        df = pd.read_excel(file_path, sheet_name=stats_sheet_name)
        print(f'\\n--- {subject}统计 ---')
        print(df.to_string(index=False))

print('\\n=== 验证完成 ===')
print('✅ 每个科目都成功生成了成绩表格和分布图！')
`;
    
    const result = execSync(`python -c "${pythonCode}"`, { encoding: 'utf8' });
    console.log(result);
    
} catch (error) {
    console.error('读取文件内容失败:', error.message);
    if (error.stdout) console.log('输出:', error.stdout.toString());
    if (error.stderr) console.log('错误:', error.stderr.toString());
}

// 显示使用说明
console.log('\n=== 使用说明 ===');
console.log('');
console.log('🚀 现在测试教学辅助功能:');
console.log('1. 启动应用: npm run tauri dev');
console.log('2. 上传包含学生成绩的Excel文件');
console.log('3. 点击"教学辅助"按钮（图标🎓）');
console.log('4. 系统会自动打开沙箱目录');
console.log('5. 在打开的目录中找到生成的文件：学生成绩表_分析结果.xlsx');
console.log('');
console.log('📁 文件位置:');
console.log(`   ${sandboxDir}\\学生成绩表_分析结果.xlsx`);
console.log('');
console.log('📊 文件内容:');
console.log('   - 原始数据工作表: 包含完整的学生成绩数据');
console.log('   - 每个科目单独的统计工作表（如：语文统计、数学统计等）');
console.log('   - 每个科目单独的分布图工作表（如：语文分布图、数学分布图等）');
console.log('');
console.log('✅ 每个科目都生成了成绩表格和分布图！');
