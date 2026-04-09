const fs = require('fs');
const path = require('path');

console.log('=== 验证路径修复效果 ===\n');

// 检查修复后的文件
function checkFiles() {
    console.log('检查修复后的文件...');
    
    const sandboxDir = `${process.env.APPDATA}\\com.safeclaw.app\\temp`;
    
    if (!fs.existsSync(sandboxDir)) {
        console.log(`❌ 沙箱目录不存在: ${sandboxDir}`);
        return false;
    }
    
    console.log(`✅ 沙箱目录存在: ${sandboxDir}`);
    
    const files = fs.readdirSync(sandboxDir);
    console.log(`文件数量: ${files.length}`);
    
    if (files.length > 0) {
        console.log('文件列表:');
        files.forEach(file => {
            const filePath = path.join(sandboxDir, file);
            const stats = fs.statSync(filePath);
            console.log(`- ${file} (${stats.size} 字节)`);
        });
    } else {
        console.log('目录为空');
        return false;
    }
    
    return true;
}

// 检查代码文件修复
function checkCodeFiles() {
    console.log('\n检查代码文件修复...');
    
    const filesToCheck = [
        'src/services/codeGen.ts',
        'src/contexts/ChatContext.tsx'
    ];
    
    filesToCheck.forEach(filePath => {
        const fullPath = path.join(__dirname, filePath);
        if (fs.existsSync(fullPath)) {
            const content = fs.readFileSync(fullPath, 'utf8');
            
            if (content.includes('com.safeclaw.app\\temp')) {
                console.log(`✅ ${filePath}: 已修复路径配置`);
            } else {
                console.log(`❌ ${filePath}: 路径配置未修复`);
            }
        } else {
            console.log(`❌ 文件不存在: ${filePath}`);
        }
    });
}

// 打开沙箱目录
function openSandboxDirectory() {
    const sandboxDir = `${process.env.APPDATA}\\com.safeclaw.app\\temp`;
    
    console.log(`\n正在打开沙箱目录: ${sandboxDir}`);
    
    try {
        const { execSync } = require('child_process');
        execSync(`explorer "${sandboxDir}"`, { stdio: 'ignore' });
        console.log('✅ 沙箱目录已打开！');
        return true;
    } catch (error) {
        console.error('❌ 打开目录失败:', error.message);
        return false;
    }
}

// 显示使用说明
function showUsage() {
    console.log('\n=== 使用说明 ===');
    console.log('');
    console.log('🚀 现在测试教学辅助功能:');
    console.log('1. 启动应用: npm run tauri dev');
    console.log('2. 上传包含学生成绩的Excel文件');
    console.log('3. 点击"教学辅助"按钮（图标🎓）');
    console.log('4. 系统会自动打开沙箱目录');
    console.log('5. 在打开的目录中找到生成的文件');
    console.log('');
    console.log('📁 文件位置:');
    console.log(`   C:\\Users\\kang\\AppData\\Roaming\\com.safeclaw.app\\temp\\`);
    console.log('');
    console.log('📊 生成的文件:');
    console.log('   - 原文件名_分析结果.xlsx');
    console.log('');
}

// 主函数
function main() {
    try {
        const filesExist = checkFiles();
        checkCodeFiles();
        
        if (filesExist) {
            const opened = openSandboxDirectory();
            if (opened) {
                console.log('\n🎉 验证完成！');
                console.log('');
                console.log('请检查打开的文件夹，您应该能看到:');
                console.log('- test_scores.csv');
                console.log('- test_scores_分析结果.xlsx');
                console.log('- test_teaching_assist.py');
                console.log('');
            }
        }
        
        showUsage();
        
    } catch (error) {
        console.error('验证过程中发生错误:', error.message);
        process.exit(1);
    }
}

// 运行验证
main();
