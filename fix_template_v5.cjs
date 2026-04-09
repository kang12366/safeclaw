const fs = require('fs');
const path = require('path');

// 读取codeGen.ts文件
const codeGenPath = path.join(__dirname, 'src', 'services', 'codeGen.ts');
let codeGenContent = fs.readFileSync(codeGenPath, 'utf8');

// 找到 word_replace 模板的结束（};teaching_assist）
// 我们需要将这个 }; 改为 , 让 academicSkillTemplates 对象继续

// 替换 };teaching_assist: 为 ,teaching_assist:
codeGenContent = codeGenContent.replace(
    /\};teaching_assist:\s*\{/,
    `,\n  teaching_assist: {`
);

// 写入修改后的文件
fs.writeFileSync(codeGenPath, codeGenContent, 'utf8');

console.log('成功修复！teaching_assist 模板现在在 academicSkillTemplates 对象内部！');
console.log('现在 academicSkillTemplates 对象应该包含：');
console.log('1. excel_summary');
console.log('2. word_replace');
console.log('3. teaching_assist (最后)');
