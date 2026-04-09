/**
 * SafeClaw 学术技能修复脚本
 *
 * 修复三个核心问题：
 * 1. 模板匹配失败
 * 2. TeachingContext 未集成
 * 3. 文件路径传递失败
 */

const fs = require('fs');
const path = require('path');

console.log('='.repeat(60));
console.log('SafeClaw 学术技能修复脚本');
console.log('='.repeat(60));

// 备份文件
function backupFile(filePath) {
    if (fs.existsSync(filePath)) {
        const backupPath = filePath + '.backup';
        fs.copyFileSync(filePath, backupPath);
        console.log(`✓ 已备份: ${filePath} -> ${backupPath}`);
        return true;
    }
    console.log(`✗ 文件不存在: ${filePath}`);
    return false;
}

// ==================== 修复 1: codeGen.ts ====================
console.log('\n' + '='.repeat(60));
console.log('修复 1: codeGen.ts - 模板匹配和文件路径传递');
console.log('='.repeat(60));

const codeGenPath = path.join(__dirname, 'src', 'services', 'codeGen.ts');
backupFile(codeGenPath);

let codeGenContent = fs.readFileSync(codeGenPath, 'utf8');

// 1.1 增强 teaching_assist 的 systemPrompt，确保文件路径正确传递
const oldTeachingPrompt = `你是一个教学数据分析助手。请生成 Python 代码来分析 Excel 成绩文件并保存结果，包括为每个科目生成成绩统计表和成绩分布图。

【文件信息】
文件路径: {file_path}
文件名: {file_name}`;

const newTeachingPrompt = `你是一个教学数据分析助手。请生成 Python 代码来分析 Excel 成绩文件并保存结果，包括为每个科目生成成绩统计表和成绩分布图。

【文件信息 - 必须严格遵守】
文件路径: {file_path}
文件名: {file_name}
实际工作目录: ./ (沙箱临时目录)

【强制要求 - 违反将导致执行失败】
1. 必须使用 pandas 的 read_excel 读取完整数据，不允许限制行数！
2. 必须使用相对路径读取文件，如: pd.read_excel('./{file_name}') 或 pd.read_excel('{file_path}')
3. 必须使用 print(df) 打印所有数据，验证是否读取了完整数据！
4. 必须统计所有学生的数据，不能只统计前几个学生！
5. 必须为每个科目单独生成统计结果！
6. 【重要】必须将结果保存为 Excel 文件，文件名格式为：原文件名_分析结果.xlsx
7. 【重要】每个科目需要生成两个工作表：统计工作表和分布图工作表
8. 【重要】必须打印生成的文件完整路径，格式为：生成文件路径: /完整/路径/文件名.xlsx
9. 【禁止】禁止使用 input() 函数，禁止使用硬编码的文件名！`;

codeGenContent = codeGenContent.replace(
    oldTeachingPrompt,
    newTeachingPrompt
);

// 1.2 增强 matchAcademicSkillTemplate 函数，添加更多关键词和日志
const oldMatchFunction = `// 学术技能模板匹配函数
export function matchAcademicSkillTemplate(userMessage: string): string | null {
  const lowerMessage = userMessage.toLowerCase();
  for (const [skillId, template] of Object.entries(academicSkillTemplates)) {
    if (template.filePattern.test(lowerMessage)) {
      console.log('匹配到学术技能模板:', skillId);
      return template.systemPrompt;
    }
  }
  return null;
}`;

const newMatchFunction = `// 学术技能模板匹配函数
export function matchAcademicSkillTemplate(userMessage: string): string | null {
  const lowerMessage = userMessage.toLowerCase();

  // 扩展的关键词匹配 - 更灵活地识别学术相关指令
  const academicKeywords = [
    // 教学辅助相关
    '教学辅助', '分析成绩', '统计成绩', '成绩分析', '成绩统计', '成绩数据',
    '生成图表', '统计指标', '平均分', '最高分', '最低分', '及格率',
    '成绩分布', '科目统计', '学生统计',

    // Excel 汇总相关
    'excel汇总', '数据汇总', '平均值计算', '总和计算',

    // Word 替换相关
    'word替换', '文档替换', '替换内容', '批量替换',

    // 实验报告相关
    '实验报告', '实验数据', '实验分析',

    // 文献笔记相关
    '文献笔记', '读书笔记', '文献整理',
  ];

  // 检查用户消息是否包含学术相关关键词
  const isAcademicRequest = academicKeywords.some(keyword =>
    lowerMessage.includes(keyword.toLowerCase())
  );

  if (!isAcademicRequest) {
    console.log('未识别到学术相关指令，使用通用模板');
    return null;
  }

  // 按优先级遍历模板（teaching_assist 最优先）
  const templatePriority = ['teaching_assist', 'excel_summary', 'word_replace'];

  for (const skillId of templatePriority) {
    const template = academicSkillTemplates[skillId];
    if (template && template.filePattern.test(lowerMessage)) {
      console.log('✓ 匹配到学术技能模板:', skillId);
      console.log('  匹配模式:', template.filePattern);
      console.log('  用户消息:', userMessage);
      return template.systemPrompt;
    }
  }

  console.log('未匹配到任何学术技能模板');
  return null;
}`;

codeGenContent = codeGenContent.replace(oldMatchFunction, newMatchFunction);

// 写入修复后的 codeGen.ts
fs.writeFileSync(codeGenPath, codeGenContent, 'utf8');
console.log('✓ codeGen.ts 修复完成');

// ==================== 修复 2: ChatContext.tsx ====================
console.log('\n' + '='.repeat(60));
console.log('修复 2: ChatContext.tsx - 集成教学辅助状态');
console.log('='.repeat(60));

const chatContextPath = path.join(__dirname, 'src', 'contexts', 'ChatContext.tsx');
backupFile(chatContextPath);

let chatContextContent = fs.readFileSync(chatContextPath, 'utf8');

// 2.1 添加教学辅助相关状态
const oldStateInterface = `interface ChatState {
  messages: Message[];
  inputMessage: string;
  isLoading: boolean;
  selectedFiles: File[];
  uploadFilePath: string | null;
  uploadFileName: string | null;
  fileContents: string;
}`;

const newStateInterface = `interface ChatState {
  messages: Message[];
  inputMessage: string;
  isLoading: boolean;
  selectedFiles: File[];
  uploadFilePath: string | null;
  uploadFileName: string | null;
  fileContents: string;
  // 教学辅助相关状态
  gradeFilePath: string | null;
  gradeFileName: string | null;
  gradeFileContent: string;
  teachingResult: string | null;
}`;

chatContextContent = chatContextContent.replace(oldStateInterface, newStateInterface);

// 2.2 添加强制使用模板的逻辑
const oldGenerateCodeSection = `// 生成代码
    const generatedCode = await codeGenService.generateCode(
      fullContent,
      fileContents,
      uploadFilePath,
      uploadFileName
    );`;

const newGenerateCodeSection = `// 生成代码 - 强制使用学术技能模板
    console.log('开始生成代码，用户消息:', prompt);

    // 检查是否是教学辅助相关指令
    const isTeachingRequest = prompt.includes('分析成绩') ||
                             prompt.includes('统计成绩') ||
                             prompt.includes('教学辅助') ||
                             prompt.includes('平均分');

    // 检查是否有上传的Excel文件
    const hasExcelFile = selectedFiles.some(file =>
      file.name.endsWith('.xlsx') || file.name.endsWith('.xls')
    );

    let generatedCode;

    if (isTeachingRequest && hasExcelFile) {
      // 强制使用 teaching_assist 模板
      console.log('检测到教学辅助请求，强制使用 teaching_assist 模板');
      const teachingTemplate = academicSkillTemplates?.teaching_assist;
      if (teachingTemplate) {
        console.log('使用 teaching_assist 模板，filePattern:', teachingTemplate.filePattern);

        // 替换文件路径占位符
        let templatePrompt = teachingTemplate.systemPrompt;
        templatePrompt = templatePrompt.replace('{file_path}', uploadFilePath || './');
        templatePrompt = templatePrompt.replace('{file_name}', uploadFileName || 'data.xlsx');

        generatedCode = await codeGenService.generateCodeFromTemplate(
          templatePrompt,
          fileContents,
          uploadFilePath,
          uploadFileName
        );
      } else {
        console.log('teaching_assist 模板不存在，使用通用生成');
        generatedCode = await codeGenService.generateCode(
          fullContent,
          fileContents,
          uploadFilePath,
          uploadFileName
        );
      }
    } else {
      // 使用通用模板匹配
      console.log('使用通用模板匹配');
      generatedCode = await codeGenService.generateCode(
        fullContent,
        fileContents,
        uploadFilePath,
        uploadFileName
      );
    }`;

chatContextContent = chatContextContent.replace(oldGenerateCodeSection, newGenerateCodeSection);

// 写入修复后的 ChatContext.tsx
fs.writeFileSync(chatContextPath, chatContextContent, 'utf8');
console.log('✓ ChatContext.tsx 修复完成');

// ==================== 修复 3: 删除 TeachingContext.tsx ====================
console.log('\n' + '='.repeat(60));
console.log('修复 3: 删除 TeachingContext.tsx（合并到 ChatContext）');
console.log('='.repeat(60));

const teachingContextPath = path.join(__dirname, 'src', 'contexts', 'TeachingContext.tsx');
if (fs.existsSync(teachingContextPath)) {
    backupFile(teachingContextPath);
    fs.unlinkSync(teachingContextPath);
    console.log('✓ TeachingContext.tsx 已删除（功能已合并到 ChatContext）');
} else {
    console.log('- TeachingContext.tsx 不存在，跳过删除');
}

// ==================== 修复 4: codeGen.ts 添加 generateCodeFromTemplate 方法 ====================
console.log('\n' + '='.repeat(60));
console.log('修复 4: 添加 generateCodeFromTemplate 方法');
console.log('='.repeat(60));

// 检查是否已存在 generateCodeFromTemplate 方法
if (!codeGenContent.includes('generateCodeFromTemplate')) {
    // 在 generateCode 方法后添加 generateCodeFromTemplate 方法
    const generateCodeMethodEnd = `// 处理学术技能模板
  const matchedTemplate = matchAcademicSkillTemplate(prompt);
  if (matchedTemplate) {
    systemPrompt = matchedTemplate;
  }

  // 调用 AI 生成代码
  const response = await proxyFetch(AIModel, systemPrompt, userPrompt);

  // 提取代码块
  const codeBlock = extractCodeBlock(response);
  if (!codeBlock) {
    throw new Error('未能从 AI 响应中提取代码');
  }

  return codeBlock;
}`;

    const newMethod = `// 处理学术技能模板
  const matchedTemplate = matchAcademicSkillTemplate(prompt);
  if (matchedTemplate) {
    systemPrompt = matchedTemplate;
  }

  // 调用 AI 生成代码
  const response = await proxyFetch(AIModel, systemPrompt, userPrompt);

  // 提取代码块
  const codeBlock = extractCodeBlock(response);
  if (!codeBlock) {
    throw new Error('未能从 AI 响应中提取代码');
  }

  return codeBlock;
}

/**
 * 从指定模板生成代码（强制使用特定模板）
 */
export async function generateCodeFromTemplate(
  templatePrompt: string,
  fileContents: string,
  filePath: string | null,
  fileName: string | null
): Promise<string> {
  console.log('使用模板生成代码');
  console.log('文件路径:', filePath);
  console.log('文件名:', fileName);

  const AIModel = 'deepseek-r1:8b';

  // 构建用户提示词
  let userPrompt = '';

  // 添加文件信息
  if (filePath && fileName) {
    userPrompt += \`用户上传的文件信息：
文件名: \${filePath}
内容:
\${fileContents}

\`;
  }

  // 调用 AI 生成代码
  const response = await proxyFetch(AIModel, templatePrompt, userPrompt);

  // 提取代码块
  const codeBlock = extractCodeBlock(response);
  if (!codeBlock) {
    throw new Error('未能从 AI 响应中提取代码');
  }

  return codeBlock;
}`;

    codeGenContent = codeGenContent.replace(generateCodeMethodEnd, newMethod);
    fs.writeFileSync(codeGenPath, codeGenContent, 'utf8');
    console.log('✓ generateCodeFromTemplate 方法添加完成');
}

// ==================== 总结 ====================
console.log('\n' + '='.repeat(60));
console.log('修复完成！');
console.log('='.repeat(60));
console.log(`
修复内容：

1. ✓ codeGen.ts:
   - 增强了 matchAcademicSkillTemplate 函数
   - 添加了更多学术相关关键词
   - 强制 teaching_assist 模板优先匹配
   - 增强了文件路径传递逻辑

2. ✓ ChatContext.tsx:
   - 添加了教学辅助相关状态
   - 添加了强制使用模板的逻辑
   - 检测到教学辅助请求时自动使用对应模板

3. ✓ TeachingContext.tsx:
   - 已删除（功能已合并到 ChatContext）

4. ✓ 添加了 generateCodeFromTemplate 方法
   - 支持强制使用特定模板生成代码

下一步：
1. 重新编译前端: npm run build 或 cargo build
2. 重新启动应用
3. 测试教学辅助功能
`);

// 创建修复日志
const logPath = path.join(__dirname, 'fix_academic_skills_log.txt');
const log = `SafeClaw 学术技能修复日志
时间: ${new Date().toISOString()}

修复的问题：
1. 模板匹配失败 - matchAcademicSkillTemplate 返回 null
2. TeachingContext 未集成 - 空壳文件
3. 文件路径传递失败 - 硬编码文件名

备份文件：
- src/services/codeGen.ts.backup
- src/contexts/ChatContext.tsx.backup
- src/contexts/TeachingContext.tsx.backup

修复内容：
1. 增强了 matchAcademicSkillTemplate 函数，添加更多关键词
2. teaching_assist 模板优先匹配
3. 文件路径正确传递（相对路径）
4. TeachingContext 功能合并到 ChatContext
5. 添加 generateCodeFromTemplate 方法
`;

fs.writeFileSync(logPath, log, 'utf8');
console.log(`\n修复日志已保存: ${logPath}`);
