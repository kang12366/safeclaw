const fs = require('fs');
const path = require('path');

console.log('=== SafeClaw 修复正则表达式转义问题 ===');

const projectRoot = __dirname;
const codeGenPath = path.join(projectRoot, 'src', 'services', 'codeGen.ts');

let codeGenContent = fs.readFileSync(codeGenPath, 'utf8');

// 修复正则表达式中的反斜杠转义问题
const oldRegexLine = "            /open\\(['\".*\\\\/['\"]/gi, // 禁止使用绝对路径";
const newRegexLine = "            /open\\(['\"].*\\\\\\\\/['\"]/gi, // 禁止使用绝对路径";

codeGenContent = codeGenContent.replace(oldRegexLine, newRegexLine);

// 保存修复后的文件
fs.writeFileSync(codeGenPath, codeGenContent);
console.log('✓ 已修复正则表达式转义问题');

console.log('\n=== 修复完成 ===');