const fs = require('fs');
const path = require('path');

console.log('=== 教学辅助功能验证 ===\n');

// 检查修改后的文件
function checkModifiedFiles() {
    console.log('检查修改后的文件...');
    
    const filesToCheck = [
        'src/services/codeGen.ts',
        'src/contexts/ChatContext.tsx'
    ];
    
    filesToCheck.forEach(filePath => {
        const fullPath = path.join(__dirname, filePath);
        if (fs.existsSync(fullPath)) {
            const content = fs.readFileSync(fullPath, 'utf8');
            
            // 检查 codeGen.ts 中的系统提示词
            if (filePath.includes('codeGen.ts')) {
                const hasExcelOutput = content.includes('生成文件路径:');
                const hasSheetName = content.includes('统计分析');
                console.log(`✅ ${filePath}:`);
                console.log(`   - 包含Excel输出格式: ${hasExcelOutput ? '是' : '否'}`);
                console.log(`   - 包含统计分析工作表: ${hasSheetName ? '是' : '否'}`);
            }
            
            // 检查 ChatContext.tsx 中的修复
            if (filePath.includes('ChatContext.tsx')) {
                const hasPathImport = content.includes('import path from');
                const hasFilePathParse = content.includes('生成文件路径:');
                const hasOpenTempDir = content.includes('open_temp_dir');
                console.log(`✅ ${filePath}:`);
                console.log(`   - 包含path模块导入: ${hasPathImport ? '是' : '否'}`);
                console.log(`   - 包含文件路径解析: ${hasFilePathParse ? '是' : '否'}`);
                console.log(`   - 包含打开临时目录: ${hasOpenTempDir ? '是' : '否'}`);
            }
        } else {
            console.log(`❌ 文件不存在: ${filePath}`);
        }
        console.log('');
    });
}

// 检查沙箱目录和文件
function checkSandboxDirectory() {
    console.log('检查沙箱目录和文件...');
    
    const sandboxDir = `${process.env.APPDATA}\\SafeClaw\\temp`;
    
    if (fs.existsSync(sandboxDir)) {
        console.log(`✅ 沙箱目录存在: ${sandboxDir}`);
        
        const files = fs.readdirSync(sandboxDir);
        console.log(`   文件数量: ${files.length}`);
        
        if (files.length > 0) {
            console.log('   文件列表:');
            files.forEach(file => {
                const filePath = path.join(sandboxDir, file);
                const stats = fs.statSync(filePath);
                console.log(`   - ${file} (${stats.size} 字节)`);
            });
        } else {
            console.log('   沙箱目录为空');
        }
    } else {
        console.log(`❌ 沙箱目录不存在: ${sandboxDir}`);
        console.log('   应用启动后会自动创建');
    }
    console.log('');
}

// 创建测试数据
function createTestData() {
    console.log('创建测试数据...');
    
    const sandboxDir = `${process.env.APPDATA}\\SafeClaw\\temp`;
    if (!fs.existsSync(sandboxDir)) {
        fs.mkdirSync(sandboxDir, { recursive: true });
        console.log(`✅ 创建沙箱目录: ${sandboxDir}`);
    }
    
    const testContent = `姓名,成绩,班级
张三,85,一班
李四,92,二班
王五,78,一班
赵六,95,二班
钱七,88,一班`;
    
    const testFilePath = path.join(sandboxDir, 'test_scores.csv');
    fs.writeFileSync(testFilePath, testContent);
    
    console.log(`✅ 测试数据已创建: ${testFilePath}`);
    console.log('');
}

// 显示使用说明
function showUsage() {
    console.log('=== 使用说明 ===');
    console.log('');
    console.log('1. 启动应用:');
    console.log('   npm run tauri dev');
    console.log('');
    console.log('2. 使用教学辅助功能:');
    console.log('   - 上传包含学生成绩的Excel文件');
    console.log('   - 点击"教学辅助"按钮（图标🎓）');
    console.log('');
    console.log('3. 查看结果:');
    console.log('   - 系统会自动打开沙箱目录');
    console.log('   - 文件保存在:' + `${process.env.APPDATA}\\SafeClaw\\temp\\`);
    console.log('   - 文件名格式: 原文件名_分析结果.xlsx');
    console.log('');
    console.log('4. 生成的文件内容:');
    console.log('   - 原始数据工作表: 保留原始数据');
    console.log('   - 统计分析工作表: 包含平均分、最高分、最低分等统计信息');
    console.log('');
}

// 主函数
function main() {
    checkModifiedFiles();
    checkSandboxDirectory();
    createTestData();
    showUsage();
    
    console.log('🎉 验证完成！');
    console.log('');
    console.log('现在启动应用并测试教学辅助功能吧！');
    console.log('文件将会生成在沙箱目录中，您打开沙箱目录就能看到！');
}

// 运行验证
main();
