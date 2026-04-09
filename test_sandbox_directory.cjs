const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('=== 沙箱目录文件生成测试 ===\n');

// 定义沙箱目录
const sandboxDir = `${process.env.APPDATA}\\SafeClaw\\temp`;
console.log(`沙箱目录: ${sandboxDir}`);

// 创建沙箱目录（如果不存在）
function createSandboxDir() {
    if (!fs.existsSync(sandboxDir)) {
        console.log('创建沙箱目录...');
        fs.mkdirSync(sandboxDir, { recursive: true });
        console.log(`✅ 沙箱目录已创建: ${sandboxDir}`);
    } else {
        console.log('✅ 沙箱目录已存在');
    }
    console.log('');
}

// 创建测试文件
function createTestFile() {
    console.log('创建测试文件...');
    
    const testContent = `姓名,成绩,班级
张三,85,一班
李四,92,二班
王五,78,一班
赵六,95,二班
钱七,88,一班`;
    
    const testFilePath = path.join(sandboxDir, 'test_scores.csv');
    fs.writeFileSync(testFilePath, testContent);
    
    console.log(`✅ 测试文件已创建: ${testFilePath}`);
    return testFilePath;
}

// 生成教学辅助Python代码
function generatePythonCode(testFilePath) {
    console.log('\n生成教学辅助Python代码...');
    
    const pythonCode = [
        'import pandas as pd',
        'import os',
        'from datetime import datetime',
        '',
        '# 使用用户上传的文件路径',
        'input_file = r"' + testFilePath + '"',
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
        '    output_file = os.path.join(os.path.dirname(input_file), base_name + "_分析结果.xlsx")',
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
    
    const scriptPath = path.join(sandboxDir, 'test_teaching_assist.py');
    fs.writeFileSync(scriptPath, pythonCode);
    
    console.log(`✅ Python脚本已保存: ${scriptPath}`);
    return scriptPath;
}

// 运行Python脚本
function runPythonScript(scriptPath) {
    console.log('\n运行Python脚本...');
    
    try {
        const result = execSync(`python "${scriptPath}"`, { encoding: 'utf8' });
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
                console.log('✅ 文件已成功生成在沙箱目录中！');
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
        if (error.stdout) console.log('输出:', error.stdout.toString());
        if (error.stderr) console.log('错误输出:', error.stderr.toString());
        return null;
    }
}

// 列出沙箱目录内容
function listSandboxFiles() {
    console.log('\n沙箱目录内容:');
    if (fs.existsSync(sandboxDir)) {
        const files = fs.readdirSync(sandboxDir);
        console.log(`文件数量: ${files.length}`);
        files.forEach(file => {
            const filePath = path.join(sandboxDir, file);
            const stats = fs.statSync(filePath);
            console.log(`- ${file} (${stats.size} 字节)`);
        });
    } else {
        console.log('沙箱目录不存在');
    }
}

// 主测试函数
function main() {
    try {
        // 创建沙箱目录
        createSandboxDir();
        
        // 创建测试文件
        const testFilePath = createTestFile();
        
        // 生成Python代码
        const scriptPath = generatePythonCode(testFilePath);
        
        // 运行Python脚本
        const generatedFilePath = runPythonScript(scriptPath);
        
        // 列出沙箱目录内容
        listSandboxFiles();
        
        if (generatedFilePath) {
            console.log('\n🎉 测试成功！');
            console.log('✅ 文件已成功生成在沙箱目录中！');
            console.log(`📁 沙箱目录: ${sandboxDir}`);
            console.log(`📄 生成的文件: ${generatedFilePath}`);
            console.log('\n现在您可以打开沙箱目录查看文件了！');
        } else {
            console.log('\n❌ 测试失败');
        }
        
    } catch (error) {
        console.error('测试过程中发生错误:', error.message);
    }
}

// 运行测试
main();
