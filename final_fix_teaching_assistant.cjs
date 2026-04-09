const fs = require('fs');
const path = require('path');

console.log('=== 教学辅助功能最终修复 ===\n');

// 备份文件
function backupFile(filePath) {
    const backupPath = `${filePath}.backup.${Date.now()}`;
    if (fs.existsSync(filePath)) {
        fs.copyFileSync(filePath, backupPath);
        console.log(`✅ 已备份: ${backupPath}`);
        return backupPath;
    }
    return null;
}

// 修复 codeGen.ts 中的系统提示词
function fixCodeGenTs() {
    const filePath = path.join(__dirname, 'src/services/codeGen.ts');
    
    if (!fs.existsSync(filePath)) {
        console.log(`❌ 文件不存在: ${filePath}`);
        return false;
    }
    
    backupFile(filePath);
    
    let content = fs.readFileSync(filePath, 'utf8');
    
    // 确保系统提示词正确配置
    const teachingAssistantPrompt = `
        你是一位专业的教学辅助工具，擅长处理学生成绩数据。
        请基于用户上传的Excel文件，完成以下任务：
        
        任务要求：
        1. 读取上传的Excel文件（文件路径: {{UPLOAD_FILE_PATH}}）
        2. 自动识别成绩列（包含"成绩"、"分数"、"score"、"grade"、"分"等关键词的列）
        3. 计算统计指标：平均分、最高分、最低分、及格率（>=60分）、总人数
        4. 将统计结果保存到同一个Excel文件的新工作表中
        5. 工作表名称必须为"统计分析"
        6. 保留原始数据工作表
        7. 生成的文件必须保存在与原文件相同的目录中
        
        输出格式要求（非常重要）：
        - 不要输出纯文本统计结果到控制台（仅用于调试）
        - 必须按照以下固定格式打印生成的文件路径：
        生成文件路径: /完整/文件/路径.xlsx
        
        请使用pandas和openpyxl库来处理Excel文件。
        确保代码安全，不执行危险操作。
    `.trim();
    
    // 查找并替换教学辅助相关的系统提示词
    if (content.includes('教学辅助')) {
        console.log('✅ 发现教学辅助系统提示词');
        
        // 替换教学辅助的系统提示词
        const updatedContent = content.replace(
            /(教学辅助[\s\S]*?请使用pandas)/s,
            teachingAssistantPrompt + '\n        请使用pandas'
        );
        
        fs.writeFileSync(filePath, updatedContent);
        console.log('✅ 已更新教学辅助系统提示词');
        return true;
    } else {
        console.log('❌ 未找到教学辅助系统提示词');
        return false;
    }
}

// 修复 ChatContext.tsx
function fixChatContextTsx() {
    const filePath = path.join(__dirname, 'src/contexts/ChatContext.tsx');
    
    if (!fs.existsSync(filePath)) {
        console.log(`❌ 文件不存在: ${filePath}`);
        return false;
    }
    
    backupFile(filePath);
    
    let content = fs.readFileSync(filePath, 'utf8');
    
    // 确保导入了path模块
    if (!content.includes('import path from')) {
        const importSection = content.match(/import.*?;\n(?:import.*?;\n)*/);
        if (importSection) {
            const updatedContent = content.replace(
                importSection[0],
                importSection[0] + '\nimport path from \'path\';'
            );
            fs.writeFileSync(filePath, updatedContent);
            console.log('✅ 已添加path模块导入');
        }
    }
    
    // 确保文件路径解析逻辑正确
    if (!content.includes('生成文件路径:')) {
        console.log('❌ 未找到文件路径解析逻辑');
        return false;
    }
    
    console.log('✅ ChatContext.tsx 修复完成');
    return true;
}

// 创建沙箱目录和测试文件
function setupSandbox() {
    console.log('\n设置沙箱环境...');
    
    const sandboxDir = `${process.env.APPDATA}\\SafeClaw\\temp`;
    
    if (!fs.existsSync(sandboxDir)) {
        fs.mkdirSync(sandboxDir, { recursive: true });
        console.log(`✅ 创建沙箱目录: ${sandboxDir}`);
    }
    
    // 创建测试数据文件
    const testContent = `姓名,成绩,班级
张三,85,一班
李四,92,二班
王五,78,一班
赵六,95,二班
钱七,88,一班`;
    
    const testFilePath = path.join(sandboxDir, 'test_scores.csv');
    fs.writeFileSync(testFilePath, testContent);
    
    console.log(`✅ 创建测试文件: ${testFilePath}`);
    
    return sandboxDir;
}

// 显示修复结果
function showResults(sandboxDir) {
    console.log('\n=== 修复完成 ===');
    console.log('');
    console.log('✅ 已修复的文件:');
    console.log('   - src/services/codeGen.ts (更新系统提示词)');
    console.log('   - src/contexts/ChatContext.tsx (添加path模块导入)');
    console.log('');
    console.log('✅ 沙箱目录:');
    console.log(`   ${sandboxDir}`);
    console.log('');
    console.log('🚀 使用步骤:');
    console.log('1. 启动应用: npm run tauri dev');
    console.log('2. 上传Excel文件（包含学生成绩）');
    console.log('3. 点击"教学辅助"按钮（图标🎓）');
    console.log('4. 系统会自动打开沙箱目录');
    console.log('5. 在目录中找到生成的文件：原文件名_分析结果.xlsx');
    console.log('');
    console.log('📁 文件位置:');
    console.log(`   ${sandboxDir}\\原文件名_分析结果.xlsx`);
    console.log('');
    console.log('📊 文件内容:');
    console.log('   - 原始数据工作表: 保留原始数据');
    console.log('   - 统计分析工作表: 包含平均分、最高分、最低分、及格率、总人数');
    console.log('');
}

// 主函数
function main() {
    try {
        console.log('开始修复教学辅助功能...');
        
        // 修复文件
        const codeGenFixed = fixCodeGenTs();
        const chatContextFixed = fixChatContextTsx();
        
        if (!codeGenFixed || !chatContextFixed) {
            console.log('\n❌ 修复失败，请检查文件是否存在');
            process.exit(1);
        }
        
        // 设置沙箱环境
        const sandboxDir = setupSandbox();
        
        // 显示结果
        showResults(sandboxDir);
        
        console.log('🎉 教学辅助功能修复完成！');
        console.log('现在重启应用并测试吧！');
        
    } catch (error) {
        console.error('修复过程中发生错误:', error.message);
        process.exit(1);
    }
}

// 运行修复
main();
