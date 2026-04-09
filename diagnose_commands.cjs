const fs = require('fs');
const path = require('path');

console.log('=== Tauri 图片命令诊断脚本 ===');
console.log('');

// 1. 检查后端 sandbox.rs 中的命令定义
console.log('1. 检查后端命令定义 (src-tauri/src/sandbox.rs)');
const sandboxPath = path.join(__dirname, 'src-tauri', 'src', 'sandbox.rs');
const sandboxContent = fs.readFileSync(sandboxPath, 'utf8');

// 查找所有命令定义
const commandDefs = sandboxContent.match(/pub async fn (\w+)\(/g) || [];
console.log(`   找到 ${commandDefs.length} 个命令定义:`);
commandDefs.forEach((cmd) => {
  const match = cmd.match(/pub async fn (\w+)\(/);
  if (match) {
    console.log(`   - ${match[1]}`);
  }
});
console.log('');

// 2. 检查前端调用
console.log('2. 检查前端调用 (src/contexts/ChatContext.tsx)');
const chatPath = path.join(__dirname, 'src', 'contexts', 'ChatContext.tsx');
const chatContent = fs.readFileSync(chatPath, 'utf8');

// 查找所有 invoke 调用
const invokeCalls = chatContent.match(/invoke<[^>]+>\('([^']+)'/g) || [];
console.log(`   找到 ${invokeCalls.length} 个 invoke 调用:`);
invokeCalls.forEach((call) => {
  const match = call.match(/invoke<[^>]+>\('([^']+)'/);
  if (match) {
    console.log(`   - ${match[1]}`);
  }
});
console.log('');

// 3. 检查参数定义
console.log('3. 检查参数定义');

const testImgFunc = sandboxContent.match(/pub async fn test_image_processing\([\s\S]*?\n\})/);
if (testImgFunc) {
  console.log('   test_image_processing 函数参数:');
  const params = testImgFunc[0].match(/(\w+): (String|Option<[^>]+>)/g) || [];
  params.forEach((param) => {
    console.log(`   - ${param}`);
  });
}

const descImgFunc = sandboxContent.match(/pub async fn describe_image\([\s\S]*?\n\})/);
if (descImgFunc) {
  console.log('   describe_image 函数参数:');
  const params = descImgFunc[0].match(/(\w+): (String|Option<[^>]+>)/g) || [];
  params.forEach((param) => {
    console.log(`   - ${param}`);
  });
}
console.log('');

// 4. 检查前端传递的参数
console.log('4. 检查前端传递的参数');
const testInvoke = chatContent.match(/invoke<string>\('test_image_processing', \{[\s\S]*?\}\)/);
if (testInvoke) {
  console.log('   test_image_processing 调用参数:');
  const params = testInvoke[0].match(/(\w+):/g) || [];
  params.forEach((param) => {
    console.log(`   - ${param.replace(':', '')}`);
  });
}

const descInvoke = chatContent.match(/invokeParams = \{[\s\S]*?\};/);
if (descInvoke) {
  console.log('   describe_image 调用参数:');
  const params = descInvoke[0].match(/(\w+):/g) || [];
  params.forEach((param) => {
    console.log(`   - ${param.replace(':', '')}`);
  });
}
console.log('');

// 5. 检查 lib.rs 和 main.rs 中的命令注册
console.log('5. 检查命令注册');
const libPath = path.join(__dirname, 'src-tauri', 'src', 'lib.rs');
const mainPath = path.join(__dirname, 'src-tauri', 'src', 'main.rs');

if (fs.existsSync(libPath)) {
  const libContent = fs.readFileSync(libPath, 'utf8');
  const registeredCmds = libContent.match(/sandbox::(\w+)/g) || [];
  console.log(`   lib.rs 中注册了 ${registeredCmds.length} 个命令:`);
  registeredCmds.forEach((cmd) => {
    console.log(`   - ${cmd}`);
  });
}

if (fs.existsSync(mainPath)) {
  const mainContent = fs.readFileSync(mainPath, 'utf8');
  const registeredCmds = mainContent.match(/sandbox::(\w+)/g) || [];
  console.log(`   main.rs 中注册了 ${registeredCmds.length} 个命令:`);
  registeredCmds.forEach((cmd) => {
    console.log(`   - ${cmd}`);
  });
}
console.log('');

console.log('=== 诊断完成 ===');
