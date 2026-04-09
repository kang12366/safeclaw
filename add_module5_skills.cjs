const fs = require('fs');
const path = require('path');

console.log('=== SafeClaw 模块5：固定高频技能封装 ===\n');

const projectRoot = path.join(__dirname);
const srcRoot = path.join(projectRoot, 'src');

// 备份文件函数
function backupFile(filePath) {
  const backupPath = `${filePath}.backup.${Date.now()}`;
  if (fs.existsSync(filePath)) {
    fs.copyFileSync(filePath, backupPath);
    console.log(`✓ 已备份: ${path.relative(projectRoot, filePath)} -> ${path.relative(projectRoot, backupPath)}`);
    return true;
  }
  return false;
}

// 确保目录存在
function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
    console.log(`✓ 创建目录: ${path.relative(projectRoot, dirPath)}`);
  }
}

// ============================================
// 1. 创建/增强 QuickActions 组件
// ============================================
console.log('\n--- 1. 处理 QuickActions 组件 ---');

const quickActionsPath = path.join(srcRoot, 'components', 'QuickActions', 'QuickActions.tsx');
backupFile(quickActionsPath);

const quickActionsContent = `import { useState } from 'react';
import styles from './QuickActions.module.css';

interface QuickAction {
  id: string;
  name: string;
  icon: string;
  command: string;
  description: string;
}

const quickActions: QuickAction[] = [
  {
    id: 'file_organize',
    name: '文件整理',
    icon: '📁',
    command: '整理当前目录的文件，按文件类型自动归档到不同文件夹',
    description: '按扩展名分类文件'
  },
  {
    id: 'batch_rename',
    name: '批量重命名',
    icon: '✏️',
    command: '批量重命名文件，添加前缀或后缀',
    description: '批量修改文件名'
  },
  {
    id: 'excel_summary',
    name: 'Excel汇总',
    icon: '📊',
    command: '汇总Excel数据，计算平均值、总和、最大最小值',
    description: 'Excel数据统计分析'
  },
  {
    id: 'word_replace',
    name: 'Word替换',
    icon: '📝',
    command: '批量替换Word文档中的指定内容',
    description: '批量修改Word内容'
  },
  {
    id: 'scheduled_task',
    name: '定时任务',
    icon: '⏰',
    command: '',
    description: '功能开发中'
  }
];

interface QuickActionsProps {
  onSendMessage: (message: string) => void;
}

export default function QuickActions({ onSendMessage }: QuickActionsProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const handleActionClick = (action: QuickAction) => {
    if (action.id === 'scheduled_task') {
      alert('定时任务功能正在开发中，敬请期待！');
      return;
    }
    onSendMessage(action.command);
  };

  const displayedActions = isExpanded ? quickActions : quickActions.slice(0, 4);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <span className={styles.title}>快捷技能</span>
        <button
          className={styles.toggleBtn}
          onClick={() => setIsExpanded(!isExpanded)}
        >
          {isExpanded ? '收起' : '更多'}
        </button>
      </div>
      <div className={styles.grid}>
        {displayedActions.map((action) => (
          <button
            key={action.id}
            className={styles.actionBtn}
            onClick={() => handleActionClick(action)}
            title={action.description}
          >
            <span className={styles.icon}>{action.icon}</span>
            <span className={styles.name}>{action.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
`;

fs.writeFileSync(quickActionsPath, quickActionsContent, 'utf8');
console.log(`✓ 创建/更新: ${path.relative(projectRoot, quickActionsPath)}`);

// 创建/更新 CSS 模块
const quickActionsCssPath = path.join(srcRoot, 'components', 'QuickActions', 'QuickActions.module.css');
const quickActionsCss = `.container {
  background: #fff;
  border-radius: 8px;
  padding: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.title {
  font-size: 14px;
  font-weight: 600;
  color: #333;
}

.toggleBtn {
  background: none;
  border: none;
  color: #666;
  font-size: 12px;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 4px;
}

.toggleBtn:hover {
  background: #f0f0f0;
}

.grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}

.actionBtn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 12px 8px;
  background: #f8f9fa;
  border: 1px solid #e9ecef;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.actionBtn:hover {
  background: #e9ecef;
  border-color: #dee2e6;
  transform: translateY(-1px);
}

.icon {
  font-size: 24px;
}

.name {
  font-size: 12px;
  color: #495057;
}
`;

fs.writeFileSync(quickActionsCssPath, quickActionsCss, 'utf8');
console.log(`✓ 创建/更新: ${path.relative(projectRoot, quickActionsCssPath)}`);

// ============================================
// 2. 修改 ChatContext.tsx
// ============================================
console.log('\n--- 2. 修改 ChatContext ---');

const chatContextPath = path.join(srcRoot, 'contexts', 'ChatContext.tsx');
backupFile(chatContextPath);

let chatContextContent = fs.readFileSync(chatContextPath, 'utf8');

// 添加预设指令匹配
const presetCommands = [
  { pattern: /整理.*文件|文件整理|按类型归档/, id: 'file_organize' },
  { pattern: /批量重命名|重命名.*文件/, id: 'batch_rename' },
  { pattern: /excel.*汇总|数据.*统计|平均值|总和/, id: 'excel_summary' },
  { pattern: /word.*替换|文档.*替换/, id: 'word_replace' }
];

// 在 sendMessage 函数开头添加预设指令处理
const originalSendMessage = `const sendMessage = async (content: string) => {`;
const presetHandlingCode = `const sendMessage = async (content: string) => {
    // 检查是否匹配预设技能指令
    for (const preset of presetCommands) {
      if (preset.pattern.test(content)) {
        console.log('匹配到预设技能:', preset.id);
        setIsExecuting(true);
        setCodeMode('execute');
        setCurrentCode(content);
        setShowFilePanel(true);
        try {
          await executeCode(content);
        } finally {
          setIsExecuting(false);
          setCodeMode('edit');
        }
        return;
      }
    }
`;

chatContextContent = chatContextContent.replace(
  originalSendMessage,
  `const presetCommands = ${JSON.stringify(presetCommands, null, 8)};\n\n${originalSendMessage}\n${presetHandlingCode}`
);

// ============================================
// 3. 修改 codeGen.ts 添加提示词模板
// ============================================
console.log('\n--- 3. 修改 codeGen.ts ---');

const codeGenPath = path.join(srcRoot, 'services', 'codeGen.ts');
backupFile(codeGenPath);

// 读取现有 codeGen.ts
let codeGenContent = fs.existsSync(codeGenPath)
  ? fs.readFileSync(codeGenPath, 'utf8')
  : '';

const skillTemplates = `
// ============================================
// 模块5：固定高频技能提示词模板
// ============================================

export const skillTemplates = {
  file_organize: {
    name: '文件整理',
    systemPrompt: \`你是一个文件管理助手。用户会提供一个目录路径，你需要生成 Python 代码来整理该目录下的文件。
规则：
1. 扫描目录中的所有文件
2. 按文件扩展名分类（图片、视频、文档、代码等）
3. 创建分类文件夹并移动文件
4. 输出整理结果报告

示例输出格式：
- 创建文件夹：images, videos, documents, code, others
- 移动文件：file1.jpg -> images/
- 报告：共整理 X 个文件

请只生成可执行的 Python 代码，不要解释。\`,
    filePattern: /整理.*文件|文件整理|按类型归档|归档.*文件/
  },

  batch_rename: {
    name: '批量重命名',
    systemPrompt: \`你是一个文件重命名助手。用户会提供目录路径和重命名规则，你需要生成 Python 代码来批量重命名文件。
支持的操作：
1. 添加前缀（如 "2024_"）
2. 添加后缀（如 "_backup"）
3. 替换文本
4. 序号编号（如 "001_原名"）

请只生成可执行的 Python 代码，不要解释。
代码需要：
- 获取目录路径（可以是相对路径或绝对路径）
- 获取用户指定的前缀/后缀/替换规则
- 遍历文件并重命名
- 输出重命名结果\`,
    filePattern: /批量重命名|重命名.*文件|文件.*重命名/
  },

  excel_summary: {
    name: 'Excel数据汇总',
    systemPrompt: \`你是一个数据分析助手。用户会提供一个或多个 Excel 文件路径，你需要生成 Python 代码来进行数据汇总分析。
支持的统计操作：
1. 计算平均值 (mean)
2. 计算总和 (sum)
3. 计算最大值/最小值 (max/min)
4. 计数 (count)
5. 生成简单的统计报告

请只生成可执行的 Python 代码，不要解释。
使用 pandas 读取 Excel，openpyxl 作为备用。
代码需要：
- 读取 Excel 文件（支持 .xlsx 和 .xls）
- 进行用户要求的统计计算
- 打印结果或保存到新文件\`,
    filePattern: /excel.*汇总|数据.*统计|统计.*数据|平均值|总和|数据分析/
  },

  word_replace: {
    name: 'Word内容替换',
    systemPrompt: \`你是一个文档处理助手。用户会提供 Word 文档路径和要替换的内容，你需要生成 Python 代码来批量替换 Word 文档中的文本。
功能：
1. 读取 Word 文档（.docx）
2. 查找并替换指定文本
3. 保存修改后的文档

请只生成可执行的 Python 代码，不要解释。
使用 python-docx 库。
代码需要：
- 加载 Word 文档
- 遍历所有段落查找目标文本
- 替换文本
- 保存文档\`,
    filePattern: /word.*替换|文档.*替换|替换.*内容/
  }
};

// 根据用户消息匹配技能模板
export function matchSkillTemplate(userMessage: string): string | null {
  const lowerMessage = userMessage.toLowerCase();
  for (const [skillId, template] of Object.entries(skillTemplates)) {
    if (template.filePattern.test(lowerMessage)) {
      return template.systemPrompt;
    }
  }
  return null;
}
`;

if (codeGenContent.includes('export const skillTemplates')) {
  console.log('  skillTemplates 已存在，跳过添加');
} else {
  codeGenContent += '\n' + skillTemplates;
  console.log(`✓ 添加 skillTemplates 到 codeGen.ts`);
}

fs.writeFileSync(codeGenPath, codeGenContent, 'utf8');
console.log(`✓ 更新: ${path.relative(projectRoot, codeGenPath)}`);

// ============================================
// 4. 修改 ChatContext.tsx 集成技能模板
// ============================================
console.log('\n--- 4. 集成技能模板到 ChatContext ---');

// 更新 executeCode 函数来使用技能模板
const executeCodeImport = `import { generateCode } from '../services/codeGen'`;
const skillImport = `import { generateCode, matchSkillTemplate } from '../services/codeGen'`;

if (chatContextContent.includes(executeCodeImport) && !chatContextContent.includes(skillImport)) {
  chatContextContent = chatContextContent.replace(executeCodeImport, skillImport);
  console.log(`✓ 更新 import 语句`);
}

// 在 executeCode 函数中添加技能模板匹配
const originalExecuteCode = `const executeCode = async (userMessage: string) => {`;
const enhancedExecuteCode = `const executeCode = async (userMessage: string) => {
    // 检查是否匹配技能模板
    const skillPrompt = matchSkillTemplate(userMessage);
    if (skillPrompt) {
      console.log('使用技能模板增强提示词');
      const enhancedMessage = skillPrompt + '\\n\\n用户需求：' + userMessage;
      const generatedCode = await generateCode(enhancedMessage);
      // ...
`;

chatContextContent = chatContextContent.replace(originalExecuteCode, enhancedExecuteCode);

fs.writeFileSync(chatContextPath, chatContextContent, 'utf8');
console.log(`✓ 更新: ${path.relative(projectRoot, chatContextPath)}`);

// ============================================
// 5. 在 App.tsx 中添加 QuickActions 组件
// ============================================
console.log('\n--- 5. 修改 App.tsx 集成 QuickActions ---');

const appPath = path.join(srcRoot, 'App.tsx');
backupFile(appPath);

let appContent = fs.readFileSync(appPath, 'utf8');

// 添加 import
const quickActionsImport = `import QuickActions from './components/QuickActions/QuickActions';`;
if (!appContent.includes(quickActionsImport)) {
  // 找到最后一个 import 语句，在它后面添加
  const lastImportMatch = appContent.match(/^import .+$/mg);
  if (lastImportMatch) {
    const lastImport = lastImportMatch[lastImportMatch.length - 1];
    appContent = appContent.replace(lastImport, lastImport + '\n' + quickActionsImport);
    console.log(`✓ 添加 QuickActions import`);
  }
}

// 添加 QuickActions 组件（需要在某个合理位置）
const quickActionsComponent = `<QuickActions onSendMessage={handleSendMessage} />`;
if (!appContent.includes('<QuickActions')) {
  // 找到 Chat 组件附近添加
  const chatComponentMatch = appContent.match(/<Chat[\s\S]*?\/>/);
  if (chatComponentMatch) {
    appContent = appContent.replace(
      chatComponentMatch[0],
      chatComponentMatch[0] + '\n      ' + quickActionsComponent
    );
    console.log(`✓ 添加 QuickActions 组件到 App`);
  }
}

fs.writeFileSync(appPath, appContent, 'utf8');
console.log(`✓ 更新: ${path.relative(projectRoot, appPath)}`);

// ============================================
// 完成
// ============================================
console.log('\n=== 模块5安装完成！ ===');
console.log('功能列表：');
console.log('  📁 文件整理 - 按类型归档文件');
console.log('  ✏️  批量重命名 - 批量修改文件名');
console.log('  📊 Excel汇总 - 统计数据');
console.log('  📝 Word替换 - 批量替换文档内容');
console.log('  ⏰ 定时任务 - 功能开发中');
console.log('\n请重新编译前端：npm run build');
