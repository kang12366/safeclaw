const fs = require('fs');
const path = require('path');

// 读取codeGen.ts文件
const codeGenPath = path.join(__dirname, 'src', 'services', 'codeGen.ts');
let codeGenContent = fs.readFileSync(codeGenPath, 'utf8');

// 提取 teaching_assist 模板
const teachingAssistMatch = codeGenContent.match(/teaching_assist:\s*\{[\s\S]*?filePattern:\s*\/[^/]+\/,[\s\S]*?\};[\s\S]*?\};/);

if (!teachingAssistMatch) {
    console.log('错误：未找到 teaching_assist 模板！');
    process.exit(1);
}

const teachingAssistTemplate = teachingAssistMatch[0];
console.log('找到 teaching_assist 模板，长度:', teachingAssistTemplate.length);

// 移除原有的 teaching_assist 模板
codeGenContent = codeGenContent.replace(teachingAssistTemplate, '');

// 在 excel_summary 之前插入 teaching_assist 模板
codeGenContent = codeGenContent.replace(
    /export const academicSkillTemplates = \{/,
    `export const academicSkillTemplates = {\n  ${teachingAssistTemplate},\n`
);

// 写入修改后的文件
fs.writeFileSync(codeGenPath, codeGenContent, 'utf8');

console.log('成功将 teaching_assist 模板移到 academicSkillTemplates 最前面！');
console.log('现在模板顺序应该是：');
console.log('1. teaching_assist (最优先匹配)');
console.log('2. excel_summary');
console.log('3. word_replace');
console.log('...');
