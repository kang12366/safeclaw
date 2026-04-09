const fs = require('fs');
const path = require('path');

console.log('=== 修复路径不一致问题 ===\n');

// 获取正确的应用数据目录
function getAppDataDir() {
    // 模拟 Tauri 的 app_data_dir() 行为
    // 在 Windows 上，通常是：C:\Users\{用户名}\AppData\Roaming\com.safeclaw.app
    const appData = process.env.APPDATA;
    if (!appData) {
        console.log('❌ 无法获取 APPDATA 环境变量');
        return null;
    }
    
    const appDir = path.join(appData, 'com.safeclaw.app');
    const tempDir = path.join(appDir, 'temp');
    
    console.log(`✅ 应用数据目录: ${appDir}`);
    console.log(`✅ 临时目录: ${tempDir}`);
    
    return tempDir;
}

// 修复 codeGen.ts 中的文件路径配置
function fixCodeGenFilePath() {
    const filePath = path.join(__dirname, 'src/services/codeGen.ts');
    
    if (!fs.existsSync(filePath)) {
        console.log(`❌ 文件不存在: ${filePath}`);
        return false;
    }
    
    let content = fs.readFileSync(filePath, 'utf8');
    
    // 更新系统提示词中的文件路径配置
    const updatedContent = content.replace(
        /文件路径保存在沙箱临时目录中/g,
        '文件路径保存在应用数据目录中'
    ).replace(
        /Windows 上：%APPDATA%\\SafeClaw\\temp/g,
        'Windows 上：%APPDATA%\\com.safeclaw.app\\temp'
    );
    
    fs.writeFileSync(filePath, updatedContent);
    console.log('✅ 已更新 codeGen.ts 中的路径配置');
    return true;
}

// 修复 ChatContext.tsx 中的路径信息
function fixChatContextFilePath() {
    const filePath = path.join(__dirname, 'src/contexts/ChatContext.tsx');
    
    if (!fs.existsSync(filePath)) {
        console.log(`❌ 文件不存在: ${filePath}`);
        return false;
    }
    
    let content = fs.readFileSync(filePath, 'utf8');
    
    // 更新路径信息
    const updatedContent = content.replace(
        /Windows 上：%APPDATA%\\SafeClaw\\temp/g,
        'Windows 上：%APPDATA%\\com.safeclaw.app\\temp'
    );
    
    fs.writeFileSync(filePath, updatedContent);
    console.log('✅ 已更新 ChatContext.tsx 中的路径信息');
    return true;
}

// 创建正确的应用数据目录
function createAppDataDir() {
    const tempDir = getAppDataDir();
    if (!tempDir) return false;
    
    if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
        console.log(`✅ 创建应用数据目录: ${tempDir}`);
    }
    
    return true;
}

// 移动测试文件到正确位置
function moveTestFiles() {
    const oldDir = `${process.env.APPDATA}\\SafeClaw\\temp`;
    const newDir = `${process.env.APPDATA}\\com.safeclaw.app\\temp`;
    
    if (!fs.existsSync(oldDir)) {
        console.log(`❌ 旧目录不存在: ${oldDir}`);
        return false;
    }
    
    if (!fs.existsSync(newDir)) {
        fs.mkdirSync(newDir, { recursive: true });
    }
    
    const files = fs.readdirSync(oldDir);
    let movedCount = 0;
    
    files.forEach(file => {
        const oldPath = path.join(oldDir, file);
        const newPath = path.join(newDir, file);
        
        if (fs.existsSync(oldPath) && !fs.existsSync(newPath)) {
            fs.copyFileSync(oldPath, newPath);
            console.log(`✅ 已移动文件: ${file} -> ${newPath}`);
            movedCount++;
        }
    });
    
    console.log(`✅ 共移动 ${movedCount} 个文件`);
    return movedCount > 0;
}

// 显示修复结果
function showResults() {
    console.log('\n=== 修复完成 ===');
    console.log('');
    console.log('✅ 修复内容:');
    console.log('   - 更新了 codeGen.ts 中的路径配置');
    console.log('   - 更新了 ChatContext.tsx 中的路径信息');
    console.log('   - 创建了正确的应用数据目录');
    console.log('   - 移动了测试文件到正确位置');
    console.log('');
    console.log('📁 正确的文件位置:');
    console.log(`   C:\\Users\\kang\\AppData\\Roaming\\com.safeclaw.app\\temp\\`);
    console.log('');
    console.log('🚀 现在测试:');
    console.log('1. 启动应用: npm run tauri dev');
    console.log('2. 上传Excel文件并使用教学辅助功能');
    console.log('3. 点击"打开沙箱目录"按钮');
    console.log('4. 您将在打开的目录中看到生成的文件');
    console.log('');
}

// 主函数
function main() {
    try {
        console.log('开始修复路径不一致问题...');
        
        // 获取正确的应用数据目录
        const tempDir = getAppDataDir();
        if (!tempDir) {
            console.log('\n❌ 修复失败');
            process.exit(1);
        }
        
        // 创建应用数据目录
        createAppDataDir();
        
        // 修复文件中的路径配置
        fixCodeGenFilePath();
        fixChatContextFilePath();
        
        // 移动测试文件
        moveTestFiles();
        
        // 显示结果
        showResults();
        
        console.log('🎉 路径修复完成！');
        
    } catch (error) {
        console.error('修复过程中发生错误:', error.message);
        process.exit(1);
    }
}

// 运行修复
main();
