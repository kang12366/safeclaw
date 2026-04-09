const fs = require('fs');
const path = require('path');

console.log('=== 教学辅助文件位置诊断 ===\n');

// 检查常见的沙箱目录
function checkSandboxDirs() {
    const possibleDirs = [
        `${process.env.APPDATA}\\SafeClaw\\temp`,
        `${process.env.LOCALAPPDATA}\\SafeClaw\\temp`,
        `${process.env.HOMEPATH}\\.config\\safeclaw\\temp`,
        path.join(__dirname, 'temp'),
        path.join(__dirname, 'test_data')
    ];
    
    console.log('检查可能的沙箱目录...');
    
    possibleDirs.forEach(dir => {
        if (fs.existsSync(dir)) {
            console.log(`✅ 目录存在: ${dir}`);
            const files = fs.readdirSync(dir);
            console.log(`   文件数量: ${files.length}`);
            
            if (files.length > 0) {
                console.log('   文件列表:');
                files.forEach(file => {
                    const filePath = path.join(dir, file);
                    const stats = fs.statSync(filePath);
                    console.log(`   - ${file} (${stats.size} 字节, ${stats.mtime})`);
                });
            }
        } else {
            console.log(`❌ 目录不存在: ${dir}`);
        }
        console.log('');
    });
}

// 搜索所有可能的分析结果文件
function searchForResultFiles() {
    console.log('搜索所有包含"分析结果"的Excel文件...');
    
    function searchDirectory(dir) {
        try {
            const items = fs.readdirSync(dir);
            items.forEach(item => {
                const fullPath = path.join(dir, item);
                const stats = fs.statSync(fullPath);
                
                if (stats.isDirectory()) {
                    searchDirectory(fullPath);
                } else if (item.includes('分析结果') && item.endsWith('.xlsx')) {
                    console.log(`✅ 找到文件: ${fullPath}`);
                    console.log(`   大小: ${stats.size} 字节`);
                    console.log(`   修改时间: ${stats.mtime}`);
                    console.log('');
                }
            });
        } catch (error) {
            // 忽略权限错误等
        }
    }
    
    // 搜索用户目录
    searchDirectory(process.env.USERPROFILE);
}

// 检查Python环境
function checkPythonEnvironment() {
    console.log('检查Python环境...');
    
    try {
        const { execSync } = require('child_process');
        const version = execSync('python --version', { encoding: 'utf8' });
        console.log(`✅ Python版本: ${version.trim()}`);
        
        // 检查pandas和openpyxl
        const pandasCheck = execSync('python -c "import pandas; print(pandas.__version__)"', { encoding: 'utf8' });
        console.log(`✅ pandas版本: ${pandasCheck.trim()}`);
        
        const openpyxlCheck = execSync('python -c "import openpyxl; print(openpyxl.__version__)"', { encoding: 'utf8' });
        console.log(`✅ openpyxl版本: ${openpyxlCheck.trim()}`);
        
    } catch (error) {
        console.log(`❌ Python环境问题: ${error.message}`);
        if (error.stdout) console.log('输出:', error.stdout.toString());
        if (error.stderr) console.log('错误:', error.stderr.toString());
    }
    console.log('');
}

// 主诊断函数
function main() {
    console.log('当前用户:', process.env.USERNAME);
    console.log('当前目录:', __dirname);
    console.log('');
    
    checkPythonEnvironment();
    checkSandboxDirs();
    searchForResultFiles();
    
    console.log('=== 诊断完成 ===');
    console.log('');
    console.log('📝 建议:');
    console.log('1. 确保应用已启动（npm run tauri dev）');
    console.log('2. 确保已上传Excel文件并使用教学辅助功能');
    console.log('3. 查看上方列出的目录，文件可能在其中一个目录中');
}

// 运行诊断
main();
