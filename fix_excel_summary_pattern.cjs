const fs = require('fs');
const path = require('path');

// 读取codeGen.ts文件
const codeGenPath = path.join(__dirname, 'src', 'services', 'codeGen.ts');
let codeGenContent = fs.readFileSync(codeGenPath, 'utf8');

// 修改 excel_summary 的 filePattern，移除"数据汇总"
const oldPattern = 'filePattern: /excel汇总|数据汇总|平均值计算|总和计算|/';
const newPattern = 'filePattern: /excel汇总|平均值计算|总和计算|/';

codeGenContent = codeGenContent.replace(oldPattern, newPattern);

// 写入修改后的文件
fs.writeFileSync(codeGenPath, codeGenContent, 'utf8');

console.log('成功修复 excel_summary 的 filePattern！');
console.log('原来的 filePattern: /excel汇总|数据汇总|平均值计算|总和计算|/');
console.log('修改后的 filePattern: /excel汇总|平均值计算|总和计算|/');
console.log('');
console.log('移除了"数据汇总"，避免抢走 teaching_assist 的匹配！');
