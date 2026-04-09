const fs = require('fs');
const path = require('path');

// 读取codeGen.ts文件
const codeGenPath = path.join(__dirname, 'src', 'services', 'codeGen.ts');
let codeGenContent = fs.readFileSync(codeGenPath, 'utf8');

// 找到 academicSkillTemplates 对象的开始
const templateStartMarker = 'export const academicSkillTemplates = {';
const templateStartIndex = codeGenContent.indexOf(templateStartMarker);

if (templateStartIndex === -1) {
    console.log('错误：未找到 academicSkillTemplates 对象！');
    process.exit(1);
}

// 找到 excel_summary 模板的开始（它应该在 academicSkillTemplates 对象内部的第一位）
const excelSummaryMarker = 'excel_summary: {';
const excelSummaryIndex = codeGenContent.indexOf(excelSummaryMarker);

if (excelSummaryIndex === -1) {
    console.log('错误：未找到 excel_summary 模板！');
    process.exit(1);
}

// 找到 teaching_assist 模板的开始（在 academicSkillTemplates 对象之外）
const teachingAssistMarker = 'teaching_assist: {';
let teachingAssistIndex = codeGenContent.indexOf(teachingAssistMarker);

if (teachingAssistIndex === -1) {
    console.log('错误：未找到 teaching_assist 模板！');
    process.exit(1);
}

// 找到 teaching_assist 模板的结束（最后一个 }; 之后是 academicSkillTemplates 对象的结束）
const exportEndMarker = '\n};\n\n// 学术技能模板匹配函数';
const exportEndIndex = codeGenContent.indexOf(exportEndMarker);

if (exportEndIndex === -1) {
    console.log('错误：未找到 academicSkillTemplates 结束位置！');
    process.exit(1);
}

// teaching_assist 模板的结束位置
const teachingAssistEndIndex = codeGenContent.lastIndexOf('};', exportEndIndex);

// 提取 teaching_assist 模板（包含前后的空白）
let teachingAssistTemplate = codeGenContent.substring(teachingAssistIndex, teachingAssistEndIndex + 2);
console.log('提取的 teaching_assist 模板长度:', teachingAssistTemplate.length);

// 清理 teaching_assist 模板（移除开头的空白，保留缩进）
teachingAssistTemplate = teachingAssistTemplate.trim();

// 移除 academicSkillTemplates 对象外部的 teaching_assist 模板
codeGenContent = codeGenContent.substring(0, teachingAssistIndex) + codeGenContent.substring(teachingAssistEndIndex + 2);

// 在 excel_summary 之前插入 teaching_assist 模板
codeGenContent = codeGenContent.replace(
    'excel_summary: {',
    `${teachingAssistTemplate},\n\n  excel_summary: {`
);

// 写入修改后的文件
fs.writeFileSync(codeGenPath, codeGenContent, 'utf8');

console.log('成功将 teaching_assist 模板移到 academicSkillTemplates 对象内部最前面！');
console.log('现在模板顺序应该是：');
console.log('1. teaching_assist (最优先匹配)');
console.log('2. excel_summary');
console.log('3. word_replace');
console.log('...');
