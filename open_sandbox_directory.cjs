const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('=== 打开沙箱目录 ===\n');

// 定义沙箱目录
const sandboxDir = `${process.env.APPDATA}\\SafeClaw\\temp`;

console.log(`沙箱目录: ${sandboxDir}`);

// 检查沙箱目录
if (!fs.existsSync(sandboxDir)) {
    console.log('❌ 沙箱目录不存在');
    console.log('请先启动应用并使用教学辅助功能');
    process.exit(1);
}

// 列出目录内容
const files = fs.readdirSync(sandboxDir);
console.log(`目录中的文件数量: ${files.length}`);

if (files.length > 0) {
    console.log('文件列表:');
    files.forEach(file => {
        const filePath = path.join(sandboxDir, file);
        const stats = fs.statSync(filePath);
        console.log(`- ${file} (${stats.size} 字节)`);
    });
} else {
    console.log('目录为空');
}

console.log('\n正在打开沙箱目录...');

// 使用explorer打开目录
try {
    execSync(`explorer "${sandboxDir}"`, { stdio: 'ignore' });
    console.log('✅ 沙箱目录已打开！');
    console.log('');
    console.log('在打开的文件夹中，您应该能看到:');
    console.log('- test_scores.csv (测试数据)');
    console.log('- test_scores_分析结果.xlsx (生成的统计文件)');
    console.log('');
    console.log('如果没有看到文件，请：');
    console.log('1. 按F5刷新目录');
    console.log('2. 确认已使用教学辅助功能');
    console.log('3. 检查是否在正确的目录中');
} catch (error) {
    console.error('❌ 打开目录失败:', error.message);
}
