const fs = require('fs');
const path = require('path');

// 文件路径
const settingsPath = path.join(__dirname, 'src', 'components', 'Settings', 'Settings.tsx');

function log(message) {
    console.log(`[${new Date().toISOString()}] ${message}`);
}

function backupFile(filePath) {
    const backupPath = `${filePath}.backup.${new Date().toISOString().replace(/[:.]/g, '-')}`;
    fs.copyFileSync(filePath, backupPath);
    log(`备份文件已创建: ${backupPath}`);
    return backupPath;
}

function fixSettingsLoadConfig() {
    log('=== 开始修复 Settings.tsx 的 loadConfig 调用 ===');
    
    try {
        let content = fs.readFileSync(settingsPath, 'utf8');
        backupFile(settingsPath);
        
        // 替换 useEffect 中的 loadConfig 调用
        const oldUseEffect = `  // 加载配置
  useEffect(() => {
    if (isOpen) {
      llmService.loadConfig().then(() => {
        // 实际应从服务获取当前配置，这里简单从服务中读取
        const current = llmService.getConfig();
        setConfig(current);
      });
    }
  }, [isOpen]);`;
        
        const newUseEffect = `  // 加载配置
  useEffect(() => {
    if (isOpen) {
      // 直接使用当前配置（临时注释掉 loadConfig 调用）
      const current = llmService.getConfig();
      setConfig(current);
    }
  }, [isOpen]);`;
        
        if (content.includes(oldUseEffect)) {
            content = content.replace(oldUseEffect, newUseEffect);
            log('已修复 Settings.tsx 中的 loadConfig 调用');
        }
        
        fs.writeFileSync(settingsPath, content, 'utf8');
        log('文件已保存');
        
        return true;
        
    } catch (error) {
        log(`修复过程中发生错误: ${error.message}`);
        return false;
    }
}

// 执行修复
const success = fixSettingsLoadConfig();
process.exit(success ? 0 : 1);
