const fs = require('fs');
const path = require('path');

// 备份文件函数
function backupFile(filePath) {
  const backupPath = filePath + '.backup';
  if (fs.existsSync(filePath)) {
    fs.copyFileSync(filePath, backupPath);
    console.log(`✅ 已备份文件: ${filePath} → ${backupPath}`);
  }
}

// 修复 codeGen.ts 文件
function fixCodeGen() {
  const codeGenPath = path.join(__dirname, 'src', 'services', 'codeGen.ts');
  
  // 备份文件
  backupFile(codeGenPath);
  
  // 读取文件内容
  let content = fs.readFileSync(codeGenPath, 'utf8');
  
  // 1. 修复模板匹配 - 增强 matchAcademicSkillTemplate 函数
  // 修改 teaching_assist 模板的 filePattern，增加更多教学相关关键词
  content = content.replace(
    /filePattern: \/教学辅助\|分析成绩\|统计成绩\|成绩分析\|成绩统计\|成绩数据\|生成图表\|统计指标\//g,
    'filePattern: /教学辅助|分析成绩|统计成绩|成绩分析|成绩统计|成绩数据|生成图表|统计指标|平均分|最高分|最低分|及格率|成绩分布|科目统计|学生统计|计算总分|成绩图表|分数分布|Excel成绩/'
  );
  
  // 2. 修复文件路径传递 - 修改 generateCode 方法
  // 先找到 generateCode 方法的开始和结束位置
  const generateCodeStart = content.indexOf('    async generateCode(');
  const generateCodeEnd = content.indexOf('    }', generateCodeStart);
  
  if (generateCodeStart !== -1 && generateCodeEnd !== -1) {
    // 构建新的 generateCode 方法
    const newGenerateCodeMethod = `    async generateCode(prompt: string, files: { name: string; content: string; path?: string }[] = [], fileContents: string = '', filePath: string = '', fileName: string = ''): Promise<string> {
        // 优先匹配学术技能模板
        const academicPrompt = matchAcademicSkillTemplate(prompt);
        // 普通技能模板作为后备
        const skillPrompt = this.matchSkillTemplate(prompt);
        
        // 特殊处理教学辅助模板，替换文件路径占位符
        let finalPrompt = academicPrompt || skillPrompt;
        if (academicPrompt) {
          finalPrompt = academicPrompt
            .replace(/{file_path}/g, filePath ? "'" + filePath.replace(/\/g, "\\") + "'" : '沙箱临时目录中的Excel文件')
            .replace(/{file_name}/g, fileName || 'Excel文件');
        }
        
        // 构建文件信息字符串
        let fileInfo = '';
        if (files.length > 0) {
            const fileNames = files.map(file => file.name).join('、');
            fileInfo = '用户上传了以下文件：' + fileNames + '。你必须使用这些文件名（不带路径），因为文件已经保存在当前工作目录中。不要在代码中使用任何占位符如 path_to_file。\n\n';
            // 添加文件内容
            files.forEach(file => {
                fileInfo += '文件名: ' + file.name + '\n';
                if (file.path) {
                    fileInfo += '文件路径: ' + file.path + '\n';
                }
                if (file.content) {
                    fileInfo += '内容:\n' + file.content + '\n\n';
                }
            });
        } else if (fileContents) {
            fileInfo = '用户上传的文件内容：\n' + fileContents + '\n\n';
        }
        
        const systemPrompt = finalPrompt || '你是一个安全的Python代码生成助手。请生成符合以下严格安全规则的Python代码：\n\n安全规则（必须严格遵守）：\n1. 只能使用白名单库：os, os.path, shutil, docx, openpyxl, PIL, pdfplumber, csv, json, math, re, datetime, pandas, matplotlib\n2. 禁止使用任何系统命令、网络请求、危险函数（如eval, exec, compile, subprocess, os.system）\n3. 所有文件操作必须使用相对路径（如 ./test.txt），工作目录为沙箱临时目录\n4. 允许文件读写操作（open, write, read, close 等），但仅限于临时目录\n5. 代码必须是自包含的，不需要额外的依赖\n6. 返回的代码必须是完整的、可执行的\n\n' + fileInfo + '用户需求：\n' + prompt + '\n\n输出要求：\n- 只返回Python代码，不要包含任何解释或额外文本\n- 代码必须严格遵循上述安全规则\n- 对于文件操作，使用相对路径（如 ./test.txt）\n- 处理文件时要进行适当的错误处理';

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
    }`;
    
    // 替换 generateCode 方法
    content = content.substring(0, generateCodeStart) + newGenerateCodeMethod + content.substring(generateCodeEnd + 5);
  }
  
  // 3. 优化教学辅助的提示词
  // 找到 teaching_assist 模板的 systemPrompt
  const teachingAssistStart = content.indexOf('  teaching_assist: {');
  const systemPromptStart = content.indexOf('systemPrompt: `', teachingAssistStart);
  const systemPromptEnd = content.indexOf('`,', systemPromptStart);
  
  if (teachingAssistStart !== -1 && systemPromptStart !== -1 && systemPromptEnd !== -1) {
    // 构建新的 systemPrompt
    const newSystemPrompt = `systemPrompt: \`你是一个教学数据分析助手。请生成 Python 代码来分析 Excel 成绩文件并保存结果，生成一份完整的成绩分析报告。\n\n【文件信息 - 必须严格遵守】\n文件路径: {file_path}\n文件名: {file_name}\n实际工作目录: ./ (沙箱临时目录)\n\n【强制要求 - 违反将导致执行失败】\n1. 必须使用 pandas 的 read_excel 读取完整数据，不允许限制行数！\n2. 必须使用相对路径读取文件，如: pd.read_excel('./{file_name}') 或 pd.read_excel('{file_path}')\n3. 必须使用 print(df) 打印所有数据，验证是否读取了完整数据！\n4. 必须统计所有学生的数据，不能只统计前几个学生！\n5. 必须为每个科目单独生成统计结果！\n6. 【重要】必须将结果保存为 Excel 文件，文件名为：成绩分析报告.xlsx\n7. 【重要】报告必须包含：\n   - 每个学生的总分\n   - 各单科的平均分、最高分、最低分\n   - 成绩分布图表（柱状图或直方图，展示分数段人数）\n8. 【重要】必须打印生成的文件完整路径，格式为：生成文件路径: /完整/路径/文件名.xlsx\n9. 【禁止】禁止使用 input() 函数，禁止使用硬编码的文件名！\n\n【代码要求】\n1. 使用 pandas 读取上传的 Excel 文件（文件名从上下文获取）。\n2. 计算每个学生的总分（假设有多科成绩列，自动识别数值列）。\n3. 计算每门科目的平均分、最高分、最低分。\n4. 使用 matplotlib 生成成绩分布柱状图（例如 0-59,60-69,70-79,80-89,90-100 分段），将图表保存为图片并插入到新的 Excel 文件中。\n5. 将统计结果和图表写入一个新的 Excel 文件，命名为 成绩分析报告.xlsx，并保存到当前工作目录。\n6. 输出文件路径，以便前端提示用户下载。\n\n【代码模板】\nimport pandas as pd\nimport os\nimport matplotlib.pyplot as plt\nimport io\nfrom openpyxl.drawing.image import Image\n\n# 读取Excel文件\ninput_file = '{file_name}'\ndf = pd.read_excel(input_file)\n\n# 打印数据完整性\nprint("【数据完整性验证】")\nprint("数据形状:", df.shape)\nprint("列名:", list(df.columns))\nprint("学生总人数:", len(df))\nprint("所有数据:")\nprint(df)\n\n# 识别科目列\nsubject_columns = []\nfor col in df.columns:\n    col_str = str(col).lower()\n    if any(keyword in col_str for keyword in ['姓名', '班级', '学号', '序号', '性别', '年龄', '总分', '平均分']):\n        continue\n    try:\n        pd.to_numeric(df[col], errors='raise')\n        subject_columns.append(col)\n    except:\n        continue\n\nprint("识别到的科目列:", subject_columns)\n\n# 计算每个学生的总分\ndf['总分'] = df[subject_columns].sum(axis=1)\nprint("\n学生总分:")\nprint(df[['姓名', '总分']] if '姓名' in df.columns else df[['总分']])\n\n# 计算每门科目的统计信息\nsubject_stats = {}\nfor subject in subject_columns:\n    scores = pd.to_numeric(df[subject], errors='coerce').dropna()\n    subject_stats[subject] = {\n        '平均分': scores.mean(),\n        '最高分': scores.max(),\n        '最低分': scores.min(),\n        '及格率': (scores >= 60).sum() / len(scores) * 100\n    }\n\nprint("\n科目统计信息:")\nfor subject, stats in subject_stats.items():\n    print(f"{subject}:")\n    print(f"  平均分: {stats['平均分']:.2f}")\n    print(f"  最高分: {stats['最高分']:.2f}")\n    print(f"  最低分: {stats['最低分']:.2f}")\n    print(f"  及格率: {stats['及格率']:.1f}%")\n\n# 生成成绩分布图表\noutput_file = '成绩分析报告.xlsx'\n\nwith pd.ExcelWriter(output_file, engine="openpyxl") as writer:\n    # 保存原始数据（包含总分）\n    df.to_excel(writer, sheet_name="原始数据", index=False)\n    \n    # 保存科目统计信息\n    stats_data = []\n    for subject, stats in subject_stats.items():\n        stats_data.append({\n            '科目': subject,\n            '平均分': stats['平均分'],\n            '最高分': stats['最高分'],\n            '最低分': stats['最低分'],\n            '及格率': stats['及格率']\n        })\n    pd.DataFrame(stats_data).to_excel(writer, sheet_name="科目统计", index=False)\n    \n    # 生成成绩分布图表\n    for subject in subject_columns:\n        scores = pd.to_numeric(df[subject], errors='coerce').dropna()\n        \n        # 计算分数段\n        bins = [0, 59, 69, 79, 89, 100]\n        labels = ['0-59', '60-69', '70-79', '80-89', '90-100']\n        score_dist = pd.cut(scores, bins=bins, labels=labels, include_lowest=True).value_counts().sort_index()\n        \n        # 生成柱状图\n        plt.figure(figsize=(10, 6))\n        score_dist.plot(kind='bar', color='skyblue')\n        plt.title(f'{subject}成绩分布')\n        plt.xlabel('分数段')\n        plt.ylabel('人数')\n        plt.xticks(rotation=0)\n        plt.tight_layout()\n        \n        # 保存图表到Excel\n        img_data = io.BytesIO()\n        plt.savefig(img_data, format='png', dpi=100)\n        img_data.seek(0)\n        \n        sheet_name = f"{subject}分布"\n        writer.book.create_sheet(sheet_name)\n        worksheet = writer.sheets[sheet_name]\n        \n        # 写入分数段数据\n        worksheet['A1'] = '分数段'\n        worksheet['B1'] = '人数'\n        for i, (segment, count) in enumerate(score_dist.items(), 2):\n            worksheet[f'A{i}'] = segment\n            worksheet[f'B{i}'] = count\n        \n        # 插入图表\n        worksheet.add_image(Image(img_data), 'D1')\n        plt.close()\n\n# 打印生成的文件路径\nprint("\n生成文件路径:", os.path.abspath(output_file))\`,
    `;
    
    // 替换 systemPrompt
    content = content.substring(0, systemPromptStart) + newSystemPrompt + content.substring(systemPromptEnd + 2);
  }
  
  // 写入修改后的内容
  fs.writeFileSync(codeGenPath, content, 'utf8');
  console.log('✅ 已修复 codeGen.ts 文件');
}

// 修复 ChatContext.tsx 文件
function fixChatContext() {
  const chatContextPath = path.join(__dirname, 'src', 'contexts', 'ChatContext.tsx');
  
  // 备份文件
  backupFile(chatContextPath);
  
  // 读取文件内容
  let content = fs.readFileSync(chatContextPath, 'utf8');
  
  // 确保调用 codeGenService.generateCode 时传入 selectedFiles
  const updatedGenerateCodeCall = `          const code = await codeGenService.generateCode(fullContent, selectedFiles, fileContents, uploadFilePath, uploadFileName);`;
  
  // 替换调用
  content = content.replace(/          const code = await codeGenService\.generateCode\(fullContent, selectedFiles, fileContents, uploadFilePath, uploadFileName\);/, updatedGenerateCodeCall);
  
  // 写入修改后的内容
  fs.writeFileSync(chatContextPath, content, 'utf8');
  console.log('✅ 已修复 ChatContext.tsx 文件');
}

// 修复 QuickActions.tsx 文件
function fixQuickActions() {
  const quickActionsPath = path.join(__dirname, 'src', 'components', 'QuickActions', 'QuickActions.tsx');
  
  // 备份文件
  backupFile(quickActionsPath);
  
  // 读取文件内容
  let content = fs.readFileSync(quickActionsPath, 'utf8');
  
  // 优化教学辅助按钮的命令
  const updatedTeachingAssistCommand = `    command: '请分析这个成绩文件，生成总分、单科分析和成绩分布图表',`;
  
  // 替换命令
  content = content.replace(/    command: '分析成绩数据，计算统计指标，生成图表',/, updatedTeachingAssistCommand);
  
  // 写入修改后的内容
  fs.writeFileSync(quickActionsPath, content, 'utf8');
  console.log('✅ 已修复 QuickActions.tsx 文件');
}

// 主函数
function main() {
  console.log('🚀 开始修复教学辅助功能...');
  
  try {
    // 修复 codeGen.ts
    fixCodeGen();
    
    // 修复 ChatContext.tsx
    fixChatContext();
    
    // 修复 QuickActions.tsx
    fixQuickActions();
    
    console.log('\n🎉 修复完成！');
    console.log('\n修复内容：');
    console.log('1. 增强了 matchAcademicSkillTemplate 函数，增加了更多教学相关关键词');
    console.log('2. 修改了 generateCode 方法，增加了 files 参数，并在提示词中包含文件信息');
    console.log('3. 优化了教学辅助模板的提示词，确保生成完整的成绩分析报告');
    console.log('4. 修改了 QuickActions.tsx 中教学辅助按钮的命令，确保包含明确关键词');
    console.log('\n依赖检查：');
    console.log('请确保已安装以下 Python 库：');
    console.log('  - pandas');
    console.log('  - openpyxl');
    console.log('  - xlsxwriter');
    console.log('  - matplotlib');
    console.log('\n安装命令：');
    console.log('  pip install pandas openpyxl xlsxwriter matplotlib');
    console.log('\n请重启应用，上传 Excel 文件并点击教学辅助按钮，测试修复效果。');
  } catch (error) {
    console.error('❌ 修复失败:', error);
  }
}

// 运行主函数
main();
