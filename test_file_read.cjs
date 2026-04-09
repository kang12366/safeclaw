const fs = require('fs');
const path = require('path');

// 测试文件读取功能
function testFileRead(filePath) {
  console.log(`测试读取文件: ${filePath}`);
  
  try {
    // 检查文件是否存在
    if (!fs.existsSync(filePath)) {
      console.error('❌ 文件不存在');
      return false;
    }
    
    // 读取文件
    const buffer = fs.readFileSync(filePath);
    console.log(`✅ 成功读取文件，大小: ${buffer.length} 字节`);
    
    // 转换为 Base64
    const base64 = buffer.toString('base64');
    console.log(`✅ 成功转换为 Base64，长度: ${base64.length} 字符`);
    console.log(`Base64 前 100 字符: ${base64.substring(0, 100)}...`);
    
    return true;
  } catch (error) {
    console.error('❌ 读取文件失败:', error.message);
    return false;
  }
}

// 测试示例文件路径 - 使用用户桌面的图片文件
const testPath = path.join(process.env.USERPROFILE, 'Desktop', 'test_image.png');
console.log('测试路径:', testPath);
testFileRead(testPath);

console.log('\n测试完成！');
