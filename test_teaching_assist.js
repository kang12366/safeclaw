// 测试教学辅助功能的文件路径解析逻辑
const fs = require('fs');
const path = require('path');

// 模拟 Python 代码输出
const mockPythonOutput = `
成功读取文件：test.xlsx
数据形状: (5, 3)
列名: ['姓名', '成绩', '班级']

=== 成绩 统计分析（调试信息）===
平均分: 85.20
最高分: 95.00
最低分: 78.00
及格率(>=60分): 100.0%
总人数: 5

生成文件路径: C:\\Users\\kang\\AppData\\Roaming\\SafeClaw\\temp\\test_分析结果.xlsx
`;

// 测试文件路径解析
function testFilePathParsing() {
    console.log('测试文件路径解析...');
    
    // 解析生成的文件路径
    const filePathMatch = mockPythonOutput.match(/生成文件路径:\s*(.+)/);
    let generatedFilePath = null;
    
    if (filePathMatch && filePathMatch[1]) {
        generatedFilePath = filePathMatch[1].trim();
        console.log('✅ 解析到生成的文件路径:', generatedFilePath);
        console.log('文件名:', path.basename(generatedFilePath));
        console.log('文件目录:', path.dirname(generatedFilePath));
    } else {
        console.log('❌ 未找到生成的文件路径');
    }
    
    return generatedFilePath;
}

// 测试提示词匹配
function testPromptMatching() {
    console.log('\n测试提示词匹配...');
    
    const testPrompts = [
        '统计成绩',
        '教学辅助',
        '分析成绩数据',
        'Excel汇总'
    ];
    
    testPrompts.forEach(prompt => {
        const isTeachingAssist = prompt.includes('成绩') || prompt.includes('教学辅助') || prompt.includes('统计');
        console.log(`${prompt}: ${isTeachingAssist ? '✅ 匹配教学辅助' : '❌ 不匹配'}`);
    });
}

// 测试文件存在性检查
function testFileExists(filePath) {
    if (filePath) {
        console.log(`\n检查文件是否存在: ${filePath}`);
        if (fs.existsSync(filePath)) {
            console.log('✅ 文件存在');
        } else {
            console.log('❌ 文件不存在');
        }
    }
}

// 运行测试
console.log('=== 教学辅助功能测试 ===\n');
const filePath = testFilePathParsing();
testPromptMatching();
testFileExists(filePath);

console.log('\n=== 测试完成 ===');
