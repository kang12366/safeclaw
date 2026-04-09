const fs = require('fs');
const path = require('path');

// 读取codeGen.ts文件
const codeGenPath = path.join(__dirname, 'src', 'services', 'codeGen.ts');
let codeGenContent = fs.readFileSync(codeGenPath, 'utf8');

// 修改 matchAcademicSkillTemplate 函数，让 teaching_assist 优先匹配
// 现在的逻辑是遍历所有模板并返回第一个匹配的，所以我们需要确保 teaching_assist 在列表的最前面

// 先删除 teaching_assist 模板
const teachingAssistMatch = codeGenContent.match(/teaching_assist:\s*\{[\s\S]*?filePattern:\s*\/[^/]+\/,[\s\S]*?\};[\s\S]*?\};/);
if (!teachingAssistMatch) {
    console.log('未找到 teaching_assist 模板！');
    process.exit(1);
}

const teachingAssistTemplate = teachingAssistMatch[0];

// 移除 teaching_assist 模板
codeGenContent = codeGenContent.replace(teaching_assistTemplate, '');

// 在 academicSkillTemplates 对象的最前面插入 teaching_assist 模板
codeGenContent = codeGenContent.replace(
    /export const academicSkillTemplates = \{/,
    `export const academicSkillTemplates = {\n  ${teachingAssistTemplate},`
);

// 写入修改后的文件
fs.writeFileSync(codeGenPath, codeGenContent, 'utf8');

console.log('模板顺序已修复！');
console.log('teaching_assist 模板已移到 academicSkillTemplates 的最前面，确保优先匹配！');
