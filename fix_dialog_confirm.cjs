const fs = require('fs');
const path = require('path');

console.log('=== SafeClaw Dialog Confirm 权限修复脚本 ===');
console.log('开始修复 dialog.confirm 权限配置...\n');

const capabilitiesPath = path.join(__dirname, 'src-tauri', 'capabilities', 'main.json');
const capabilitiesBackupPath = capabilitiesPath + '.backup';

// 读取原始文件
let config = JSON.parse(fs.readFileSync(capabilitiesPath, 'utf8'));

// 备份文件
if (!fs.existsSync(capabilitiesBackupPath)) {
    fs.writeFileSync(capabilitiesBackupPath, JSON.stringify(config, null, 2));
    console.log('✓ 已备份 capabilities/main.json');
}

// 检查 permissions 数组是否存在
if (!config.permissions || !Array.isArray(config.permissions)) {
    config.permissions = [];
    console.log('✓ 已创建 permissions 数组');
}

// 检查 dialog:allow-confirm 是否已存在
const hasConfirmPermission = config.permissions.includes('dialog:allow-confirm');

if (!hasConfirmPermission) {
    // 在 dialog:allow-open 后添加 dialog:allow-confirm
    const openPermissionIndex = config.permissions.indexOf('dialog:allow-open');
    if (openPermissionIndex !== -1) {
        config.permissions.splice(openPermissionIndex + 1, 0, 'dialog:allow-confirm');
        console.log('✓ 已在 dialog:allow-open 后添加 dialog:allow-confirm');
    } else {
        // 如果没有 dialog:allow-open，则添加到数组开头
        config.permissions.unshift('dialog:allow-confirm');
        console.log('✓ 已添加 dialog:allow-confirm 权限');
    }
} else {
    console.log('✓ dialog:allow-confirm 权限已存在');
}

// 保存修改
fs.writeFileSync(capabilitiesPath, JSON.stringify(config, null, 2));
console.log('✓ 已保存修改后的配置文件');

console.log('\n=== Dialog Confirm 权限修复完成 ===');
console.log('已成功在 capabilities/main.json 中添加 dialog:allow-confirm 权限');
console.log('请重启应用测试 dialog.confirm 功能');
