const fs = require('fs');
const path = require('path');

console.log('=== SafeClaw 模块6：大学生 & 老师专属技能 ===\n');

const projectRoot = path.join(__dirname);
const srcRoot = path.join(projectRoot, 'src');
const capabilitiesPath = path.join(projectRoot, 'src-tauri', 'capabilities', 'default.json');

// 备份文件函数
function backupFile(filePath) {
  if (!fs.existsSync(filePath)) {
    console.log(`  ✗ 文件不存在，跳过: ${path.relative(projectRoot, filePath)}`);
    return false;
  }
  const backupPath = `${filePath}.backup.module6.${Date.now()}`;
  fs.copyFileSync(filePath, backupPath);
  console.log(`✓ 已备份: ${path.relative(projectRoot, filePath)}`);
  return true;
}

// ============================================
// 1. 扩展 QuickActions 组件
// ============================================
console.log('\n--- 1. 扩展 QuickActions 组件 ---');

const quickActionsPath = path.join(srcRoot, 'components', 'QuickActions', 'QuickActions.tsx');
backupFile(quickActionsPath);

const newAcademicActions = `
  {
    id: 'experiment_report',
    name: '实验报告',
    icon: '🧪',
    command: '生成实验报告，根据模板和数据自动填充内容',
    description: '实验数据自动生成报告'
  },
  {
    id: 'literature_notes',
    name: '文献笔记',
    icon: '📚',
    command: '整理文献笔记，从PDF提取标题作者摘要，输出Markdown格式',
    description: '文献阅读笔记整理'
  },
  {
    id: 'ppt_generation',
    name: 'PPT生成',
    icon: '📊',
    command: '根据大纲或Markdown生成PPT幻灯片',
    description: '自动生成PPT演示文稿'
  },
  {
    id: 'paper_formatting',
    name: '论文排版',
    icon: '📄',
    command: '根据学校模板要求调整论文格式，字体行距目录参考文献',
    description: '论文格式排版调整'
  },
  {
    id: 'teaching_assist',
    name: '教学辅助',
    icon: '🎓',
    command: '分析成绩数据，计算统计指标，生成图表',
    description: '作业统计成绩分析'
  }`;

// 读取现有文件
let quickActionsContent = fs.readFileSync(quickActionsPath, 'utf8');

// 找到 quickActions 数组的位置并扩展
const arrayMatch = quickActionsContent.match(/const quickActions[^=]*=\[([\s\S]*?)\];/);
if (arrayMatch) {
  // 在最后一个对象后添加新按钮
  const existingActions = arrayMatch[1];
  quickActionsContent = quickActionsContent.replace(
    existingActions,
    existingActions + ',\n' + newAcademicActions
  );
  console.log(`✓ 添加了5个学术技能按钮`);
} else {
  console.log(`  ✗ 未找到 quickActions 数组`);
}

fs.writeFileSync(quickActionsPath, quickActionsContent, 'utf8');
console.log(`✓ 更新: ${path.relative(projectRoot, quickActionsPath)}`);

// 更新 QuickActions.module.css
const quickActionsCssPath = path.join(srcRoot, 'components', 'QuickActions', 'QuickActions.module.css');
if (fs.existsSync(quickActionsCssPath)) {
  backupFile(quickActionsCssPath);
  console.log(`✓ CSS 文件无需修改`);
}

// ============================================
// 2. 添加类型定义
// ============================================
console.log('\n--- 2. 添加类型定义 ---');

const typesPath = path.join(srcRoot, 'types', 'index.ts');
let typesContent = fs.existsSync(typesPath) ? fs.readFileSync(typesPath, 'utf8') : '';

const newTypes = `
// 模块6：学术技能相关类型
export interface ExperimentData {
  title: string;
  date: string;
  studentName: string;
  courseName: string;
  purpose: string;
  principle: string;
  equipment: string[];
  steps: string;
  data: Record<string, any>[];
  images: string[];
  conclusion: string;
}

export interface LiteratureNote {
  title: string;
  authors: string[];
  year: number;
  abstract: string;
  keywords: string[];
  methodology: string;
  conclusion: string;
  markdown: string;
}

export interface PptSlide {
  title: string;
  bulletPoints: string[];
  content?: string;
}

export interface GradeStats {
  average: number;
  max: number;
  min: number;
  count: number;
  passRate: number;
  gradeDistribution: Record<string, number>;
}

export interface AcademicSkillResult {
  success: boolean;
  message: string;
  filePath?: string;
  downloadUrl?: string;
  content?: string;
}
`;

if (!typesContent.includes('ExperimentData')) {
  typesContent += '\n' + newTypes;
  console.log(`✓ 添加了学术技能相关类型`);
} else {
  console.log(`  类型已存在，跳过`);
}

if (typesContent) {
  fs.writeFileSync(typesPath, typesContent, 'utf8');
}

// ============================================
// 3. 添加学术技能提示词模板
// ============================================
console.log('\n--- 3. 添加学术技能提示词模板 ---');

const codeGenPath = path.join(srcRoot, 'services', 'codeGen.ts');
backupFile(codeGenPath);

let codeGenContent = fs.readFileSync(codeGenPath, 'utf8');

const academicSkillTemplates = `
// ============================================
// 模块6：大学生 & 老师专属技能提示词模板
// ============================================

export const academicSkillTemplates = {
  experiment_report: {
    name: '实验报告生成',
    systemPrompt: \`你是一个实验报告生成助手。用户会上传实验数据和图片，你需要生成 Python 代码来生成完整的实验报告。

要求：
1. 读取上传的 Word 模板文件
2. 解析实验数据（可能是 CSV 或 JSON 格式）
3. 将图片复制到报告目录
4. 填充模板中的占位符
5. 生成完整的实验报告 Word 文档

输出文件保存到当前目录，文件名格式：实验报告_日期.docx

使用的库：python-docx, os, shutil, json, csv, re
请生成完整的、可执行的 Python 代码。\`,
    filePattern: /实验报告|生成.*报告|报告.*生成/
  },

  literature_notes: {
    name: '文献笔记整理',
    systemPrompt: \`你是一个文献阅读助手。用户会上传 PDF 论文，你需要生成 Python 代码来提取论文信息并生成结构化的 Markdown 笔记。

要求：
1. 使用 pdfplumber 或 PyPDF2 读取 PDF 文件
2. 提取：标题、作者、年份、摘要
3. 尝试提取：关键词、方法、结论
4. 生成 Markdown 格式的笔记
5. 输出文件保存到当前目录，文件名格式：文献笔记_标题.md

使用的库：pdfplumber, re, os
请生成完整的、可执行的 Python 代码。\`,
    filePattern: /文献笔记|整理.*文献|论文.*笔记|阅读.*笔记/
  },

  ppt_generation: {
    name: 'PPT自动生成',
    systemPrompt: \`你是一个 PPT 生成助手。用户会上传大纲（Markdown 或文本格式），你需要生成 Python 代码来创建 PPT 幻灯片。

要求：
1. 解析大纲文本，识别标题和要点
2. 每页幻灯片包含：标题 + 几个要点
3. 使用 python-pptx 创建幻灯片
4. 设置合适的字体和布局
5. 输出文件保存到当前目录，文件名格式：演示文稿.pptx

使用的库：python-pptx, re, os
请生成完整的、可执行的 Python 代码。\`,
    filePattern: /PPT|生成.*PPT|自动.*PPT|幻灯片/
  },

  paper_formatting: {
    name: '论文排版',
    systemPrompt: \`你是一个论文排版助手。用户会上传未排版的 Word 文档，你需要生成 Python 代码来调整格式以符合学校模板要求。

要求：
1. 设置中文字体（如宋体、黑体）、英文字体（如 Times New Roman）
2. 设置正文字号（小四或 12pt）
3. 设置行距（1.5 倍行距或固定值）
4. 生成目录
5. 格式化参考文献
6. 输出文件保存到当前目录，文件名格式：排版后论文.docx

使用的库：python-docx, os
请生成完整的、可执行的 Python 代码。\`,
    filePattern: /论文.*排版|排版.*论文|格式.*调整/
  },

  teaching_assist: {
    name: '教学辅助',
    systemPrompt: \`你是一个教学数据分析助手。用户会上传成绩 Excel 文件，你需要生成 Python 代码来进行统计分析。

要求：
1. 使用 openpyxl 或 pandas 读取 Excel 文件
2. 计算统计数据：平均分、最高分、最低分、及格率
3. 统计各分数段人数分布
4. 如果有要求，生成简单的统计图表（如直方图）
5. 直接在输出中显示统计结果，不需要生成文件

输出示例：
- 班级平均分：85.6
- 最高分：98
- 最低分：62
- 及格率：95.2%

使用的库：openpyxl, pandas, matplotlib（可选）
请生成完整的、可执行的 Python 代码，结果直接 print 输出。\`,
    filePattern: /成绩.*分析|教学.*辅助|统计.*成绩|作业.*统计/
  }
};

// 学术技能模板匹配函数
export function matchAcademicSkillTemplate(userMessage: string): string | null {
  const lowerMessage = userMessage.toLowerCase();
  for (const [skillId, template] of Object.entries(academicSkillTemplates)) {
    if (template.filePattern.test(lowerMessage)) {
      console.log('匹配到学术技能模板:', skillId);
      return template.systemPrompt;
    }
  }
  return null;
}
`;

// 在 skillTemplates 定义后添加学术技能模板
if (!codeGenContent.includes('academicSkillTemplates')) {
  // 找到 skillTemplates 对象的结束位置
  const lastBraceIndex = codeGenContent.lastIndexOf('}');
  if (lastBraceIndex > 0) {
    codeGenContent = codeGenContent.substring(0, lastBraceIndex + 1) + ',\n' + academicSkillTemplates + codeGenContent.substring(lastBraceIndex + 1);
    console.log(`✓ 添加了学术技能提示词模板`);
  }
}

fs.writeFileSync(codeGenPath, codeGenContent, 'utf8');
console.log(`✓ 更新: ${path.relative(projectRoot, codeGenPath)}`);

// ============================================
// 4. 修改 ChatContext.tsx 集成学术技能
// ============================================
console.log('\n--- 4. 修改 ChatContext.tsx ---');

const chatContextPath = path.join(srcRoot, 'contexts', 'ChatContext.tsx');
backupFile(chatContextPath);

let chatContextContent = fs.readFileSync(chatContextPath, 'utf8');

// 添加导入
if (!chatContextContent.includes('matchAcademicSkillTemplate')) {
  chatContextContent = chatContextContent.replace(
    "import { generateCode } from '../services/codeGen'",
    "import { generateCode, matchAcademicSkillTemplate } from '../services/codeGen'"
  );
  console.log(`✓ 添加了 matchAcademicSkillTemplate 导入`);
}

// 在 generateCode 调用处添加学术技能模板检测
if (chatContextContent.includes('generateCode(prompt)') && !chatContextContent.includes('matchAcademicSkill')) {
  chatContextContent = chatContextContent.replace(
    /const generatedCode = await generateCode\(prompt\)/,
    `// 检查是否匹配学术技能模板
    const academicPrompt = matchAcademicSkillTemplate(prompt);
    const finalPrompt = academicPrompt || prompt;
    const generatedCode = await generateCode(finalPrompt)`
  );
  console.log(`✓ 添加了学术技能模板检测逻辑`);
}

fs.writeFileSync(chatContextPath, chatContextContent, 'utf8');
console.log(`✓ 更新: ${path.relative(projectRoot, chatContextPath)}`);

// ============================================
// 5. 检查并添加所需权限
// ============================================
console.log('\n--- 5. 检查权限配置 ---');

if (fs.existsSync(capabilitiesPath)) {
  backupFile(capabilitiesPath);
  
  let capabilitiesContent = fs.readFileSync(capabilitiesPath, 'utf8');
  const capabilities = JSON.parse(capabilitiesContent);
  
  const requiredPermissions = [
    'dialog:allow-save',
    'dialog:allow-open',
    'dialog:allow-message'
  ];
  
  for (const perm of requiredPermissions) {
    const hasPerm = capabilities.permissions.some(p => 
      p === perm || (typeof p === 'object' && p.identifier === perm)
    );
    if (!hasPerm) {
      capabilities.permissions.push(perm);
      console.log(`✓ 添加权限: ${perm}`);
    } else {
      console.log(`  权限已存在: ${perm}`);
    }
  }
  
  fs.writeFileSync(capabilitiesPath, JSON.stringify(capabilities, null, 2), 'utf8');
  console.log(`✓ 更新: ${path.relative(projectRoot, capabilitiesPath)}`);
}

// ============================================
// 6. 创建 Python 依赖检查脚本
// ============================================
console.log('\n--- 6. 创建 Python 依赖检查脚本 ---');

const checkDepsPath = path.join(projectRoot, 'check_python_deps.py');
const checkDepsContent = `#!/usr/bin/env python3
"""
检查 SafeClaw 学术技能所需的 Python 库是否已安装
"""

required_packages = {
    'python-docx': '实验报告生成、论文排版',
    'pdfplumber': '文献笔记整理',
    'python-pptx': 'PPT自动生成',
    'openpyxl': '教学辅助（成绩分析）',
    'pillow': '图片处理',
    'pandas': '数据分析（可选）',
    'matplotlib': '生成图表（可选）',
}

optional_packages = {
    'PyPDF2': 'PDF 读取（pdfplumber 的替代）',
}

def check_package(package_name):
    try:
        __import__(package_name)
        return True
    except ImportError:
        return False

print("=== SafeClaw Python 依赖检查 ===\\n")

missing = []
for package, description in required_packages.items():
    if check_package(package):
        print(f"✓ {package} - {description}")
    else:
        print(f"✗ {package} - {description} [未安装]")
        missing.append(package)

print("\\n--- 可选依赖 ---")
for package, description in optional_packages.items():
    if check_package(package):
        print(f"✓ {package} - {description}")
    else:
        print(f"○ {package} - {description} [可选]")

if missing:
    print(f"\\n=== 需要安装的库 ===")
    print("请运行以下命令安装缺失的库：")
    print(f"pip install {' '.join(missing)}")
else:
    print("\\n✓ 所有必需依赖已安装！")

# 尝试导入并测试
print("\\n=== 功能测试 ===")
test_results = []

try:
    import docx
    test_results.append(("python-docx", True, ""))
except Exception as e:
    test_results.append(("python-docx", False, str(e)))

try:
    import pdfplumber
    test_results.append(("pdfplumber", True, ""))
except Exception as e:
    test_results.append(("pdfplumber", False, str(e)))

try:
    import pptx
    test_results.append(("python-pptx", True, ""))
except Exception as e:
    test_results.append(("python-pptx", False, str(e)))

try:
    import openpyxl
    test_results.append(("openpyxl", True, ""))
except Exception as e:
    test_results.append(("openpyxl", False, str(e)))

for name, success, error in test_results:
    if success:
        print(f"✓ {name} 功能正常")
    else:
        print(f"✗ {name} 功能异常: {error}")
`;

fs.writeFileSync(checkDepsPath, checkDepsContent, 'utf8');
console.log(`✓ 创建: ${path.relative(projectRoot, checkDepsPath)}`);
console.log(`  运行方式: python check_python_deps.py`);

// ============================================
// 完成
// ============================================
console.log('\n=== 模块6安装完成！ ===');
console.log('\n新增学术技能：');
console.log('  🧪 实验报告生成 - 根据模板和数据自动填充内容');
console.log('  📚 文献笔记整理 - 从PDF提取信息生成Markdown');
console.log('  📊 PPT自动生成 - 根据大纲创建幻灯片');
console.log('  📄 论文排版 - 调整字体行距格式');
console.log('  🎓 教学辅助 - 成绩统计与分析');
console.log('\n下一步操作：');
console.log('  1. npm run build - 重新构建前端');
console.log('  2. cargo build - 重新编译后端');
console.log('  3. cargo run - 启动应用');
console.log('\n检查 Python 依赖：');
console.log('  python check_python_deps.py');
console.log('\n如需安装缺失的库：');
console.log('  pip install python-docx pdfplumber python-pptx openpyxl pillow');
