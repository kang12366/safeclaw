const fs = require('fs');
const path = require('path');

// 创建测试文件
const testExcelPath = 'C:\\Users\\kang\\AppData\\Roaming\\com.safeclaw.app\\temp\\学生成绩表.xlsx';

// 读取系统提示词模板
const codeGenPath = path.join(__dirname, 'src', 'services', 'codeGen.ts');
const codeGenContent = fs.readFileSync(codeGenPath, 'utf8');

// 提取教学辅助的系统提示词
const teachingAssistMatch = codeGenContent.match(/teaching_assist:\s*\{[^}]*name:\s*'教学辅助'[^}]*systemPrompt:\s*`([^`]+)`/s);

if (teachingAssistMatch) {
    let systemPrompt = teachingAssistMatch[1];
    
    // 替换占位符
    systemPrompt = systemPrompt
        .replace(/\{file_path\}/g, testExcelPath)
        .replace(/\{file_name\}/g, '学生成绩表.xlsx');
    
    console.log('=== 系统提示词 ===');
    console.log(systemPrompt);
    console.log('=== 系统提示词结束 ===');
    
    // 创建测试Python脚本，使用系统提示词中的代码
    const testScript = `
import pandas as pd
import os
import matplotlib.pyplot as plt
import io
from openpyxl.drawing.image import Image

# 使用用户上传的文件路径
input_file = r'${testExcelPath.replace(/\\/g, '\\\\')}'

# 检查文件是否存在
if not os.path.exists(input_file):
    print("错误：文件不存在", input_file)
else:
    try:
        # 设置中文字体
        plt.rcParams["font.sans-serif"] = ["SimHei", "Microsoft YaHei", "Arial Unicode MS"]
        plt.rcParams["axes.unicode_minus"] = False
        
        # 读取 Excel 文件
        df = pd.read_excel(input_file)
        
        print("成功读取文件：", input_file)
        print("数据形状:", df.shape)
        print("列名:", list(df.columns))
        
        # 打印前5行数据
        print("\\n前5行数据:")
        print(df.head())
        
        # 自动识别科目列（所有数值类型的科目列）
        subject_columns = []
        for col in df.columns:
            col_str = str(col).lower()
            # 排除非科目列（姓名、班级、学号等）
            if any(keyword in col_str for keyword in ['姓名', '班级', '学号', '序号', '性别', '年龄', '总分', '平均分']):
                continue
            
            # 尝试转换为数值类型
            try:
                pd.to_numeric(df[col], errors='raise')
                subject_columns.append(col)
            except (ValueError, TypeError):
                continue
        
        # 如果没有找到科目列，尝试寻找所有数值列
        if not subject_columns:
            print("未找到明确的科目列，尝试寻找所有数值列...")
            for col in df.columns:
                try:
                    pd.to_numeric(df[col], errors='raise')
                    subject_columns.append(col)
                except (ValueError, TypeError):
                    continue
        
        print("识别到的科目列:", subject_columns)
        
        # 生成输出文件名
        base_name = os.path.splitext(os.path.basename(input_file))[0]
        output_file = os.path.join(os.path.dirname(input_file), base_name + "_分析结果.xlsx")
        
        # 保存结果到新文件
        with pd.ExcelWriter(output_file, engine="openpyxl") as writer:
            # 保存原始数据
            df.to_excel(writer, sheet_name="原始数据", index=False)
            
            # 为每个科目生成统计分析和图表
            for subject in subject_columns:
                try:
                    # 转换为数值类型
                    scores = pd.to_numeric(df[subject], errors='coerce').dropna()
                    
                    if len(scores) == 0:
                        print("警告：科目", subject, "无法转换为数值类型")
                        continue
                    
                    # 创建统计结果DataFrame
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
                    result_df = pd.DataFrame(result_data)
                    
                    # 保存统计分析到单独的工作表
                    stats_sheet_name = f"{subject}统计"
                    result_df.to_excel(writer, sheet_name=stats_sheet_name, index=False)
                    
                    # 打印统计结果
                    print("\\n===", subject, "统计分析===")
                    print("平均分:", "{:.2f}".format(scores.mean()))
                    print("最高分:", "{:.2f}".format(scores.max()))
                    print("最低分:", "{:.2f}".format(scores.min()))
                    print("及格率(>=60分):", "{:.1f}%".format((scores >= 60).sum() / len(scores) * 100))
                    print("总人数:", len(scores))
                    
                    # 生成成绩分布图
                    fig, axes = plt.subplots(2, 2, figsize=(12, 10))
                    
                    # 1. 成绩分布直方图
                    axes[0, 0].hist(scores, bins=20, alpha=0.7, edgecolor='black')
                    axes[0, 0].set_title(f'{subject}成绩分布直方图')
                    axes[0, 0].set_xlabel('成绩')
                    axes[0, 0].set_ylabel('人数')
                    axes[0, 0].grid(True, alpha=0.3)
                    
                    # 2. 成绩箱线图
                    axes[0, 1].boxplot(scores)
                    axes[0, 1].set_title(f'{subject}成绩箱线图')
                    axes[0, 1].set_ylabel('成绩')
                    
                    # 3. 成绩密度图
                    axes[1, 0].hist(scores, bins=20, density=True, alpha=0.7, edgecolor='black')
                    axes[1, 0].set_title(f'{subject}成绩密度图')
                    axes[1, 0].set_xlabel('成绩')
                    axes[1, 0].set_ylabel('密度')
                    
                    # 4. 成绩统计信息
                    stats_text = f'{subject}统计信息\\n平均分: {scores.mean():.2f}\\n最高分: {scores.max():.2f}\\n最低分: {scores.min():.2f}\\n及格率: {((scores >= 60).sum() / len(scores) * 100):.1f}%\\n总人数: {len(scores)}'
                    axes[1, 1].axis('off')
                    axes[1, 1].text(0.5, 0.5, stats_text, ha='center', va='center', fontsize=12, bbox=dict(boxstyle='round,pad=1', facecolor='lightblue', alpha=0.5))
                    axes[1, 1].set_title('统计信息')
                    
                    plt.tight_layout()
                    
                    # 将图表保存到Excel
                    img_data = io.BytesIO()
                    fig.savefig(img_data, format='png', dpi=100)
                    img_data.seek(0)
                    
                    # 创建一个新的工作表用于图表
                    chart_sheet_name = f"{subject}分布图"
                    writer.book.create_sheet(chart_sheet_name)
                    worksheet = writer.sheets[chart_sheet_name]
                    
                    # 插入图表
                    img = Image(img_data)
                    worksheet.add_image(img, 'A1')
                    
                    plt.close(fig)
                    
                    print(f"已为科目 {subject} 生成统计分析和图表")
                    
                except Exception as e:
                    print("处理科目", subject, "时出错:", e)
        
        # 获取完整路径用于显示
        abs_output = os.path.abspath(output_file)
        print("生成文件路径:", abs_output)
        print("文件生成成功！")
        
    except Exception as e:
        print("处理文件时出错:", e)
`;
    
    // 写入测试脚本
    const testScriptPath = path.join(__dirname, 'test_teaching_current.py');
    fs.writeFileSync(testScriptPath, testScript);
    
    console.log('\n=== 测试脚本已创建 ===');
    console.log('运行命令:', `python ${testScriptPath}`);
    
} else {
    console.log('未找到教学辅助系统提示词');
}
