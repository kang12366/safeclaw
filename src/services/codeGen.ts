import { llmService, Message } from './llm';

export class CodeGenService {
    async generateCode(prompt: string, files: { name: string; content: string; path?: string }[] = [], fileContents: string = '', filePath: string = '', fileName: string = ''): Promise<string> {
        const academicPrompt = matchAcademicSkillTemplate(prompt, files);
        const skillPrompt = this.matchSkillTemplate(prompt);
        
        let finalPrompt = academicPrompt || skillPrompt;
        if (academicPrompt) {
          finalPrompt = academicPrompt
            .replace(/\{file_path\}/g, filePath || './data.xlsx')
            .replace(/\{file_name\}/g, fileName || 'data.xlsx');
        }
        
        let fileInfo = '';
        if (files.length > 0) {
            const fileNames = files.map(file => file.name).join(', ');
            fileInfo = '用户上传了以下文件: [' + fileNames + ']。你必须使用这些文件名（不带路径）来读取文件，不要使用任何占位符如 file1.xlsx。\n\n';
        } else if (fileContents) {
            fileInfo = '用户上传的文件内容:\n' + fileContents + '\n\n';
        }
        
        const systemPrompt = finalPrompt || '你是一个安全的Python代码生成助手。请生成符合以下严格安全规则的Python代码。\n\n安全规则:\n1. 只能使用白名单库\n2. 禁止使用任何系统命令、网络请求\n3. 所有文件操作必须使用相对路径\n\n' + fileInfo + '用户需求:\n' + prompt + '\n\n输出要求: 只返回Python代码';

        const messages: Message[] = [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: prompt }
        ];

        try {
            const code = await llmService.chat(messages);
            return this.extractCode(code);
        } catch (error) {
            console.error('代码生成失败:', error);
            throw error;
        }
    }

    private matchSkillTemplate(prompt: string): string | null {
        const lowerPrompt = prompt.toLowerCase();
        for (const [skillId, template] of Object.entries(skillTemplates)) {
            if (template.filePattern.test(lowerPrompt)) {
                console.log('匹配到技能模板:', skillId);
                return template.systemPrompt;
            }
        }
        return null;
    }

    validateCode(code: string): boolean {
        const dangerousPatterns = [
            /eval\(/gi,
            /exec\(/gi,
            /compile\(/gi,
            /subprocess\./gi,
            /os\.system\(/gi,
            /os\.popen\(/gi,
            /os\.fork\(/gi,
            /os\.exec/gi,
            /__import__\(/gi,
        ];
        
        for (const pattern of dangerousPatterns) {
            if (pattern.test(code)) {
                console.log('代码包含危险操作:', pattern);
                return false;
            }
        }
        
        if (code.includes("open('") || code.includes('open("')) {
            const matches = code.match(/open\(['"]([^'"]+)['"]/g) || [];
            for (const match of matches) {
                const pathMatch = match.match(/open\(['"]([^'"]+)['"]/) || [];
                if (pathMatch[1] && (pathMatch[1].startsWith('/') || pathMatch[1].includes(':\\'))) {
                    console.log('代码包含绝对路径:', pathMatch[1]);
                    return false;
                }
            }
        }
        
        console.log('代码安全校验通过');
        return true;
    }

    async llmValidateCode(code: string): Promise<boolean> {
        const systemPrompt = '你是一个代码安全审查专家。请检查Python代码是否安全。只返回 "安全" 或 "不安全"。';

        const messages: Message[] = [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: code }
        ];

        try {
            const result = await llmService.chat(messages);
            return result.toLowerCase().includes('安全');
        } catch (error) {
            console.error('大模型安全校验失败:', error);
            return false;
        }
    }

    private extractCode(response: string): string {
        const codeBlockRegex = /```[a-zA-Z]*[\n\r]([\s\S]*?)[\n\r]```/;
        const match = response.match(codeBlockRegex);
        if (match) {
            return match[1].trim();
        }
        return response.trim();
    }

    async fixCode(code: string, error: string): Promise<string> {
        const systemPrompt = '这是一段有错误的Python代码:\n\n' + code + '\n\n错误信息:\n' + error + '\n\n请修复这段代码。';

        const messages: Message[] = [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: '请修复这段代码' }
        ];

        try {
            const fixedCode = await llmService.chat(messages);
            return this.extractCode(fixedCode);
        } catch (error) {
            console.error('代码修复失败:', error);
            throw error;
        }
    }

    analyzeCodeAction(code: string): string {
        let action = '执行 Python 代码';

        if (code.includes('os.remove') || code.includes('os.unlink')) {
            action = '删除文件';
        } else if (code.includes('os.rename') || code.includes('shutil.move')) {
            action = '重命名文件';
        } else if (code.includes('shutil.copy') || code.includes('shutil.copy2')) {
            action = '复制文件';
        } else if (code.includes('open(') && code.includes('w')) {
            action = '写入文件';
        } else if (code.includes('open(') && code.includes('r')) {
            action = '读取文件';
        } else if (code.includes('os.makedirs') || code.includes('os.mkdir')) {
            action = '创建目录';
        } else if (code.includes('os.listdir') || code.includes('os.walk')) {
            action = '浏览目录';
        } else if (code.includes('docx') || code.includes('openpyxl') || code.includes('pdfplumber')) {
            action = '处理文档文件';
        } else if (code.includes('PIL') || code.includes('Image')) {
            action = '处理图片文件';
        }

        return action;
    }

    // 生成教学辅助代码（内置模板，不依赖 AI）
    generateTeachingAssistCode(fileName: string): string {
        return `import pandas as pd
import os
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import io
from openpyxl.drawing.image import Image

# 读取 Excel 文件
input_file = '${fileName}'
print(f"正在读取文件：{input_file}")
df = pd.read_excel(input_file)

# 打印数据完整性
print("【数据完整性验证】")
print("数据形状:", df.shape)
print("列名:", list(df.columns))
print("学生总人数:", len(df))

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
df['总分'] = df[subject_columns].sum(axis=1)
print("\\n学生总分已计算")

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

print("科目统计信息已计算")

# 生成成绩分布图表
output_file = '成绩分析报告.xlsx'
print(f"\\n正在生成报告文件：{output_file}")

with pd.ExcelWriter(output_file, engine="openpyxl") as writer:
    df.to_excel(writer, sheet_name="原始数据", index=False)
    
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
    
    for subject in subject_columns:
        scores = pd.to_numeric(df[subject], errors='coerce').dropna()
        bins = [0, 59, 69, 79, 89, 100]
        labels = ['0-59', '60-69', '70-79', '80-89', '90-100']
        score_dist = pd.cut(scores, bins=bins, labels=labels, include_lowest=True).value_counts().sort_index()
        
        plt.figure(figsize=(10, 6))
        score_dist.plot(kind='bar', color='skyblue')
        plt.title(f'{subject}成绩分布')
        plt.xlabel('分数段')
        plt.ylabel('人数')
        plt.xticks(rotation=0)
        plt.tight_layout()
        
        img_data = io.BytesIO()
        plt.savefig(img_data, format='png', dpi=100)
        img_data.seek(0)
        
        sheet_name = f"{subject}分布"
        writer.book.create_sheet(sheet_name)
        worksheet = writer.sheets[sheet_name]
        
        worksheet['A1'] = '分数段'
        worksheet['B1'] = '人数'
        for i, (segment, count) in enumerate(score_dist.items(), 2):
            worksheet[f'A{i}'] = segment
            worksheet[f'B{i}'] = count
        
        worksheet.add_image(Image(img_data), 'D1')
        plt.close()

print("\\n生成文件路径:", os.path.abspath(output_file))`;
    }
}

export const codeGenService = new CodeGenService();

export const skillTemplates = {
  file_organize: {
    name: '文件整理',
    systemPrompt: '你是一个文件管理助手。',
    filePattern: /整理.*文件|文件整理/
  },
  batch_rename: {
    name: '批量重命名',
    systemPrompt: '你是一个文件重命名助手。',
    filePattern: /批量重命名|重命名.*文件/
  },
  excel_summary: {
    name: 'Excel数据汇总',
    systemPrompt: '你是一个数据分析助手。',
    filePattern: /excel汇总|平均值|总和/
  },
  word_replace: {
    name: 'Word内容替换',
    systemPrompt: '你是一个文档处理助手。',
    filePattern: /word.*替换|文档.*替换/
  }
};

export const academicSkillTemplates = {
  excel_summary: {
    name: 'Excel数据汇总',
    systemPrompt: '你是一个数据分析助手。',
    filePattern: /excel汇总|平均值|总和/
  },
  word_replace: {
    name: 'Word内容替换',
    systemPrompt: '你是一个文档处理助手。',
    filePattern: /word.*替换|文档.*替换/
  },
  teaching_assist: {
    name: '教学辅助',
    systemPrompt: '你是一个教学数据分析助手。用户上传了一个 Excel 成绩文件，文件名为：{file_name}。请生成完整、可执行的 Python 代码来分析这个文件。\n\n【文件信息】\n- 文件名：{file_name}\n- 文件在当前工作目录\n\n【代码要求】\n1. 导入必要的库：pandas, os, matplotlib.pyplot\n2. 读取 Excel 文件：df = pd.read_excel(\'{file_name}\')\n3. 识别科目列：排除非数值列（姓名、班级、学号等），保留所有数值列\n4. 计算每个学生的总分：df[\'总分\'] = df[subject_columns].sum(axis=1)\n5. 为每个科目计算统计信息：平均分、最高分、最低分、及格率\n6. 生成成绩分布图：分数段 (0-59, 60-69, 70-79, 80-89, 90-100) 的柱状图\n7. 保存结果到：成绩分析报告.xlsx\n8. 输出文件路径：print("生成文件路径：" + os.path.abspath(output_file))\n\n【重要提示】\n- 代码必须完整、可执行\n- 使用正确的文件名：{file_name}\n- 不要省略任何代码\n- 确保所有括号都正确匹配\n- 只返回 Python 代码，不要任何解释',
    filePattern: /教学辅助 | 分析成绩 | 统计成绩 | 成绩分析 | 成绩统计 | 成绩数据 | 生成图表 | 统计指标 | 平均分 | 最高分 | 最低分 | 及格率 | 成绩分布 | 科目统计 | 学生统计 | 计算总分 | 成绩图表 | 分数分布 |Excel 成绩/
  }
};

export function matchAcademicSkillTemplate(userMessage: string, files: { name: string; content: string; path?: string }[] = []): string | null {
  // 如果用户上传了文件，将文件名信息添加到消息中
  let enhancedMessage = userMessage;
  if (files.length > 0) {
    const fileNames = files.map(f => f.name).join(', ');
    enhancedMessage = userMessage + ' [文件: ' + fileNames + ']';
  }
  
  const lowerMessage = enhancedMessage.toLowerCase();
  
  const academicKeywords = [
    '教学辅助', '分析成绩', '统计成绩', '成绩分析', '成绩统计', '成绩数据',
    '生成图表', '统计指标', '平均分', '最高分', '最低分', '及格率',
    '成绩分布', '科目统计', '学生统计', '计算总分', '成绩图表', '分数分布', 'Excel成绩',
    'excel汇总', '数据汇总', '平均值计算', '总和计算',
    'word替换', '文档替换', '替换内容', '批量替换',
    '实验报告', '实验数据', '实验分析',
    '文献笔记', '读书笔记', '文献整理',
  ];

  const isAcademicRequest = academicKeywords.some(keyword =>
    lowerMessage.includes(keyword.toLowerCase())
  );

  if (!isAcademicRequest) {
    console.log('未识别到学术相关指令');
    return null;
  }

  const templatePriority = ['teaching_assist', 'excel_summary', 'word_replace'];

  for (const skillId of templatePriority) {
    const template = academicSkillTemplates[skillId];
    if (template && template.filePattern.test(lowerMessage)) {
      console.log('匹配到学术技能模板:', skillId);
      return template.systemPrompt;
    }
  }

  console.log('未匹配到任何学术技能模板');
  return null;
}
