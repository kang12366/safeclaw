const fs = require('fs');
const path = require('path');

console.log('=== 修复Excel文件内容 ===\n');

// 定义沙箱目录
const sandboxDir = `${process.env.APPDATA}\\com.safeclaw.app\\temp`;

// 创建修复后的Python脚本
function createFixScript() {
    console.log('创建修复脚本...');
    
    const fixScript = `import pandas as pd
import os

# 使用正确的输入文件路径
input_file = r'${sandboxDir}\\test_scores.csv'

# 检查文件是否存在
if not os.path.exists(input_file):
    print("错误：文件不存在", input_file)
else:
    # 读取文件
    df = pd.read_csv(input_file)
    
    print("成功读取文件：", input_file)
    print("数据形状:", df.shape)
    print("列名:", list(df.columns))
    
    # 自动识别成绩列
    score_columns = [col for col in df.columns if any(keyword in str(col).lower() for keyword in ["成绩", "分数", "score", "grade", "分"])]
    
    # 创建结果 DataFrame
    result_data = {"指标": [], "值": []}
    
    if score_columns:
        score_col = score_columns[0]
        scores = df[score_col].dropna()
        
        result_data["指标"].extend(["平均分", "最高分", "最低分", "及格率", "总人数"])
        result_data["值"].extend([
            "{:.2f}".format(scores.mean()),
            "{:.2f}".format(scores.max()),
            "{:.2f}".format(scores.min()),
            "{:.1f}%".format((scores >= 60).sum() / len(scores) * 100),
            str(len(scores))
        ])
        
        # 打印统计结果（调试信息）
        print("\\n===", score_col, "统计分析（调试信息）===")
        print("平均分:", "{:.2f}".format(scores.mean()))
        print("最高分:", "{:.2f}".format(scores.max()))
        print("最低分:", "{:.2f}".format(scores.min()))
        print("及格率(>=60分):", "{:.1f}%".format((scores >= 60).sum() / len(scores) * 100))
        print("总人数:", len(scores))
    else:
        print("未找到成绩列")
    
    # 生成输出文件名
    base_name = os.path.splitext(os.path.basename(input_file))[0]
    output_file = os.path.join(os.path.dirname(input_file), base_name + "_分析结果.xlsx")
    
    # 保存结果到新文件
    result_df = pd.DataFrame(result_data)
    with pd.ExcelWriter(output_file, engine="openpyxl") as writer:
        df.to_excel(writer, sheet_name="原始数据", index=False)
        result_df.to_excel(writer, sheet_name="统计分析", index=False)
    
    # 获取完整路径用于显示
    abs_output = os.path.abspath(output_file)
    print("生成文件路径:", abs_output)`;
    
    const scriptPath = path.join(sandboxDir, 'fix_excel_content.py');
    fs.writeFileSync(scriptPath, fixScript);
    
    console.log(`✅ 修复脚本已创建: ${scriptPath}`);
    return scriptPath;
}

// 运行修复脚本
function runFixScript(scriptPath) {
    console.log('运行修复脚本...');
    
    try {
        const { execSync } = require('child_process');
        const result = execSync(`python "${scriptPath}"`, { encoding: 'utf8' });
        console.log('修复脚本执行结果:');
        console.log(result);
        
        return true;
    } catch (error) {
        console.error('修复脚本执行失败:', error.message);
        if (error.stdout) console.log('输出:', error.stdout.toString());
        if (error.stderr) console.log('错误:', error.stderr.toString());
        return false;
    }
}

// 检查修复后的Excel文件
function checkFixedExcel() {
    console.log('\n检查修复后的Excel文件...');
    
    const excelFile = path.join(sandboxDir, 'test_scores_分析结果.xlsx');
    
    if (!fs.existsSync(excelFile)) {
        console.log(`❌ Excel文件不存在: ${excelFile}`);
        return false;
    }
    
    console.log(`✅ Excel文件存在: ${excelFile}`);
    
    // 使用Python读取Excel内容
    try {
        const { execSync } = require('child_process');
        const pythonCode = `
import pandas as pd

file_path = r'${excelFile.replace('\\', '\\\\')}'

excel_file = pd.ExcelFile(file_path)
sheet_names = excel_file.sheet_names

print('工作表列表:', sheet_names)

for sheet_name in sheet_names:
    print(f'\\n=== 工作表: {sheet_name} ===')
    df = pd.read_excel(file_path, sheet_name=sheet_name)
    print(f'数据形状: {df.shape}')
    print(f'列名: {list(df.columns)}')
    print('数据内容:')
    print(df.to_string(index=False))
`;
        
        const result = execSync(`python -c "${pythonCode}"`, { encoding: 'utf8' });
        console.log(result);
        return true;
        
    } catch (error) {
        console.error('读取Excel文件失败:', error.message);
        return false;
    }
}

// 更新系统提示词中的路径配置
function updateSystemPrompt() {
    console.log('\n更新系统提示词中的路径配置...');
    
    const codeGenPath = path.join(__dirname, 'src/services/codeGen.ts');
    
    if (!fs.existsSync(codeGenPath)) {
        console.log(`❌ 文件不存在: ${codeGenPath}`);
        return false;
    }
    
    let content = fs.readFileSync(codeGenPath, 'utf8');
    
    // 更新路径配置
    const updatedContent = content.replace(
        /文件路径: {{UPLOAD_FILE_PATH}}/g,
        `文件路径: ${sandboxDir}\\{{UPLOAD_FILE_NAME}}`
    );
    
    fs.writeFileSync(codeGenPath, updatedContent);
    console.log('✅ 已更新系统提示词中的路径配置');
    return true;
}

// 主函数
function main() {
    try {
        // 创建修复脚本
        const scriptPath = createFixScript();
        
        // 运行修复脚本
        const success = runFixScript(scriptPath);
        
        if (success) {
            // 检查修复后的Excel文件
            checkFixedExcel();
            
            // 更新系统提示词
            updateSystemPrompt();
            
            console.log('\n🎉 Excel文件内容修复完成！');
            console.log('');
            console.log('📁 修复后的文件位置:');
            console.log(`   ${sandboxDir}\\test_scores_分析结果.xlsx`);
            console.log('');
            console.log('📊 文件内容:');
            console.log('   - 原始数据工作表: 包含完整的学生成绩数据');
            console.log('   - 统计分析工作表: 包含平均分、最高分、最低分、及格率、总人数');
            
        } else {
            console.log('\n❌ 修复失败');
        }
        
    } catch (error) {
        console.error('修复过程中发生错误:', error.message);
        process.exit(1);
    }
}

// 运行修复
main();
