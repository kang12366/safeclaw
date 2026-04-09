const fs = require('fs');
const path = require('path');

console.log('=== 列出沙箱目录所有文件 ===\n');

// 定义沙箱目录
const sandboxDir = `${process.env.APPDATA}\\com.safeclaw.app\\temp`;

console.log(`沙箱目录: ${sandboxDir}`);

if (!fs.existsSync(sandboxDir)) {
    console.log('❌ 沙箱目录不存在');
    process.exit(1);
}

// 列出所有文件
const files = fs.readdirSync(sandboxDir);
console.log(`文件总数: ${files.length}`);

// 按类型分组
const excelFiles = [];
const pyFiles = [];
const csvFiles = [];
const otherFiles = [];
const directories = [];

files.forEach(file => {
    const filePath = path.join(sandboxDir, file);
    const stats = fs.statSync(filePath);
    
    if (stats.isDirectory()) {
        directories.push(file);
    } else {
        const ext = path.extname(file).toLowerCase();
        if (ext === '.xlsx' || ext === '.xls') {
            excelFiles.push({ name: file, size: stats.size, mtime: stats.mtime });
        } else if (ext === '.py') {
            pyFiles.push({ name: file, size: stats.size, mtime: stats.mtime });
        } else if (ext === '.csv') {
            csvFiles.push({ name: file, size: stats.size, mtime: stats.mtime });
        } else {
            otherFiles.push({ name: file, size: stats.size, mtime: stats.mtime });
        }
    }
});

// 显示目录
if (directories.length > 0) {
    console.log('\n📁 目录:');
    directories.forEach(dir => console.log(`- ${dir}`));
}

// 显示Excel文件
if (excelFiles.length > 0) {
    console.log('\n📊 Excel文件:');
    excelFiles.forEach(file => {
        console.log(`- ${file.name} (${file.size} 字节, ${file.mtime})`);
    });
}

// 显示Python文件
if (pyFiles.length > 0) {
    console.log('\n🐍 Python文件:');
    pyFiles.forEach(file => {
        console.log(`- ${file.name} (${file.size} 字节, ${file.mtime})`);
    });
}

// 显示CSV文件
if (csvFiles.length > 0) {
    console.log('\n📄 CSV文件:');
    csvFiles.forEach(file => {
        console.log(`- ${file.name} (${file.size} 字节, ${file.mtime})`);
    });
}

// 显示其他文件
if (otherFiles.length > 0) {
    console.log('\n📁 其他文件:');
    otherFiles.forEach(file => {
        console.log(`- ${file.name} (${file.size} 字节, ${file.mtime})`);
    });
}

// 检查是否有分析结果文件
const hasAnalysisFile = excelFiles.some(file => file.name.includes('分析结果'));
console.log(`\n是否包含分析结果文件: ${hasAnalysisFile ? '✅' : '❌'}`);

if (!hasAnalysisFile) {
    console.log('\n⚠️ 提示:');
    console.log('没有找到分析结果文件，请确保：');
    console.log('1. 已使用教学辅助功能');
    console.log('2. 上传的文件包含成绩数据');
    console.log('3. 代码执行成功');
}
