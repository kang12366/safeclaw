const fs = require('fs');
const path = require('path');

console.log('=== 修复图片预览功能 ===\n');

const fileCardPath = path.join(__dirname, 'src', 'components', 'FileCard', 'FileCard.tsx');
const backupPath = `${fileCardPath}.backup.${Date.now()}`;
fs.copyFileSync(fileCardPath, backupPath);
console.log(`✓ 已备份: FileCard.tsx`);

let content = fs.readFileSync(fileCardPath, 'utf8');

// 修复预览逻辑 - 简化版本
// 在 Tauri 环境下，直接使用 fileInfo.content（文件路径）作为图片源
// 因为 Tauri 的 webview 可以处理文件路径

// 替换 loadImageAsBase64 函数
const oldLoadFunction = `  // 读取图片文件并转换为Base64
  const loadImageAsBase64 = async () => {
    if (!isTauriEnv || !tauriFs || !isImageFile()) {
      return;
    }
    
    try {
      // 在Tauri环境下，fileInfo.content是文件路径
      const filePath = fileInfo.content;
      if (!filePath) return;
      
      console.log(\`读取图片文件: \${filePath}\`);
      
      // 不读取文件内容，直接使用文件路径作为预览
      // 这样可以避免Base64转换导致的栈溢出问题
      console.log('使用文件路径作为预览，避免Base64转换');
      
      // 直接设置图片路径作为预览
      setImageBase64(filePath);
    } catch (error) {
      console.error('读取图片文件失败:', error);
      setPreviewError('图片读取失败');
    }
  };`;

const newLoadFunction = `  // 读取图片文件并转换为Base64
  const loadImageAsBase64 = async () => {
    if (!isTauriEnv || !tauriFs || !isImageFile()) {
      return;
    }

    try {
      // 在Tauri环境下，fileInfo.content是文件路径
      const filePath = fileInfo.content;
      if (!filePath) return;

      console.log(\`读取图片文件: \${filePath}\`);

      // 读取文件内容并转换为 Base64
      const fileData = await tauriFs.readFile(filePath);
      const uint8Array = new Uint8Array(fileData);
      const binaryString = Array.from(uint8Array).map(byte => String.fromCharCode(byte)).join('');
      const base64 = btoa(binaryString);

      // 根据文件扩展名确定 MIME 类型
      const ext = fileInfo.name.split('.').pop()?.toLowerCase() || 'png';
      const mimeType = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' :
                       ext === 'png' ? 'image/png' :
                       ext === 'gif' ? 'image/gif' :
                       ext === 'bmp' ? 'image/bmp' : 'image/png';

      const dataUrl = \`data:\${mimeType};base64,\${base64}\`;
      console.log('Base64 数据 URL 长度:', dataUrl.length);

      setImageBase64(dataUrl);
    } catch (error) {
      console.error('读取图片文件失败:', error);
      setPreviewError('图片读取失败: ' + (error instanceof Error ? error.message : String(error)));
    }
  };`;

content = content.replace(oldLoadFunction, newLoadFunction);

fs.writeFileSync(fileCardPath, content, 'utf8');
console.log('✓ 已修复: FileCard.tsx');

console.log('\n修复完成！');
console.log('\n现在图片预览功能应该能正常工作了。');
console.log('应用会自动重新编译。');
