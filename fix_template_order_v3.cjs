const fs = require('fs');
const path = require('path');

// 读取codeGen.ts文件
const codeGenPath = path.join(__dirname, 'src', 'services', 'codeGen.ts');
let codeGenContent = fs.readFileSync(codeGenPath, 'utf8');

// 查找 teaching_assist 的位置
const teachingAssistIndex = codeGenContent.indexOf('teaching_assist: {');
if (teachingAssistIndex === -1) {
    console.log('错误：未找到 teaching_assist 模板！');
    process.exit(1);
}

console.log('找到 teaching_assist 模板于位置:', teachingAssistIndex);

// 提取从 teaching_assist 到 academicSkillTemplates 结束的部分
// 我们需要找到 teaching_assist 块的结束位置
// teaching_assist 块以 }; 和 }; 结束（在 export const academicSkillTemplates = { ... } 结构中）

// 找到 teaching_assist 开始位置
const startIndex = teachingAssistIndex;

// 找到 export const academicSkillTemplates 结束的位置（最后一个 };）
const exportEndMarker = '\n};\n\n// 学术技能模板匹配函数';
const exportEndIndex = codeGenContent.indexOf(exportEndMarker);

if (exportEndIndex === -1) {
    console.log('错误：未找到 academicSkillTemplates 结束位置！');
    process.exit(1);
}

// teaching_assist 模板的结束位置（最后一个 }; 之前）
const endIndex = codeGenContent.lastIndexOf('};', exportEndIndex);

// 提取 teaching_assist 模板
const teachingAssistTemplate = codeGenContent.substring(startIndex, endIndex + 2);
console.log('提取的模板长度:', teachingAssistTemplate.length);
console.log('模板前100字符:', teachingAssistTemplate.substring(0, 100));

// 移除原有的 teaching_assist 模板
codeGenContent = codeGenContent.replace(teachingAssistTemplate, '');

// 在 academicSkillTemplates 对象的最前面插入 teaching_assist 模板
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
