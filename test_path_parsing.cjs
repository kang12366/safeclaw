const fs = require('fs');
const path = require('path');

// 测试文件路径解析
function testPathParsing() {
    console.log('=== 测试文件路径解析 ===\n');
    
    // 模拟不同格式的输出
    const testCases = [
        {
            name: 'Windows路径格式',
            output: `
成功读取文件：test.xlsx
生成文件路径: C:\\Users\\kang\\AppData\\Roaming\\SafeClaw\\temp\\test_分析结果.xlsx
`
        },
        {
            name: 'Linux路径格式',
            output: `
成功读取文件：test.xlsx
生成文件路径: /home/kang/.config/safeclaw/temp/test_分析结果.xlsx
`
        },
        {
            name: '带空格的路径',
            output: `
成功读取文件：test.xlsx
生成文件路径: C:\\Users\\kang\\My Documents\\SafeClaw\\temp\\测试文件_分析结果.xlsx
`
        }
    ];
    
    testCases.forEach(testCase => {
        console.log(`测试: ${testCase.name}`);
        
        // 解析生成的文件路径
        const filePathMatch = testCase.output.match(/生成文件路径:\s*(.+)/);
        
        if (filePathMatch && filePathMatch[1]) {
            const generatedFilePath = filePathMatch[1].trim();
            console.log('✅ 解析成功:');
            console.log('   文件路径:', generatedFilePath);
            console.log('   文件名:', path.basename(generatedFilePath));
            console.log('   文件目录:', path.dirname(generatedFilePath));
        } else {
            console.log('❌ 解析失败');
        }
        console.log('');
    });
}

// 测试正则表达式
function testRegex() {
    console.log('=== 测试正则表达式 ===\n');
    
    const regex = /生成文件路径:\s*(.+)/;
    const testString = '生成文件路径: C:\\Users\\kang\\test.xlsx';
    
    const match = testString.match(regex);
    
    if (match) {
        console.log('✅ 正则表达式匹配成功');
        console.log('匹配结果:', match[1]);
    } else {
        console.log('❌ 正则表达式匹配失败');
    }
}

// 测试路径提取
function testPathExtraction() {
    console.log('=== 测试路径提取 ===\n');
    
    const output = `
成功读取文件：学生成绩.xlsx
数据形状: (50, 5)
列名: ['学号', '姓名', '语文', '数学', '英语']

=== 语文 统计分析（调试信息）===
平均分: 85.6
最高分: 98
最低分: 62
及格率(>=60分): 96.0%
总人数: 50

生成文件路径: C:\\Users\\kang\\AppData\\Roaming\\SafeClaw\\temp\\学生成绩_分析结果.xlsx
`;
    
    const filePathMatch = output.match(/生成文件路径:\s*(.+)/);
    
    if (filePathMatch) {
        console.log('✅ 文件路径提取成功');
        console.log('完整路径:', filePathMatch[1]);
        console.log('文件名:', path.basename(filePathMatch[1]));
    } else {
        console.log('❌ 文件路径提取失败');
    }
}

// 运行所有测试
testPathParsing();
testRegex();
testPathExtraction();

console.log('=== 测试完成 ===');
