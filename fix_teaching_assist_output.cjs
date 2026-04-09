const fs = require('fs');
const path = require('path');

const codeGenPath = path.join(__dirname, 'src', 'services', 'codeGen.ts');
const backupPath = codeGenPath + '.backup4';

if (fs.existsSync(codeGenPath)) {
  fs.copyFileSync(codeGenPath, backupPath);
  console.log('已备份文件：' + backupPath);
}

let content = fs.readFileSync(codeGenPath, 'utf8');

const oldPrompt = `  teaching_assist: {
    name: '教学辅助',
    systemPrompt: '你是一个教学数据分析助手。请生成 Python 代码来分析 Excel 成绩文件并生成分析报告。\\n\\n要求:\\n1. 使用 pandas 读取 Excel 文件\\n2. 计算每个学生的总分\\n3. 计算每门科目的平均分、最高分、最低分\\n4. 生成成绩分布柱状图\\n5. 保存结果到 成绩分析报告.xlsx\\n6. 输出文件路径',
    filePattern: /教学辅助 | 分析成绩 | 统计成绩 | 成绩分析 | 成绩统计 | 成绩数据 | 生成图表 | 统计指标 | 平均分 | 最高分 | 最低分 | 及格率 | 成绩分布 | 科目统计 | 学生统计 | 计算总分 | 成绩图表 | 分数分布 |Excel 成绩/
  }`;

const newPrompt = `  teaching_assist: {
    name: '教学辅助',
    systemPrompt: '你是一个教学数据分析助手。请生成 Python 代码来分析 Excel 成绩文件并生成分析报告。\\n\\n【强制要求】\\n1. 使用 pandas 读取 Excel 文件\\n2. 计算每个学生的总分\\n3. 计算每门科目的平均分、最高分、最低分\\n4. 生成成绩分布柱状图\\n5. 保存结果到 成绩分析报告.xlsx\\n6. 【关键】必须在代码最后使用 print("生成文件路径：" + os.path.abspath(output_file)) 输出文件路径\\n\\n【代码模板】\\nimport pandas as pd\\nimport os\\n\\n# 读取 Excel 文件\\ndf = pd.read_excel(\\'文件名.xlsx\\')\\n\\n# 计算总分\\ndf[\\'总分\\'] = df[科目列].sum(axis=1)\\n\\n# 计算统计信息\\nstats = df[科目列].agg([\\'mean\\', \\'max\\', \\'min\\'])\\n\\n# 保存结果\\noutput_file = \\'成绩分析报告.xlsx\\'\\nwith pd.ExcelWriter(output_file) as writer:\\n    df.to_excel(writer, sheet_name=\\'原始数据\\')\\n    stats.to_excel(writer, sheet_name=\\'统计结果\\')\\n\\n# 【必须】输出文件路径\\nprint("生成文件路径：" + os.path.abspath(output_file))',
    filePattern: /教学辅助 | 分析成绩 | 统计成绩 | 成绩分析 | 成绩统计 | 成绩数据 | 生成图表 | 统计指标 | 平均分 | 最高分 | 最低分 | 及格率 | 成绩分布 | 科目统计 | 学生统计 | 计算总分 | 成绩图表 | 分数分布 |Excel 成绩/
  }`;

if (content.includes(oldPrompt)) {
  content = content.replace(oldPrompt, newPrompt);
  fs.writeFileSync(codeGenPath, content, 'utf8');
  console.log('✅ 已修复 teaching_assist 模板：添加了强制输出文件路径的要求');
} else {
  console.log('❌ 未找到需要修改的模板内容');
}

console.log('修复完成！');
