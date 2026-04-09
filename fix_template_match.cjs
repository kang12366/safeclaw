const fs = require('fs');
const path = require('path');

// 读取codeGen.ts文件
const codeGenPath = path.join(__dirname, 'src', 'services', 'codeGen.ts');
let codeGenContent = fs.readFileSync(codeGenPath, 'utf8');

// 1. 先修改 teaching_assist 的 filePattern，让它更容易匹配
codeGenContent = codeGenContent.replace(
    /filePattern:\s*\/成绩\|教学辅助\|统计成绩\|作业统计\|成绩数据\|成绩分析\/,/,
    `filePattern: /教学辅助|分析成绩|统计成绩|成绩分析|成绩统计|成绩数据|生成图表|统计指标/,`
);

// 2. 修改 excel_summary 的 filePattern，减少匹配范围，避免抢了 teaching_assist 的匹配
codeGenContent = codeGenContent.replace(
    /filePattern:\s*\/excel\.\*汇总\|数据\.\*统计\|统计\.\*数据\|平均值\|总和\|数据分析\//,
    `filePattern: /excel汇总|数据汇总|平均值计算|总和计算|数据分析/`
);

// 写入修改后的文件
fs.writeFileSync(codeGenPath, codeGenContent, 'utf8');

console.log('模板匹配问题已修复！');
console.log('修改内容：');
console.log('1. teaching_assist 模板的 filePattern 改为: /教学辅助|分析成绩|统计成绩|成绩分析|成绩统计|成绩数据|生成图表|统计指标/');
console.log('2. excel_summary 模板的 filePattern 改为: /excel汇总|数据汇总|平均值计算|总和计算|数据分析/');
console.log('这样可以避免 excel_summary 抢走 teaching_assist 的匹配！');
