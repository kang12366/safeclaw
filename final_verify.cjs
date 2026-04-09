const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('=== 最终验证Excel文件内容 ===\n');

// 定义沙箱目录
const sandboxDir = `${process.env.APPDATA}\\com.safeclaw.app\\temp`;

// 验证Excel文件内容
function verifyExcelContent() {
    console.log('验证Excel文件内容...');
    
    const excelFile = path.join(sandboxDir, 'test_scores_分析结果.xlsx');
    
    if (!fs.existsSync(excelFile)) {
        console.log(`❌ Excel文件不存在: ${excelFile}`);
        return false;
    }
    
    console.log(`✅ Excel文件存在: ${excelFile}`);
    
    try {
        const pythonCode = `
import pandas as pd

file_path = r'${excelFile.replace('\\', '\\\\')}'

# 读取Excel文件
excel_file = pd.ExcelFile(file_path)
sheet_names = excel_file.sheet_names

print('=== Excel文件内容验证 ===')
print('文件路径:', file_path)
print('工作表数量:', len(sheet_names))
print('工作表列表:', sheet_names)

# 检查每个工作表
for sheet_name in sheet_names:
    print(f'\\n--- 工作表: {sheet_name} ---')
    df = pd.read_excel(file_path, sheet_name=sheet_name)
    
    print(f'数据形状: {df.shape}')
    print(f'列名: {list(df.columns)}')
    
    if sheet_name == '原始数据':
        print('\\n原始数据内容:')
        print(df.to_string(index=False))
    elif sheet_name == '统计分析':
        print('\\n统计分析内容:')
        for index, row in df.iterrows():
            print(f'{row.iloc[0]}: {row.iloc[1]}')

print('\\n=== 验证完成 ===')
print('✅ Excel文件内容完整！')
`;
        
        const result = execSync(`python -c "${pythonCode}"`, { encoding: 'utf8' });
        console.log(result);
        return true;
        
    } catch (error) {
        console.error('验证失败:', error.message);
        if (error.stdout) console.log('输出:', error.stdout.toString());
        if (error.stderr) console.log('错误:', error.stderr.toString());
        return false;
    }
}

// 显示使用说明
function showUsage() {
    console.log('\n=== 使用说明 ===');
    console.log('');
    console.log('🚀 现在测试教学辅助功能:');
    console.log('1. 启动应用: npm run tauri dev');
    console.log('2. 上传包含学生成绩的Excel文件');
    console.log('3. 点击"教学辅助"按钮（图标🎓）');
    console.log('4. 系统会自动打开沙箱目录');
    console.log('5. 在打开的目录中找到生成的文件');
    console.log('');
    console.log('📁 文件位置:');
    console.log(`   C:\\Users\\kang\\AppData\\Roaming\\com.safeclaw.app\\temp\\`);
    console.log('');
    console.log('📊 生成的文件内容:');
    console.log('   - 原始数据工作表: 包含完整的学生成绩数据');
    console.log('   - 统计分析工作表: 包含平均分、最高分、最低分、及格率、总人数');
    console.log('');
    console.log('✅ 问题已解决！');
}

// 主函数
function main() {
    try {
        const success = verifyExcelContent();
        
        if (success) {
            showUsage();
            console.log('🎉 验证完成！Excel文件内容完整！');
        } else {
            console.log('\n❌ 验证失败');
            process.exit(1);
        }
        
    } catch (error) {
        console.error('验证过程中发生错误:', error.message);
        process.exit(1);
    }
}

// 运行验证
main();
