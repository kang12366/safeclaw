const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🔧 开始同步视觉模型...');

// 执行命令并返回输出
function executeCommand(command) {
  try {
    return execSync(command, { encoding: 'utf8' });
  } catch (error) {
    return null;
  }
}

// 获取已安装的视觉模型
function getVisionModel() {
  console.log('\n🔍 获取已安装的视觉模型...');
  
  const output = executeCommand('ollama list');
  if (!output) {
    console.log('❌ 无法获取模型列表，可能 Ollama 未运行');
    return null;
  }
  
  console.log('模型列表:');
  console.log(output);
  
  // 查找视觉模型（llava、bakllava等）
  const visionModels = ['llava', 'bakllava', 'llama3-vision', 'qwen-vl'];
  const lines = output.split('\n');
  
  for (const line of lines) {
    const trimmedLine = line.trim();
    if (trimmedLine) {
      for (const model of visionModels) {
        if (trimmedLine.toLowerCase().includes(model)) {
          // 提取模型名（第一列）
          const modelName = trimmedLine.split(/\s+/)[0];
          console.log(`✅ 找到视觉模型: ${modelName}`);
          return modelName;
        }
      }
    }
  }
  
  console.log('❌ 未找到视觉模型');
  return null;
}

// 创建备份文件
function createBackup(filePath) {
  const backupPath = filePath + '.backup';
  if (fs.existsSync(filePath)) {
    fs.copyFileSync(filePath, backupPath);
    console.log(`✅ 已创建备份: ${backupPath}`);
    return true;
  }
  return false;
}

// 更新模型名称
function updateModelName(filePath, modelName) {
  if (!fs.existsSync(filePath)) {
    console.log(`❌ 文件不存在: ${filePath}`);
    return false;
  }
  
  let content = fs.readFileSync(filePath, 'utf8');
  
  // 查找并替换模型名称
  const oldPattern = /"model":\s*"[^"]+"/g;
  const newPattern = `"model": "${modelName}"`;
  
  const matches = content.match(oldPattern);
  if (matches) {
    console.log(`找到 ${matches.length} 处模型名称需要更新`);
    content = content.replace(oldPattern, newPattern);
    fs.writeFileSync(filePath, content);
    console.log(`✅ 已将模型名称更新为: ${modelName}`);
    return true;
  } else {
    console.log('❌ 未找到模型名称配置');
    return false;
  }
}

// 主函数
function main() {
  console.log('=' .repeat(50));
  console.log('SafeClaw 视觉模型同步脚本');
  console.log('=' .repeat(50));
  
  // 获取视觉模型
  const modelName = getVisionModel();
  
  if (!modelName) {
    console.log('\n⚠️  未找到视觉模型，请先下载模型');
    console.log('推荐运行: ollama pull llava');
    console.log('或者: ollama pull bakllava');
    process.exit(1);
  }
  
  // 备份并更新文件
  const sandboxPath = path.join(__dirname, 'src-tauri', 'src', 'sandbox.rs');
  
  console.log('\n📁 创建备份文件...');
  createBackup(sandboxPath);
  
  console.log('\n🔧 更新模型名称...');
  updateModelName(sandboxPath, modelName);
  
  console.log('\n' + '=' .repeat(50));
  console.log('同步完成！');
  console.log('=' .repeat(50));
  console.log('\n下一步操作：');
  console.log(`1. 已将模型名称更新为: ${modelName}`);
  console.log('2. 重启应用: npm run tauri dev');
  console.log('3. 测试图片理解功能');
}

// 运行脚本
main();
