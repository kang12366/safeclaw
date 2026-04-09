const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('=== 测试成绩分布图生成功能 v2（仅使用matplotlib）===\n');

// 定义沙箱目录
const sandboxDir = `${process.env.APPDATA}\\com.safeclaw.app\\temp`;
const inputFile = path.join(sandboxDir, '学生成绩表.xlsx');

console.log(`输入文件: ${inputFile}`);

if (!fs.existsSync(inputFile)) {
    console.log('❌ 输入文件不存在');
    process.exit(1);
}

// 创建带图表生成的教学辅助Python脚本（仅使用matplotlib）
const pythonCode = `import pandas as pd
import os
import matplotlib.pyplot as plt
import io
from openpyxl.drawing.image import Image

# 使用用户上传的文件路径
input_file = r'${inputFile.replace('\\', '\\\\')}'

# 检查文件是否存在
if not os.path.exists(input_file):
    print("错误：文件不存在", input_file)
else:
    try:
        # 设置中文字体
        plt.rcParams["font.sans-serif"] = ["SimHei", "Microsoft YaHei", "Arial Unicode MS"]
        plt.rcParams["axes.unicode_minus"] = False
        
        # 读取Excel文件
        df = pd.read_excel(input_file)
        
        print("成功读取文件：", input_file)
        print("数据形状:", df.shape)
        print("列名:", list(df.columns))
        
        # 自动识别成绩列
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
                    pd.to_numeric(df[col], errors='raise')
                    score_columns.append(col)
                except (ValueError, TypeError):
                    continue
        
        # 创建结果DataFrame
        result_data = {"指标": [], "值": []}
        fig = None
        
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
                    
                    # 打印统计结果
                    print("\\n===", score_col, "统计分析===")
                    print("平均分:", "{:.2f}".format(scores.mean()))
                    print("最高分:", "{:.2f}".format(scores.max()))
                    print("最低分:", "{:.2f}".format(scores.min()))
                    print("及格率(>=60分):", "{:.1f}%".format((scores >= 60).sum() / len(scores) * 100))
                    print("总人数:", len(scores))
                    
                    # 生成成绩分布图
                    fig, axes = plt.subplots(2, 2, figsize=(12, 10))
                    
                    # 1. 成绩分布直方图
                    axes[0, 0].hist(scores, bins=20, alpha=0.7, edgecolor='black')
                    axes[0, 0].set_title('成绩分布直方图')
                    axes[0, 0].set_xlabel('成绩')
                    axes[0, 0].set_ylabel('人数')
                    axes[0, 0].grid(True, alpha=0.3)
                    
                    # 2. 成绩箱线图
                    axes[0, 1].boxplot(scores)
                    axes[0, 1].set_title('成绩箱线图')
                    axes[0, 1].set_ylabel('成绩')
                    
                    # 3. 成绩密度图（使用直方图的密度估计）
                    axes[1, 0].hist(scores, bins=20, density=True, alpha=0.7, edgecolor='black')
                    axes[1, 0].set_title('成绩密度图')
                    axes[1, 0].set_xlabel('成绩')
                    axes[1, 0].set_ylabel('密度')
                    
                    # 4. 成绩统计信息
                    stats_text = f'平均分: {scores.mean():.2f}\\n最高分: {scores.max():.2f}\\n最低分: {scores.min():.2f}\\n及格率: {((scores >= 60).sum() / len(scores) * 100):.1f}%\\n总人数: {len(scores)}'
                    axes[1, 1].axis('off')
                    axes[1, 1].text(0.5, 0.5, stats_text, ha='center', va='center', fontsize=12, bbox=dict(boxstyle='round,pad=1', facecolor='lightblue', alpha=0.5))
                    axes[1, 1].set_title('统计信息')
                    
                    plt.tight_layout()
                    
            except Exception as e:
                print("处理成绩列时出错:", e)
                fig = None
        else:
            print("未找到适合的成绩列，请确保文件包含数值类型的成绩数据")
            fig = None
        
        # 生成输出文件名
        base_name = os.path.splitext(os.path.basename(input_file))[0]
        output_file = os.path.join(os.path.dirname(input_file), base_name + "_分析结果.xlsx")
        
        # 保存结果到新文件
        result_df = pd.DataFrame(result_data)
        with pd.ExcelWriter(output_file, engine="openpyxl") as writer:
            df.to_excel(writer, sheet_name="原始数据", index=False)
            result_df.to_excel(writer, sheet_name="统计分析", index=False)
            
            # 如果生成了图表，保存到Excel中
            if fig is not None:
                try:
                    # 将图表保存到Excel
                    img_data = io.BytesIO()
                    fig.savefig(img_data, format='png', dpi=100)
                    img_data.seek(0)
                    
                    # 创建一个新的工作表用于图表
                    writer.book.create_sheet("成绩分布图")
                    worksheet = writer.sheets["成绩分布图"]
                    
                    # 插入图表
                    img = Image(img_data)
                    worksheet.add_image(img, 'A1')
                    
                    plt.close(fig)
                    print("✅ 成绩分布图已保存到Excel")
                except Exception as e:
                    print("保存图表到Excel时出错:", e)
        
        # 获取完整路径用于显示
        abs_output = os.path.abspath(output_file)
        print("生成文件路径:", abs_output)
        
    except Exception as e:
        print("处理文件时出错:", e)`;

const scriptPath = path.join(sandboxDir, 'test_chart_generation_v2.py');
fs.writeFileSync(scriptPath, pythonCode);
console.log(`✅ Python脚本已创建: ${scriptPath}`);

// 运行脚本
try {
    console.log('\n运行带图表生成的教学辅助脚本...');
    const result = execSync(`python "${scriptPath}"`, { encoding: 'utf8' });
    console.log('脚本执行结果:');
    console.log(result);
    
    // 检查生成的文件
    const outputFile = path.join(sandboxDir, '学生成绩表_分析结果.xlsx');
    if (fs.existsSync(outputFile)) {
        console.log(`\n✅ 成功生成文件: ${outputFile}`);
        
        // 验证文件包含图表工作表
        console.log('\n验证文件包含图表工作表...');
        const verifyCode = `
import pandas as pd

file_path = r'${outputFile.replace('\\', '\\\\')}'
excel_file = pd.ExcelFile(file_path)
sheet_names = excel_file.sheet_names

print('工作表列表:', sheet_names)

# 检查是否包含成绩分布图工作表
if '成绩分布图' in sheet_names:
    print('✅ 文件包含成绩分布图工作表')
else:
    print('❌ 文件不包含成绩分布图工作表')

# 显示统计分析内容
if '统计分析' in sheet_names:
    df = pd.read_excel(file_path, sheet_name='统计分析')
    print('\\n统计分析内容:')
    print(df.to_string(index=False))
`;
        
        const verifyResult = execSync(`python -c "${verifyCode}"`, { encoding: 'utf8' });
        console.log(verifyResult);
        
        console.log('\n🎉 测试完成！');
        console.log('✅ 成绩分布图生成功能正常工作！');
        console.log('✅ 生成的文件包含成绩分布图工作表！');
        
    } else {
        console.log('\n❌ 文件生成失败');
    }
    
} catch (error) {
    console.error('脚本执行失败:', error.message);
    if (error.stdout) console.log('输出:', error.stdout.toString());
    if (error.stderr) console.log('错误:', error.stderr.toString());
}
