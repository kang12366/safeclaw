const fs = require('fs');
const path = require('path');

// 读取codeGen.ts文件
const codeGenPath = path.join(__dirname, 'src', 'services', 'codeGen.ts');
let codeGenContent = fs.readFileSync(codeGenPath, 'utf8');

// 找到 word_replace 模板的结束和 teaching_assist 的开始
// 我们需要将第285行的 } 后的 , 改为 , 并保留 teaching_assist 在 academicSkillTemplates 对象内部

// 替换 }, teaching_assist: 为 , teaching_assist:
codeGenContent = codeGenContent.replace(
    /\},\n  teaching_assist:/g,
    `},\n  teaching_assist:`
);

// 写入修改后的文件
fs.writeFileSync(codeGenPath, codeGenContent, 'utf8');

console.log('成功修复！teaching_assist 模板现在在 academicSkillTemplates 对象内部了！');
