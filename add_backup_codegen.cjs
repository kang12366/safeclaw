const fs = require('fs');
const path = require('path');

const codeGenPath = path.join(__dirname, 'src', 'services', 'codeGen.ts');
const backupPath = codeGenPath + '.backup5';

if (fs.existsSync(codeGenPath)) {
  fs.copyFileSync(codeGenPath, backupPath);
  console.log('已备份文件：' + backupPath);
}

let content = fs.readFileSync(codeGenPath, 'utf8');

// 添加一个备用的教学辅助代码生成方法（不依赖 AI）
const backupMethod = `
  // 备用：生成教学辅助代码（不依赖 AI）
  generateTeachingAssistCode(fileName: string): string {
    return \`import pandas as pd
import os
import matplotlib
matplotlib.use('Agg')  # 使用非 GUI 后端
import matplotlib.pyplot as plt

# 读取 Excel 文件
input_file = '${fileName}'
print(f"正在读取文件：{input_file}")
df = pd.read_excel(input_file)

# 打印数据完整性
print("【数据完整性验证】")
print("数据形状:", df.shape)
print("列名:", list(df.columns))
print("学生总人数:", len(df))
print("所有数据:")
print(df)

# 识别科目列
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

# 计算每个学生的总分
if '姓名' in df.columns:
    df['总分'] = df[subject_columns].sum(axis=1)
    print("\\n学生总分:")
    print(df[['姓名', '总分']])
else:
    df['总分'] = df[subject_columns].sum(axis=1)
    print("\\n学生总分:")
    print(df[['总分']])

# 计算每门科目的统计信息
subject_stats = {}
for subject in subject_columns:
    scores = pd.to_numeric(df[subject], errors='coerce').dropna()
    subject_stats[subject] = {
        '平均分': scores.mean(),
        '最高分': scores.max(),
        '最低分': scores.min(),
        '及格率': (scores >= 60).sum() / len(scores) * 100
    }

print("\\n科目统计信息:")
for subject, stats in subject_stats.items():
    print(f"{subject}:")
    print(f"  平均分：{stats['平均分']:.2f}")
    print(f"  最高分：{stats['最高分']:.2f}")
    print(f"  最低分：{stats['最低分']:.2f}")
    print(f"  及格率：{stats['及格率']:.1f}%")

# 生成成绩分布图表
output_file = '成绩分析报告.xlsx'
print(f"\\n正在生成报告文件：{output_file}")

with pd.ExcelWriter(output_file, engine="openpyxl") as writer:
    # 保存原始数据（包含总分）
    df.to_excel(writer, sheet_name="原始数据", index=False)
    
    # 保存科目统计信息
    stats_data = []
    for subject, stats in subject_stats.items():
        stats_data.append({
            '科目': subject,
            '平均分': stats['平均分'],
            '最高分': stats['最高分'],
            '最低分': stats['最低分'],
            '及格率': stats['及格率']
        })
    pd.DataFrame(stats_data).to_excel(writer, sheet_name="科目统计", index=False)
    
    # 生成成绩分布图表
    for subject in subject_columns:
        scores = pd.to_numeric(df[subject], errors='coerce').dropna()
        
        # 计算分数段
        bins = [0, 59, 69, 79, 89, 100]
        labels = ['0-59', '60-69', '70-79', '80-89', '90-100']
        score_dist = pd.cut(scores, bins=bins, labels=labels, include_lowest=True).value_counts().sort_index()
        
        # 生成柱状图
        plt.figure(figsize=(10, 6))
        score_dist.plot(kind='bar', color='skyblue')
        plt.title(f'{subject}成绩分布')
        plt.xlabel('分数段')
        plt.ylabel('人数')
        plt.xticks(rotation=0)
        plt.tight_layout()
        
        # 保存图表到 Excel
        import io
        img_data = io.BytesIO()
        plt.savefig(img_data, format='png', dpi=100)
        img_data.seek(0)
        
        sheet_name = f"{subject}分布"
        writer.book.create_sheet(sheet_name)
        worksheet = writer.sheets[sheet_name]
        
        # 写入分数段数据
        worksheet['A1'] = '分数段'
        worksheet['B1'] = '人数'
        for i, (segment, count) in enumerate(score_dist.items(), 2):
            worksheet[f'A{i}'] = segment
            worksheet[f'B{i}'] = count
        
        # 插入图表
        from openpyxl.drawing.image import Image
        worksheet.add_image(Image(img_data), 'D1')
        plt.close()

# 打印生成的文件路径
print("\\n生成文件路径:", os.path.abspath(output_file))
\`;
  }
`;

// 在 CodeGenService 类中添加备用方法
const classEnd = content.indexOf('export const codeGenService');
if (classEnd !== -1) {
  content = content.substring(0, classEnd) + backupMethod + '\n' + content.substring(classEnd);
  console.log('✅ 已添加备用代码生成方法');
} else {
  console.log('❌ 未找到 CodeGenService 类结束位置');
}

fs.writeFileSync(codeGenPath, content, 'utf8');
console.log('修复完成！');
