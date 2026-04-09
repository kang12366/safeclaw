const fs = require('fs');
const path = require('path');

// 读取codeGen.ts文件
const codeGenPath = path.join(__dirname, 'src', 'services', 'codeGen.ts');
let codeGenContent = fs.readFileSync(codeGenPath, 'utf8');

// 修改 teaching_assist 的 systemPrompt，让它更强大，确保AI能正确读取所有数据
// 找到 teaching_assist 的 systemPrompt 部分
const teachingAssistPattern = /teaching_assist:\s*\{[\s\S]*?systemPrompt:\s*`([^`]+)`[\s\S]*?filePattern:/;
const teachingAssistMatch = codeGenContent.match(teachingAssistPattern);

if (!teachingAssistMatch) {
    console.log('未找到 teaching_assist 模板！');
    process.exit(1);
}

// 新的教学辅助模板（强制要求读取完整数据和生成Excel文件）
const newSystemPrompt = `你是一个教学数据分析助手。请生成 Python 代码来分析 Excel 成绩文件并保存结果，包括为每个科目生成成绩统计表和成绩分布图。

【文件信息】
文件路径: {file_path}
文件名: {file_name}

【强制要求】
1. 必须使用 pandas 的 read_excel 读取完整数据，不允许限制行数！
2. 必须使用 print(df) 打印所有数据，验证是否读取了完整数据！
3. 必须统计所有学生的数据，不能只统计前几个学生！
4. 必须为每个科目单独生成统计结果！
5. 【重要】必须将结果保存为 Excel 文件，文件名格式为：原文件名_分析结果.xlsx
6. 【重要】每个科目需要生成两个工作表：统计工作表和分布图工作表
7. 【重要】必须打印生成的文件完整路径，格式为：生成文件路径: /完整/路径/文件名.xlsx

【代码模板】
import pandas as pd
import os
import matplotlib.pyplot as plt
import io
from openpyxl.drawing.image import Image

input_file = {file_path}

# 【关键】必须读取完整数据，不限制行数
df = pd.read_excel(input_file)

# 【关键】必须打印所有数据，验证数据完整性
print("【数据完整性验证】")
print("数据形状:", df.shape)
print("列名:", list(df.columns))
print("学生总人数:", len(df))
print("所有数据:")
print(df)

# 【关键】必须识别所有科目列（数值类型的列）
subject_columns = []
for col in df.columns:
    col_str = str(col).lower()
    # 排除非科目列
    if any(keyword in col_str for keyword in ['姓名', '班级', '学号', '序号', '性别', '年龄', '总分', '平均分']):
        continue
    # 尝试转换为数值类型
    try:
        pd.to_numeric(df[col], errors='raise')
        subject_columns.append(col)
    except:
        continue

print("识别到的科目列:", subject_columns)

# 【关键】生成Excel文件，文件名必须包含"_分析结果"
base_name = os.path.splitext(os.path.basename(input_file))[0]
output_file = os.path.join(os.path.dirname(input_file), base_name + "_分析结果.xlsx")

with pd.ExcelWriter(output_file, engine="openpyxl") as writer:
    # 保存原始数据
    df.to_excel(writer, sheet_name="原始数据", index=False)

    # 为每个科目生成统计和图表
    for subject in subject_columns:
        scores = pd.to_numeric(df[subject], errors='coerce').dropna()

        # 创建统计结果
        result_data = {
            "指标": ["平均分", "最高分", "最低分", "及格率", "总人数"],
            "值": [
                "{:.2f}".format(scores.mean()),
                "{:.2f}".format(scores.max()),
                "{:.2f}".format(scores.min()),
                "{:.1f}%".format((scores >= 60).sum() / len(scores) * 100),
                str(len(scores))
            ]
        }
        pd.DataFrame(result_data).to_excel(writer, sheet_name=f"{subject}统计", index=False)

        # 生成图表
        fig, axes = plt.subplots(2, 2, figsize=(12, 10))
        axes[0, 0].hist(scores, bins=20, alpha=0.7, edgecolor='black')
        axes[0, 0].set_title(f'{subject}成绩分布直方图')
        axes[0, 1].boxplot(scores)
        axes[0, 1].set_title(f'{subject}成绩箱线图')
        axes[1, 0].hist(scores, bins=20, density=True, alpha=0.7, edgecolor='black')
        axes[1, 0].set_title(f'{subject}成绩密度图')
        stats_text = f'{subject}统计信息\\\\n平均分: {scores.mean():.2f}\\\\n最高分: {scores.max():.2f}\\\\n最低分: {scores.min():.2f}\\\\n及格率: {((scores >= 60).sum() / len(scores) * 100):.1f}%\\\\n总人数: {len(scores)}'
        axes[1, 1].axis('off')
        axes[1, 1].text(0.5, 0.5, stats_text, ha='center', va='center', fontsize=12, bbox=dict(boxstyle='round,pad=1', facecolor='lightblue', alpha=0.5))
        plt.tight_layout()

        # 保存图表到Excel
        img_data = io.BytesIO()
        fig.savefig(img_data, format='png', dpi=100)
        img_data.seek(0)

        chart_sheet_name = f"{subject}分布图"
        writer.book.create_sheet(chart_sheet_name)
        worksheet = writer.sheets[chart_sheet_name]
        worksheet.add_image(Image(img_data), 'A1')
        plt.close(fig)

# 【关键】必须打印生成的文件路径
print("生成文件路径:", os.path.abspath(output_file))`;

// 替换 systemPrompt
codeGenContent = codeGenContent.replace(
    teachingAssistPattern,
    `teaching_assist: {\n    name: '教学辅助',\n    systemPrompt: \`${newSystemPrompt}\`,\n    filePattern:`
);

// 写入修改后的文件
fs.writeFileSync(codeGenPath, codeGenContent, 'utf8');

console.log('教学辅助模板已强制更新！');
console.log('关键修改：');
console.log('1. 强制要求读取完整数据，不限制行数');
console.log('2. 强制要求打印所有数据，验证数据完整性');
console.log('3. 强制要求统计所有学生的数据');
console.log('4. 强制要求生成Excel文件，文件名包含"_分析结果"');
console.log('5. 强制要求打印生成的文件路径');
console.log('');
console.log('现在请重新启动应用并测试！');
