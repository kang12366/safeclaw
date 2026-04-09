const fs = require('fs');
const path = require('path');

console.log('=== Tauri 入口点分析 ===\n');

const tauriDir = path.join(__dirname, 'src-tauri');

// 检查 Cargo.toml
const cargoPath = path.join(tauriDir, 'Cargo.toml');
const cargoContent = fs.readFileSync(cargoPath, 'utf8');

console.log('1. Cargo.toml 分析:');
if (cargoContent.includes('[lib]')) {
  console.log('   ✓ 存在 [lib] 部分');
}
if (cargoContent.includes('crate-type')) {
  console.log('   ✓ 存在 crate-type');
}
if (cargoContent.includes('[[bin]]')) {
  console.log('   ✓ 存在 [[bin]] 部分');
}
console.log('');

// 检查入口文件
console.log('2. 入口文件检查:');
const mainRs = path.join(tauriDir, 'src', 'main.rs');
const libRs = path.join(tauriDir, 'src', 'lib.rs');

console.log(`   main.rs 存在: ${fs.existsSync(mainRs)}`);
console.log(`   lib.rs 存在: ${fs.existsSync(libRs)}`);
console.log('');

// 检查 main.rs 中的 main 函数
if (fs.existsSync(mainRs)) {
  const mainContent = fs.readFileSync(mainRs, 'utf8');
  const hasMain = mainContent.includes('fn main()');
  const hasRun = mainContent.includes('tauri::Builder') && mainContent.includes('.run(');
  console.log('3. main.rs 分析:');
  console.log(`   ✓ 包含 fn main(): ${hasMain}`);
  console.log(`   ✓ 包含 tauri Builder.run(): ${hasRun}`);
  console.log('');

  if (hasMain && hasRun) {
    console.log('   ⚠️  main.rs 是主入口点，将直接运行');
  }
}

// 检查 lib.rs
if (fs.existsSync(libRs)) {
  const libContent = fs.readFileSync(libRs, 'utf8');
  const hasRun = libContent.includes('tauri::Builder') && libContent.includes('.run(');
  console.log('4. lib.rs 分析:');
  console.log(`   ✓ 包含 tauri Builder.run(): ${hasRun}`);
  console.log('');

  if (hasRun) {
    console.log('   ⚠️  lib.rs 也是入口点（可能被 main.rs 调用）');
  }
}

console.log('=== 结论 ===');
console.log('如果同时存在 main.rs 和 lib.rs，且都包含 .run()，');
console.log('那么需要确保两者的 invoke_handler 中都注册了相同的命令。');
console.log('');
console.log('当前问题:');
console.log('两个入口点可能都注册了命令，但实际运行的可能只有一个。');
console.log('如果参数不匹配，错误的入口点会被使用。');
