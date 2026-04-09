// 消息类型定义
export interface Message {
  id: string;
  type: 'user' | 'assistant' | 'file';
  content: string;
  timestamp: Date;
  fileInfo?: FileInfo;
}

// 文件信息类型定义
export interface FileInfo {
  name: string;
  size: number;
  type: string;
  path: string;
  content?: string;
}

// 会话类型定义
export interface Conversation {
  id: string;
  title: string;
  lastMessage: string;
  timestamp: Date;
}

// 进度条属性类型
export interface ProgressBarProps {
  progress: number; // 0-100
  height?: number;
  color?: string;
}

// 快捷按钮类型
export interface QuickAction {
  id: string;
  label: string;
  description: string;
  icon?: string;
}

// 图片描述接口
export interface ImageDescription {
  fileId: string;
  description: string;
  timestamp: number;
}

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
