const fs = require('fs');
const path = require('path');

const codeGenPath = path.join(__dirname, 'src', 'services', 'codeGen.ts');

let content = fs.readFileSync(codeGenPath, 'utf8');

// 替换 generateCode 方法
const oldMethod = `    async generateCode(prompt: string, files: { name: string; content: string; path?: string }[] = [], fileContents: string = '', filePath: string = '', fileName: string = ''): Promise<string> {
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
        }
        
        const systemPrompt = finalPrompt || '你是一个安全的 Python 代码生成助手。请生成符合以下严格安全规则的 Python 代码。\\n\\n安全规则:\\n1. 只能使用白名单库\\n2. 禁止使用任何系统命令、网络请求\\n3. 所有文件操作必须使用相对路径\\n\\n' + fileInfo + '用户需求:\\n' + prompt + '\\n\\n输出要求：只返回 Python 代码';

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

const newMethod = `    async generateCode(prompt: string, files: { name: string; content: string; path?: string }[] = [], fileContents: string = '', filePath: string = '', fileName: string = ''): Promise<string> {
        const academicPrompt = matchAcademicSkillTemplate(prompt, files);
        const skillPrompt = this.matchSkillTemplate(prompt);
        
        // 如果是教学辅助请求且有文件，直接使用内置模板（避免 AI 调用失败）
        const isTeachingRequest = prompt.includes('教学辅助') || prompt.includes('成绩') || prompt.includes('统计');
        const hasExcelFile = files.length > 0 && (files[0].name.endsWith('.xlsx') || files[0].name.endsWith('.xls'));
        
        if (isTeachingRequest && hasExcelFile && files.length > 0) {
            console.log('检测到教学辅助请求，使用内置模板');
            return this.generateTeachingAssistCode(files[0].name);
        }
        
        let finalPrompt = academicPrompt || skillPrompt;
        if (academicPrompt) {
          finalPrompt = academicPrompt
            .replace(/\\{file_path\\}/g, filePath || './data.xlsx')
            .replace(/\\{file_name\\}/g, fileName || 'data.xlsx');
        }
        
        let fileInfo = '';
        if (files.length > 0) {
            const fileNames = files.map(file => file.name).join(', ');
            fileInfo = '用户上传了以下文件：[' + fileNames + ']。你必须使用这些文件名（不带路径）来读取文件，不要使用任何占位符如 file1.xlsx。\\n\\n';
        } else if (fileContents) {
            fileInfo = '用户上传的文件内容:\\n' + fileContents + '\\n\\n';
        }
        
        const systemPrompt = finalPrompt || '你是一个安全的 Python 代码生成助手。请生成符合以下严格安全规则的 Python 代码。\\n\\n安全规则:\\n1. 只能使用白名单库\\n2. 禁止使用任何系统命令、网络请求\\n3. 所有文件操作必须使用相对路径\\n\\n' + fileInfo + '用户需求:\\n' + prompt + '\\n\\n输出要求：只返回 Python 代码';

        const messages: Message[] = [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: prompt }
        ];

        try {
            const code = await llmService.chat(messages);
            return this.extractCode(code);
        } catch (error) {
            console.error('代码生成失败:', error);
            // 如果是教学辅助请求，使用内置模板作为后备
            if (isTeachingRequest && hasExcelFile && files.length > 0) {
                console.log('AI 调用失败，使用内置模板作为后备');
                return this.generateTeachingAssistCode(files[0].name);
            }
            throw error;
        }
    }`;

content = content.replace(oldMethod, newMethod);

fs.writeFileSync(codeGenPath, content, 'utf8');
console.log('✅ 已修改 generateCode 方法：添加内置模板支持');
console.log('修复完成！');
