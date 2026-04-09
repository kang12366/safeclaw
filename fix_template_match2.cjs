const fs = require('fs');
const path = require('path');

// 读取codeGen.ts文件
const codeGenPath = path.join(__dirname, 'src', 'services', 'codeGen.ts');
let codeGenContent = fs.readFileSync(codeGenPath, 'utf8');

// 修改 excel_summary 的 filePattern，移除"数据分析"，避免抢了 teaching_assist 的匹配
codeGenContent = codeGenContent.replace(
    /filePattern: \/excel汇总\|数据汇总\|平均值计算\|总和计算\|数据分析\/,/,
    `filePattern: /excel汇总|数据汇总|平均值计算|总和计算|/`
);

// 写入修改后的文件
fs.writeFileSync(codeGenPath, codeGenContent, 'utf8');

console.log('模板匹配已修复！');
console.log('修改内容：');
console.log('excel_summary 的 filePattern 改为: /excel汇总|数据汇总|平均值计算|总和计算/');
console.log('移除了"数据分析"，避免抢走 teaching_assist 的匹配！');
console.log('');
console.log('现在 teaching_assist 的 filePattern: /教学辅助|分析成绩|统计成绩|成绩分析|成绩统计|成绩数据|生成图表|统计指标/');
console.log('应该能正确匹配"分析成绩数据，计算统计指标，生成图表"了！');
