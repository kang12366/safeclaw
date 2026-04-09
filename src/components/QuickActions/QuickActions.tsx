import { useState } from 'react';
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
  },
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
    command: '请分析这个Excel成绩文件，计算每个学生的总分，统计各科平均分、最高分、最低分，生成成绩分布图表，保存到 成绩分析报告.xlsx',
    description: '作业统计成绩分析'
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
      sendMessage('/exec ' + action.command);
    } else {
      console.error('sendMessage 不可用');
    }
  };

  const displayedActions = quickActions;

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
