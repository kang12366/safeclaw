const fs = require('fs');
const path = require('path');

// 读取codeGen.ts文件
const codeGenPath = path.join(__dirname, 'src', 'services', 'codeGen.ts');
let codeGenContent = fs.readFileSync(codeGenPath, 'utf8');

// 在 excel_summary 之前添加 export const academicSkillTemplates = {
codeGenContent = codeGenContent.replace(
    /  excel_summary:\s*\{/,
    `export const academicSkillTemplates = {\n  excel_summary: {`
);

// 写入修改后的文件
fs.writeFileSync(codeGenPath, codeGenContent, 'utf8');

console.log('成功修复！');
console.log('- 在 excel_summary 之前添加了 export const academicSkillTemplates = {');
console.log('- teaching_assist 现在在 academicSkillTemplates 对象内部了');
