const fs = require('fs');
const path = require('path');

// 文件路径
const sandboxPath = path.join(__dirname, 'src-tauri', 'src', 'sandbox.rs');

function log(message) {
    console.log(`[${new Date().toISOString()}] ${message}`);
}

function backupFile(filePath) {
    const backupPath = `${filePath}.backup.${new Date().toISOString().replace(/[:.]/g, '-')}`;
    fs.copyFileSync(filePath, backupPath);
    log(`备份文件已创建: ${backupPath}`);
    return backupPath;
}

function fixSandboxMoveError() {
    log('=== 开始修复 sandbox.rs 移动值错误 ===');
    
    try {
        // 读取文件内容
        let content = fs.readFileSync(sandboxPath, 'utf8');
        backupFile(sandboxPath);
        
        // 修复移动值错误
        const oldCode = `  // 创建临时目录
  let temp_dir = std::env::temp_dir().join("safeclaw");
  if let Err(e) = fs::create_dir_all(temp_dir) {
    println!("创建临时目录失败: {}", e);
    return Err("创建临时目录失败".to_string());
  }

  // 将代码写入临时文件
  let code_path = temp_dir.join("script.py");`;
        
        const newCode = `  // 创建临时目录
  let temp_dir = std::env::temp_dir().join("safeclaw");
  if let Err(e) = fs::create_dir_all(&temp_dir) {
    println!("创建临时目录失败: {}", e);
    return Err("创建临时目录失败".to_string());
  }

  // 将代码写入临时文件
  let code_path = temp_dir.join("script.py");`;
        
        if (content.includes(oldCode)) {
            content = content.replace(oldCode, newCode);
            fs.writeFileSync(sandboxPath, content, 'utf8');
            log('已修复移动值错误: fs::create_dir_all(temp_dir) -> fs::create_dir_all(&temp_dir)');
            
            // 重新构建
            const { execSync } = require('child_process');
            execSync('npm run tauri build', { stdio: 'inherit', cwd: __dirname });
            log('Tauri 构建成功！');
            
            return true;
        } else {
            log('未找到需要修复的代码模式');
            return false;
        }
        
    } catch (error) {
        log(`修复过程中发生错误: ${error.message}`);
        return false;
    }
}

// 执行修复
const success = fixSandboxMoveError();
process.exit(success ? 0 : 1);
