const fs = require('fs');
const path = require('path');

// 读取codeGen.ts文件
const codeGenPath = path.join(__dirname, 'src', 'services', 'codeGen.ts');
let codeGenContent = fs.readFileSync(codeGenPath, 'utf8');

// 新的教学辅助模板（根据用户满意的文件内容）
const newTeachingAssistTemplate = `  teaching_assist: {
    name: '教学辅助',
    systemPrompt: \`你是一个教学数据分析助手。请生成 Python 代码来分析 Excel 成绩文件并保存结果，包括为每个科目生成成绩统计表和成绩分布图。

【文件信息】
文件路径: {file_path}
文件名: {file_name}

【重要】代码必须使用上述文件路径，禁止硬编码路径！

【代码模板】
import pandas as pd
import os
import matplotlib.pyplot as plt
import io
from openpyxl.drawing.image import Image

input_file = {file_path}

df = pd.read_excel(input_file)
print("数据形状:", df.shape)
print("列名:", list(df.columns))
print("所有数据:")
print(df)

subject_columns = []
for col in df.columns:
    col_str = str(col).lower()
    if any(keyword in col_str for keyword in ['姓名', '班级', '学号', '序号', '性别', '年龄', '总分', '平均分']):
        continue
    try:
        pd.to_numeric(df[col], errors='raise')
        subject_columns.append(col)
    except:
        continue

print("识别到的科目列:", subject_columns)
print("学生总人数:", len(df))

output_file = os.path.join(os.path.dirname(input_file), os.path.splitext(os.path.basename(input_file))[0] + "_分析结果.xlsx")

with pd.ExcelWriter(output_file, engine="openpyxl") as writer:
    df.to_excel(writer, sheet_name="原始数据", index=False)

    for subject in subject_columns:
        scores = pd.to_numeric(df[subject], errors='coerce')
        valid_scores = scores.dropna()

        result_data = {
            "指标": ["平均分", "最高分", "最低分", "及格率", "总人数"],
            "值": [
                "{:.2f}".format(valid_scores.mean()),
                "{:.2f}".format(valid_scores.max()),
                "{:.2f}".format(valid_scores.min()),
                "{:.1f}%".format((valid_scores >= 60).sum() / len(valid_scores) * 100),
                str(len(valid_scores))
            ]
        }
        pd.DataFrame(result_data).to_excel(writer, sheet_name=f"{subject}统计", index=False)

        fig, axes = plt.subplots(2, 2, figsize=(12, 10))
        axes[0, 0].hist(valid_scores, bins=20, alpha=0.7, edgecolor='black')
        axes[0, 0].set_title(f'{subject}成绩分布直方图')
        axes[0, 1].boxplot(valid_scores)
        axes[0, 1].set_title(f'{subject}成绩箱线图')
        axes[1, 0].hist(valid_scores, bins=20, density=True, alpha=0.7, edgecolor='black')
        axes[1, 0].set_title(f'{subject}成绩密度图')
        stats_text = f'{subject}统计信息\\\\n平均分: {valid_scores.mean():.2f}\\\\n最高分: {valid_scores.max():.2f}\\\\n最低分: {valid_scores.min():.2f}\\\\n及格率: {((valid_scores >= 60).sum() / len(valid_scores) * 100):.1f}%\\\\n总人数: {len(valid_scores)}'
        axes[1, 1].axis('off')
        axes[1, 1].text(0.5, 0.5, stats_text, ha='center', va='center', fontsize=12, bbox=dict(boxstyle='round,pad=1', facecolor='lightblue', alpha=0.5))
        plt.tight_layout()

        img_data = io.BytesIO()
        fig.savefig(img_data, format='png', dpi=100)
        img_data.seek(0)

        chart_sheet_name = f"{subject}分布图"
        writer.book.create_sheet(chart_sheet_name)
        worksheet = writer.sheets[chart_sheet_name]
        worksheet.add_image(Image(img_data), 'A1')
        plt.close(fig)

print("生成文件路径:", os.path.abspath(output_file))\`,
    filePattern: /教学辅助|分析成绩|统计成绩|成绩分析|成绩统计/,
  }
};`;

// 查找并替换教学辅助模板
const oldPattern = /  teaching_assist:\s*\{[\s\S]*?filePattern:\s*\/教学辅助\|分析成绩\|统计成绩\|成绩分析\|成绩统计\/,[\s\S]*?\};[\s\S]*?\};/;
const newPattern = newTeachingAssistTemplate;

codeGenContent = codeGenContent.replace(oldPattern, newPattern);

// 写入修改后的文件
fs.writeFileSync(codeGenPath, codeGenContent, 'utf8');

console.log('教学辅助模板已更新！');
console.log('根据您满意的文件内容修改：');
console.log('1. 打印所有数据（print(df)）以确保读取完整数据');
console.log('2. 打印学生总人数以验证');
console.log('3. 为每个科目创建统计工作表（语文统计、数学统计、英语统计、物理统计、化学统计）');
console.log('4. 为每个科目创建分布图工作表（语文分布图、数学分布图、英语分布图、物理分布图、化学分布图）');
console.log('5. 统计包含：平均分、最高分、最低分、及格率、总人数');
console.log('6. 图表包含：直方图、箱线图、密度图、统计信息面板');
