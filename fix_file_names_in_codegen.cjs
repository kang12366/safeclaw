const fs = require('fs');
const path = require('path');

function backupFile(filePath) {
  const backupPath = filePath + '.backup3';
  if (fs.existsSync(filePath)) {
    fs.copyFileSync(filePath, backupPath);
    console.log('已备份文件: ' + filePath + ' -> ' + backupPath);
  }
}

function fixCodeGen() {
  const codeGenPath = path.join(__dirname, 'src', 'services', 'codeGen.ts');
  backupFile(codeGenPath);

  let content = fs.readFileSync(codeGenPath, 'utf8');

  // 修改 generateCode 方法，增强文件信息传递
  const oldGenerateCode = `    async generateCode(prompt: string, files: { name: string; content: string; path?: string }[] = [], fileContents: string = '', filePath: string = '', fileName: string = ''): Promise<string> {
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
            const fileNames = files.map(file => file.name).join(', ');
            fileInfo = '用户上传了以下文件: ' + fileNames + '。请使用这些文件名进行操作。\\n\\n';
        } else if (fileContents) {
            fileInfo = '用户上传的文件内容:\\n' + fileContents + '\\n\\n';
        }`;

  const newGenerateCode = `    async generateCode(prompt: string, files: { name: string; content: string; path?: string }[] = [], fileContents: string = '', filePath: string = '', fileName: string = ''): Promise<string> {
        const academicPrompt = matchAcademicSkillTemplate(prompt, files);
        const skillPrompt = this.matchSkillTemplate(prompt);
        
        let finalPrompt = academicPrompt || skillPrompt;
        if (academicPrompt) {
          finalPrompt = academicPrompt
            .replace(/\\{file_path\\}/g, filePath || './data.xlsx')
            .replace(/\\{file_name\\}/g, fileName || 'data.xlsx');
        }
        
        let fileInfo = '';
        if (files.length > 0) {
            const fileNames = files.map(file => file.name).join(', ');
            fileInfo = '用户上传了以下文件: [' + fileNames + ']。你必须使用这些文件名（不带路径）来读取文件，不要使用任何占位符如 file1.xlsx。\\n\\n';
        } else if (fileContents) {
            fileInfo = '用户上传的文件内容:\\n' + fileContents + '\\n\\n';
        }`;

  content = content.replace(oldGenerateCode, newGenerateCode);

  // 修改 matchAcademicSkillTemplate 函数，增加 files 参数
  const oldMatchFunc = `export function matchAcademicSkillTemplate(userMessage: string): string | null {`;
  const newMatchFunc = `export function matchAcademicSkillTemplate(userMessage: string, files: { name: string; content: string; path?: string }[] = []): string | null {`;

  content = content.replace(oldMatchFunc, newMatchFunc);

  // 在 matchAcademicSkillTemplate 函数开头添加文件信息处理
  const oldFuncBody = `export function matchAcademicSkillTemplate(userMessage: string, files: { name: string; content: string; path?: string }[] = []): string | null {
  const lowerMessage = userMessage.toLowerCase();`;

  const newFuncBody = `export function matchAcademicSkillTemplate(userMessage: string, files: { name: string; content: string; path?: string }[] = []): string | null {
  // 如果用户上传了文件，将文件名信息添加到消息中
  let enhancedMessage = userMessage;
  if (files.length > 0) {
    const fileNames = files.map(f => f.name).join(', ');
    enhancedMessage = userMessage + ' [文件: ' + fileNames + ']';
  }
  
  const lowerMessage = enhancedMessage.toLowerCase();`;

  content = content.replace(oldFuncBody, newFuncBody);

  fs.writeFileSync(codeGenPath, content, 'utf8');
  console.log('已修复 codeGen.ts');
}

function fixChatContext() {
  const chatContextPath = path.join(__dirname, 'src', 'contexts', 'ChatContext.tsx');
  backupFile(chatContextPath);

  let content = fs.readFileSync(chatContextPath, 'utf8');

  // 确保调用 generateCode 时传入 selectedFiles
  const oldCall = `const code = await codeGenService.generateCode(fullContent, selectedFiles, fileContents, uploadFilePath, uploadFileName);`;
  const newCall = `const code = await codeGenService.generateCode(fullContent, selectedFiles, fileContents, uploadFilePath || selectedFiles[0]?.content || '', uploadFileName || selectedFiles[0]?.name || '');`;

  if (content.includes(oldCall)) {
    content = content.replace(oldCall, newCall);
    console.log('已修复 ChatContext.tsx: 传递 selectedFiles');
  } else {
    console.log('ChatContext.tsx: 未找到需要修改的代码');
  }

  fs.writeFileSync(chatContextPath, content, 'utf8');
}

function fixQuickActions() {
  const quickActionsPath = path.join(__dirname, 'src', 'components', 'QuickActions', 'QuickActions.tsx');
  backupFile(quickActionsPath);

  let content = fs.readFileSync(quickActionsPath, 'utf8');

  // 确保教学辅助按钮发送包含关键词的消息
  const oldCommand = `command: '请分析这个成绩文件，生成总分、单科分析和成绩分布图表',`;
  const newCommand = `command: '请分析这个Excel成绩文件，计算每个学生的总分，统计各科平均分、最高分、最低分，生成成绩分布图表，保存到 成绩分析报告.xlsx',`;

  if (content.includes(oldCommand)) {
    content = content.replace(oldCommand, newCommand);
    console.log('已修复 QuickActions.tsx: 优化教学辅助按钮指令');
  } else {
    console.log('QuickActions.tsx: 未找到需要修改的代码');
  }

  fs.writeFileSync(quickActionsPath, content, 'utf8');
}

function main() {
  console.log('开始修复文件路径传递问题...');
  console.log('');

  try {
    fixCodeGen();
    fixChatContext();
    fixQuickActions();

    console.log('');
    console.log('修复完成！');
    console.log('');
    console.log('修复内容：');
    console.log('1. codeGen.ts: 增强文件信息传递，明确告知模型使用实际文件名');
    console.log('2. ChatContext.tsx: 确保传递 selectedFiles 到 generateCode');
    console.log('3. QuickActions.tsx: 优化教学辅助按钮指令，包含更多关键词');
    console.log('');
    console.log('请重启应用进行测试。');
  } catch (error) {
    console.error('修复失败:', error);
  }
}

main();
