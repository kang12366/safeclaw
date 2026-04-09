const fs = require('fs');
const path = require('path');

console.log('=== SafeClaw 模块5错误修复 ===\n');

const projectRoot = path.join(__dirname);
const srcRoot = path.join(projectRoot, 'src');
const capabilitiesPath = path.join(projectRoot, 'src-tauri', 'capabilities', 'default.json');

// 备份文件函数
function backupFile(filePath) {
  if (!fs.existsSync(filePath)) {
    console.log(`  ✗ 文件不存在，跳过: ${path.relative(projectRoot, filePath)}`);
    return false;
  }
  const backupPath = `${filePath}.backup.${Date.now()}`;
  fs.copyFileSync(filePath, backupPath);
  console.log(`✓ 已备份: ${path.relative(projectRoot, filePath)}`);
  return true;
}

// ============================================
// 1. 修复 QuickActions.tsx
// ============================================
console.log('\n--- 1. 修复 QuickActions 组件 ---');

const quickActionsPath = path.join(srcRoot, 'components', 'QuickActions', 'QuickActions.tsx');

if (fs.existsSync(quickActionsPath)) {
  backupFile(quickActionsPath);

  let content = fs.readFileSync(quickActionsPath, 'utf8');

  // 检查是否正确导入了 useChat
  const hasUseChatImport = content.includes("import { useChat }") || content.includes("import {useChat}");
  const hasSendMessageImport = content.includes("sendMessage");

  // 检查是否从 props 获取 sendMessage
  const hasPropsSendMessage = content.includes("props.onSendMessage") || content.includes("onSendMessage:");

  console.log(`  检查导入状态:`);
  console.log(`    - useChat 导入: ${hasUseChatImport ? '✓' : '✗'}`);
  console.log(`    - sendMessage 导入: ${hasSendMessageImport ? '✓' : '✗'}`);
  console.log(`    - props.onSendMessage: ${hasPropsSendMessage ? '✓' : '✗'}`);

  // 修复方案：使用 useChat hook 获取 sendMessage
  const newContent = `import { useState } from 'react';
import { useChat } from '../../contexts/ChatContext';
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

export default function QuickActions() {
  const { sendMessage } = useChat();
  const [isExpanded, setIsExpanded] = useState(false);

  const handleActionClick = (action: QuickAction) => {
    if (action.id === 'scheduled_task') {
      alert('定时任务功能正在开发中，敬请期待！');
      return;
    }
    if (sendMessage) {
      sendMessage(action.command);
    } else {
      console.error('sendMessage 不可用');
    }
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

  fs.writeFileSync(quickActionsPath, newContent, 'utf8');
  console.log(`✓ 修复并更新: ${path.relative(projectRoot, quickActionsPath)}`);
  console.log(`  - 使用 useChat hook 获取 sendMessage`);
  console.log(`  - 移除了 props.onSendMessage 方式`);
} else {
  console.log(`  ✗ QuickActions.tsx 不存在，跳过`);
}

// ============================================
// 2. 修复 App.tsx（移除 QuickActions 的 props 传递）
// ============================================
console.log('\n--- 2. 检查 App.tsx ---');

const appPath = path.join(srcRoot, 'App.tsx');

if (fs.existsSync(appPath)) {
  backupFile(appPath);

  let content = fs.readFileSync(appPath, 'utf8');

  // 移除 QuickActions 的 onSendMessage={handleSendMessage} 传递
  if (content.includes('<QuickActions onSendMessage=')) {
    content = content.replace(/<QuickActions onSendMessage=\{[^}]+\}\s*\/>/g, '<QuickActions />');
    console.log(`✓ 移除 QuickActions 的 onSendMessage prop`);
  }

  // 确保有 QuickActions 导入
  if (!content.includes("import QuickActions")) {
    // 找到最后一个 import，在其后添加
    const lastImportMatch = content.match(/^import .+$/mg);
    if (lastImportMatch) {
      const lastImport = lastImportMatch[lastImportMatch.length - 1];
      content = content.replace(lastImport, lastImport + '\nimport QuickActions from \'./components/QuickActions/QuickActions\';');
      console.log(`✓ 添加 QuickActions import`);
    }
  }

  // 确保有 QuickActions 组件使用
  if (!content.includes('<QuickActions />') && !content.includes('<QuickActions>')) {
    // 在 Chat 组件后添加
    const chatMatch = content.match(/<Chat[\s\S]*?\/>/);
    if (chatMatch) {
      content = content.replace(chatMatch[0], chatMatch[0] + '\n      <QuickActions />');
      console.log(`✓ 添加 QuickActions 组件`);
    }
  }

  fs.writeFileSync(appPath, content, 'utf8');
  console.log(`✓ 更新: ${path.relative(projectRoot, appPath)}`);
} else {
  console.log(`  ✗ App.tsx 不存在，跳过`);
}

// ============================================
// 3. 添加 Tauri dialog 权限
// ============================================
console.log('\n--- 3. 添加 Tauri dialog 权限 ---');

if (fs.existsSync(capabilitiesPath)) {
  backupFile(capabilitiesPath);

  let content = fs.readFileSync(capabilitiesPath, 'utf8');
  const capabilities = JSON.parse(content);

  console.log(`  当前权限列表: ${JSON.stringify(capabilities.permissions)}`);

  // 检查是否已有 dialog:allow-message
  const hasDialogMessage = capabilities.permissions.some(p =>
    p === 'dialog:allow-message' || (typeof p === 'object' && p.identifier === 'dialog:allow-message')
  );

  if (!hasDialogMessage) {
    // 添加 dialog:allow-message
    capabilities.permissions.push('dialog:allow-message');
    console.log(`✓ 添加 dialog:allow-message 权限`);
  } else {
    console.log(`  dialog:allow-message 权限已存在，跳过`);
  }

  // 检查并添加其他常用 dialog 权限
  const dialogPermissions = [
    'dialog:allow-ask',
    'dialog:allow-confirm',
    'dialog:allow-message',
    'dialog:allow-open'
  ];

  for (const perm of dialogPermissions) {
    const hasPerm = capabilities.permissions.some(p =>
      p === perm || (typeof p === 'object' && p.identifier === perm)
    );
    if (!hasPerm) {
      capabilities.permissions.push(perm);
      console.log(`✓ 添加 ${perm} 权限`);
    }
  }

  fs.writeFileSync(capabilitiesPath, JSON.stringify(capabilities, null, 2), 'utf8');
  console.log(`✓ 更新: ${path.relative(projectRoot, capabilitiesPath)}`);
} else {
  console.log(`  ✗ capabilities/default.json 不存在: ${capabilitiesPath}`);
}

// ============================================
// 完成
// ============================================
console.log('\n=== 修复完成！ ===');
console.log('请重新编译并启动应用：');
console.log('  1. npm run build');
console.log('  2. cargo build');
console.log('  3. cargo run');
