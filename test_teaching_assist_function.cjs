const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// 创建测试Excel文件
function createTestExcel() {
    console.log('创建测试Excel文件...');
    
    const excelContent = `姓名,成绩,班级
张三,85,一班
李四,92,二班
王五,78,一班
赵六,95,二班
钱七,88,一班`;
    
    const testDir = path.join(__dirname, 'test_data');
    if (!fs.existsSync(testDir)) {
        fs.mkdirSync(testDir);
    }
    
    const csvPath = path.join(testDir, 'test_scores.csv');
    fs.writeFileSync(csvPath, excelContent);
    
    console.log(`测试文件已创建: ${csvPath}`);
    return csvPath;
}

// 测试Python代码生成
function testPythonCodeGeneration() {
    console.log('\n测试Python代码生成...');
    
    const testFilePath = 'test_scores.csv';
    
    // 模拟教学辅助模板生成的Python代码
    const pythonCode = [
        'import pandas as pd',
        'import os',
        'from datetime import datetime',
        '',
        '# 使用用户上传的文件路径',
        'input_file = "' + testFilePath + '"',
        '',
        '# 检查文件是否存在',
        'if not os.path.exists(input_file):',
        '    print("错误：文件不存在", input_file)',
        'else:',
        '    # 读取文件',
        '    df = pd.read_csv(input_file)',
        '    ',
        '    print("成功读取文件：", input_file)',
        '    print("数据形状:", df.shape)',
        '    print("列名:", list(df.columns))',
        '    ',
        '    # 自动识别成绩列',
        '    score_columns = [col for col in df.columns if any(keyword in str(col).lower() for keyword in ["成绩", "分数", "score", "grade", "分"])]',
        '    ',
        '    # 创建结果 DataFrame',
        '    result_data = {"指标": [], "值": []}',
        '    ',
        '    if score_columns:',
        '        score_col = score_columns[0]',
        '        scores = df[score_col].dropna()',
        '        ',
        '        result_data["指标"].extend(["平均分", "最高分", "最低分", "及格率", "总人数"])',
        '        result_data["值"].extend([',
        '            "{:.2f}".format(scores.mean()),',
        '            "{:.2f}".format(scores.max()),',
        '            "{:.2f}".format(scores.min()),',
        '            "{:.1f}%".format((scores >= 60).sum() / len(scores) * 100),',
        '            str(len(scores))',
        '        ])',
        '        ',
        '        # 【重要】不输出纯文本统计结果到控制台，仅用于调试',
        '        print("\\n===", score_col, "统计分析（调试信息）===")',
        '        print("平均分:", "{:.2f}".format(scores.mean()))',
        '        print("最高分:", "{:.2f}".format(scores.max()))',
        '        print("最低分:", "{:.2f}".format(scores.min()))',
        '        print("及格率(>=60分):", "{:.1f}%".format((scores >= 60).sum() / len(scores) * 100))',
        '        print("总人数:", len(scores))',
        '    ',
        '    # 生成输出文件名',
        '    base_name = os.path.splitext(os.path.basename(input_file))[0]',
        '    output_file = os.path.join(".", base_name + "_分析结果.xlsx")',
        '    ',
        '    # 保存结果到新文件',
        '    result_df = pd.DataFrame(result_data)',
        '    with pd.ExcelWriter(output_file, engine="openpyxl") as writer:',
        '        df.to_excel(writer, sheet_name="原始数据", index=False)',
        '        result_df.to_excel(writer, sheet_name="统计分析", index=False)',
        '    ',
        '    # 获取完整路径用于显示',
        '    abs_output = os.path.abspath(output_file)',
        '    # 【重要】按照固定格式打印生成的文件路径，供前端解析',
        '    print("生成文件路径:", abs_output)'
    ].join('\n');
    
    console.log('生成的Python代码长度:', pythonCode.length, '字符');
    
    // 写入测试脚本
    const testScriptPath = path.join(__dirname, 'test_data', 'test_script.py');
    fs.writeFileSync(testScriptPath, pythonCode);
    
    console.log(`测试脚本已保存: ${testScriptPath}`);
    return testScriptPath;
}

// 运行Python脚本
function runPythonScript(scriptPath, testDataPath) {
    console.log('\n运行Python脚本...');
    
    try {
        // 切换到测试目录运行
        const testDir = path.dirname(testDataPath);
        const result = execSync(`python "${scriptPath}"`, { 
            cwd: testDir,
            encoding: 'utf8'
        });
        
        console.log('Python脚本执行结果:');
        console.log(result);
        
        // 解析文件路径
        const filePathMatch = result.match(/生成文件路径:\s*(.+)/);
        if (filePathMatch && filePathMatch[1]) {
            const generatedFilePath = filePathMatch[1].trim();
            console.log('\n✅ 成功解析文件路径:');
            console.log('文件路径:', generatedFilePath);
            console.log('文件名:', path.basename(generatedFilePath));
            
            // 检查文件是否存在
            if (fs.existsSync(generatedFilePath)) {
                console.log('✅ 文件已成功生成！');
                return generatedFilePath;
            } else {
                console.log('❌ 文件不存在');
                return null;
            }
        } else {
            console.log('❌ 未找到文件路径输出');
            return null;
        }
        
    } catch (error) {
        console.log('❌ Python脚本执行失败:');
        console.log('错误:', error.message);
        if (error.stdout) {
            console.log('输出:', error.stdout.toString());
        }
        if (error.stderr) {
            console.log('错误输出:', error.stderr.toString());
        }
        return null;
    }
}

// 主测试函数
function main() {
    console.log('=== 教学辅助功能测试 ===\n');
    
    try {
        // 创建测试文件
        const testDataPath = createTestExcel();
        
        // 生成测试代码
        const testScriptPath = testPythonCodeGeneration();
        
        // 运行测试脚本
        const generatedFilePath = runPythonScript(testScriptPath, testDataPath);
        
        if (generatedFilePath) {
            console.log('\n=== 测试成功！===');
            console.log('教学辅助功能正常工作！');
            console.log('生成的文件:', generatedFilePath);
        } else {
            console.log('\n=== 测试失败 ===');
            console.log('请检查Python环境和依赖是否正确安装');
        }
        
    } catch (error) {
        console.error('测试过程中发生错误:', error.message);
    }
}

// 运行测试
main();
