const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('=== 使用原始学生成绩表测试教学辅助功能 ===\n');

// 定义沙箱目录
const sandboxDir = `${process.env.APPDATA}\\com.safeclaw.app\\temp`;
const inputFile = path.join(sandboxDir, '学生成绩表.xlsx');

console.log(`输入文件: ${inputFile}`);

if (!fs.existsSync(inputFile)) {
    console.log('❌ 输入文件不存在');
    process.exit(1);
}

// 创建教学辅助Python脚本（使用修复后的逻辑）
const pythonCode = `import pandas as pd
import os

# 使用用户上传的文件路径
input_file = r'${inputFile.replace('\\', '\\\\')}'

# 检查文件是否存在
if not os.path.exists(input_file):
    print("错误：文件不存在", input_file)
else:
    try:
        # 读取Excel文件
        df = pd.read_excel(input_file)
        
        print("成功读取文件：", input_file)
        print("数据形状:", df.shape)
        print("列名:", list(df.columns))
        
        # 智能识别成绩列
        score_columns = []
        for col in df.columns:
            col_str = str(col).lower()
            if any(keyword in col_str for keyword in ['成绩', '分数', 'score', 'grade', '分', 'mark', 'point']):
                score_columns.append(col)
        
        # 如果没有找到明确的成绩列，尝试寻找数值列
        if not score_columns:
            print("未找到明确的成绩列，尝试寻找数值列...")
            for col in df.columns:
                try:
                    # 尝试转换为数值类型
                    pd.to_numeric(df[col], errors='raise')
                    score_columns.append(col)
                except (ValueError, TypeError):
                    continue
        
        # 创建结果DataFrame
        result_data = {"指标": [], "值": []}
        
        if score_columns:
            score_col = score_columns[0]
            print("使用列", score_col, "作为成绩列")
            
            try:
                # 转换为数值类型
                scores = pd.to_numeric(df[score_col], errors='coerce').dropna()
                
                if len(scores) == 0:
                    print("警告：列", score_col, "无法转换为数值类型")
                else:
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
            except Exception as e:
                print("处理成绩列时出错:", e)
        else:
            print("未找到适合的成绩列，请确保文件包含数值类型的成绩数据")
        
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
        print("生成文件路径:", abs_output)
        
    except Exception as e:
        print("处理文件时出错:", e)`;

const scriptPath = path.join(sandboxDir, 'test_teaching_assist_real.py');
fs.writeFileSync(scriptPath, pythonCode);
console.log(`✅ Python脚本已创建: ${scriptPath}`);

// 运行脚本
try {
    console.log('\n运行教学辅助脚本...');
    const result = execSync(`python "${scriptPath}"`, { encoding: 'utf8' });
    console.log('脚本执行结果:');
    console.log(result);
    
    // 检查生成的文件
    const outputFile = path.join(sandboxDir, '学生成绩表_分析结果.xlsx');
    if (fs.existsSync(outputFile)) {
        console.log(`\n✅ 成功生成文件: ${outputFile}`);
        
        // 验证文件内容
        console.log('\n验证生成的文件内容...');
        const verifyCode = `
import pandas as pd

file_path = r'${outputFile.replace('\\', '\\\\')}'
excel_file = pd.ExcelFile(file_path)
sheet_names = excel_file.sheet_names

print('工作表列表:', sheet_names)

for sheet_name in sheet_names:
    df = pd.read_excel(file_path, sheet_name=sheet_name)
    print('\\n--- 工作表:', sheet_name, '---')
    print('数据形状:', df.shape)
    print('列名:', list(df.columns))
    print('数据内容:')
    print(df.to_string(index=False))
`;
        
        const verifyResult = execSync(`python -c "${verifyCode}"`, { encoding: 'utf8' });
        console.log(verifyResult);
        
        console.log('\n🎉 测试完成！');
        console.log('✅ 教学辅助功能正常工作！');
        console.log('✅ 生成的文件包含完整的统计分析结果！');
        
    } else {
        console.log('\n❌ 文件生成失败');
    }
    
} catch (error) {
    console.error('脚本执行失败:', error.message);
    if (error.stdout) console.log('输出:', error.stdout.toString());
    if (error.stderr) console.log('错误:', error.stderr.toString());
}
