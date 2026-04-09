const fs = require('fs');
const path = require('path');

function fixCodeGen() {
  const codeGenPath = path.join(__dirname, 'src', 'services', 'codeGen.ts');
  const backupPath = codeGenPath + '.backup2';
  
  if (fs.existsSync(codeGenPath)) {
    fs.copyFileSync(codeGenPath, backupPath);
    console.log('✅ 已备份文件: ' + backupPath);
  }
  
  let content = `import { llmService, Message } from './llm';

export class CodeGenService {
    async generateCode(prompt: string, files: { name: string; content: string; path?: string }[] = [], fileContents: string = '', filePath: string = '', fileName: string = ''): Promise<string> {
        const academicPrompt = matchAcademicSkillTemplate(prompt);
        const skillPrompt = this.matchSkillTemplate(prompt);
        
        let finalPrompt = academicPrompt || skillPrompt;
        if (academicPrompt) {
          finalPrompt = academicPrompt
            .replace(/\\{file_path\\}/g, filePath || './data.xlsx')
            .replace(/\\{file_name\\}/g, fileName || 'data.xlsx');
        }
        
        let fileInfo = '';
        if (files.length > 0) {
            const fileNames = files.map(file => file.name).join('、');
            fileInfo = '用户上传了以下文件：' + fileNames + '。请使用这些文件名进行操作。\\n\\n';
            files.forEach(file => {
                fileInfo += '文件名: ' + file.name + '\\n';
                if (file.path) {
                    fileInfo += '文件路径: ' + file.path + '\\n';
                }
            });
        } else if (fileContents) {
            fileInfo = '用户上传的文件内容：\\n' + fileContents + '\\n\\n';
        }
        
        const systemPrompt = finalPrompt || '你是一个安全的Python代码生成助手。请生成符合以下严格安全规则的Python代码：\\n\\n安全规则：\\n1. 只能使用白名单库：os, os.path, shutil, docx, openpyxl, PIL, pdfplumber, csv, json, math, re, datetime, pandas, matplotlib\\n2. 禁止使用任何系统命令、网络请求、危险函数\\n3. 所有文件操作必须使用相对路径\\n\\n' + fileInfo + '用户需求：\\n' + prompt + '\\n\\n输出要求：\\n- 只返回Python代码，不要包含任何解释或额外文本';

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
            /eval\\(/gi,
            /exec\\(/gi,
            /compile\\(/gi,
            /subprocess\\./gi,
            /os\\.system\\(/gi,
            /os\\.popen\\(/gi,
            /os\\.fork\\(/gi,
            /os\\.exec/gi,
            /__import__\\(/gi,
        ];
        
        for (const pattern of dangerousPatterns) {
            if (pattern.test(code)) {
                console.log('代码包含危险操作:', pattern);
                return false;
            }
        }
        
        if (code.includes("open('") || code.includes('open("')) {
            const matches = code.match(/open\\(['"]([^'"]+)['"]/g) || [];
            for (const match of matches) {
                const pathMatch = match.match(/open\\(['"]([^'"]+)['"]/) || [];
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
        const systemPrompt = '你是一个代码安全审查专家。请严格检查以下Python代码是否违反安全规则：\\n\\n安全规则：\\n1. 只能使用白名单库\\n2. 禁止使用任何系统命令、网络请求、危险函数\\n\\n请仔细检查代码，判断是否安全。只返回 "安全" 或 "不安全"。';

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
        const codeBlockRegex = /\`\`\`[a-zA-Z]*[\\n\\r]([\\s\\S]*?)[\\n\\r]\`\`\`/;
        const match = response.match(codeBlockRegex);
        if (match) {
            return match[1].trim();
        }
        return response.trim();
    }

    async fixCode(code: string, error: string): Promise<string> {
        const systemPrompt = '这是一段有错误的Python代码：\\n\\n' + code + '\\n\\n错误信息：\\n' + error + '\\n\\n请修复这段代码，保持相同的功能。';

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
        let action = '执行Python代码';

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
}

export const codeGenService = new CodeGenService();

// ============================================
// 模块5：固定高频技能提示词模板
// ============================================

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
    systemPrompt: '你是一个教学数据分析助手。请生成 Python 代码来分析 Excel 成绩文件。\\n\\n【要求】\\n1. 使用 pandas 读取 Excel 文件\\n2. 计算每个学生的总分\\n3. 计算每门科目的平均分、最高分、最低分\\n4. 生成成绩分布柱状图\\n5. 保存结果到 成绩分析报告.xlsx\\n6. 输出文件路径\\n\\n【代码模板】\\nimport pandas as pd\\nimport os\\nimport matplotlib.pyplot as plt\\n\\ninput_file = \\'{file_name}\\'\\ndf = pd.read_excel(input_file)\\n\\n# 识别科目列\\nsubject_columns = [col for col in df.columns if df[col].dtype in ['int64', 'float64']]\\n\\n# 计算总分\\ndf['总分'] = df[subject_columns].sum(axis=1)\\n\\n# 计算科目统计\\nstats = df[subject_columns].agg(['mean', 'max', 'min'])\\n\\n# 生成图表\\nplt.figure()\\nfor subject in subject_columns:\\n    plt.hist(df[subject], bins=10)\\n    plt.title(subject)\\n    plt.savefig(subject + '.png')\\n\\n# 保存结果\\noutput_file = '成绩分析报告.xlsx'\\nwith pd.ExcelWriter(output_file) as writer:\\n    df.to_excel(writer, sheet_name='原始数据')\\n    stats.to_excel(writer, sheet_name='统计结果')\\n\\nprint(\\"生成文件路径:\\", os.path.abspath(output_file))',
    filePattern: /教学辅助|分析成绩|统计成绩|成绩分析|成绩统计|成绩数据|生成图表|统计指标|平均分|最高分|最低分|及格率|成绩分布|科目统计|学生统计|计算总分|成绩图表|分数分布|Excel成绩/
  }
};

export function matchAcademicSkillTemplate(userMessage: string): string | null {
  const lowerMessage = userMessage.toLowerCase();
  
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
      console.log('✓ 匹配到学术技能模板:', skillId);
      return template.systemPrompt;
    }
  }

  console.log('未匹配到任何学术技能模板');
  return null;
}
`;
  
  fs.writeFileSync(codeGenPath, content, 'utf8');
  console.log('✅ 已修复 codeGen.ts 文件');
}

fixCodeGen();
console.log('修复完成！');
