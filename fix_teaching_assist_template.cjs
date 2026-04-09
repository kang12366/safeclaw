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
  
  // 1. 增强 matchAcademicSkillTemplate 函数
  // 修改 teaching_assist 模板的 filePattern，增加更多教学相关关键词
  content = content.replace(
    /filePattern: \/教学辅助|分析成绩|统计成绩|成绩分析|成绩统计|成绩数据|生成图表|统计指标\//,
    'filePattern: /教学辅助|分析成绩|统计成绩|成绩分析|成绩统计|成绩数据|生成图表|统计指标|平均分|最高分|最低分|及格率|成绩分布|科目统计|学生统计/'
  );
  
  // 2. 修改 generateCode 方法，增加 files 参数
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
            .replace(/\{file_path\}/g, filePath ? "'" + filePath.replace(/\\/g, "\\\\") + "'" : '沙箱临时目录中的Excel文件')
            .replace(/\{file_name\}/g, fileName || 'Excel文件');
        }
        
        // 构建文件信息字符串
        let fileInfo = '';
        if (files.length > 0) {
            fileInfo = '用户已上传文件：' + files.map(file => file.name).join('、') + '，请使用这些文件进行操作\n\n';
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
        
        const systemPrompt = finalPrompt || '你是一个安全的Python代码生成助手。请生成符合以下严格安全规则的Python代码：\n\n安全规则（必须严格遵守）：\n1. 只能使用白名单库：os, os.path, shutil, docx, openpyxl, PIL, pdfplumber, csv, json, math, re, datetime\n2. 禁止使用任何系统命令、网络请求、危险函数（如eval, exec, compile, subprocess, os.system）\n3. 所有文件操作必须使用相对路径（如 ./test.txt），工作目录为沙箱临时目录\n4. 允许文件读写操作（open, write, read, close 等），但仅限于临时目录\n5. 代码必须是自包含的，不需要额外的依赖\n6. 返回的代码必须是完整的、可执行的\n\n' + fileInfo + '用户需求：\n' + prompt + '\n\n输出要求：\n- 只返回Python代码，不要包含任何解释或额外文本\n- 代码必须严格遵循上述安全规则\n- 对于文件操作，使用相对路径（如 ./test.txt）\n- 处理文件时要进行适当的错误处理';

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
  
  // 修改调用 codeGenService.generateCode 的地方，传入 selectedFiles
  const updatedGenerateCodeCall = `          const code = await codeGenService.generateCode(fullContent, selectedFiles, fileContents, uploadFilePath, uploadFileName);`;
  
  // 替换调用
  content = content.replace(/          const code = await codeGenService\.generateCode\(fullContent, fileContents, uploadFilePath, uploadFileName\);/, updatedGenerateCodeCall);
  
  // 写入修改后的内容
  fs.writeFileSync(chatContextPath, content, 'utf8');
  console.log('✅ 已修复 ChatContext.tsx 文件');
}

// 主函数
function main() {
  console.log('🚀 开始修复教学辅助功能...');
  
  try {
    // 修复 codeGen.ts
    fixCodeGen();
    
    // 修复 ChatContext.tsx
    fixChatContext();
    
    console.log('\n🎉 修复完成！');
    console.log('\n修复内容：');
    console.log('1. 增强了 matchAcademicSkillTemplate 函数，增加了更多教学相关关键词');
    console.log('2. 修改了 generateCode 方法，增加了 files 参数，并在提示词中包含文件信息');
    console.log('3. 修改了 ChatContext.tsx 中调用 generateCode 的地方，传入 selectedFiles');
    console.log('\n请重启应用，上传 Excel 文件并发送教学辅助指令，测试修复效果。');
  } catch (error) {
    console.error('❌ 修复失败:', error);
  }
}

// 运行主函数
main();
