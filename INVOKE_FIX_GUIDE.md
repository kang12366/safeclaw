# invoke 错误修复指南

## 问题修复内容

1. **修复导入语句**：确保正确导入 `invoke` 函数
2. **修复调用方式**：使用 `invoke('describe_image', {...})` 而不是 `window.__TAURI__.invoke`
3. **检查其他文件**：搜索并修复其他可能的错误调用

## 修复后的代码示例

```typescript
// 正确的导入方式
import { invoke } from '@tauri-apps/api/core';

// 正确的调用方式
const result = await invoke('describe_image', {
  imageData: base64Data,
  fileName: file.name
});
```

## 使用步骤

1. **运行修复脚本**：
   ```bash
   node fix_invoke_error.cjs
   ```

2. **重启应用**：
   ```bash
   npm run tauri dev
   ```

3. **测试图片理解功能**：
   - 上传图片并发送消息
   - 检查控制台是否还有 invoke 相关错误

## 备份文件

修复脚本会为所有修改的文件创建备份（添加 .backup 后缀）。如果修复后出现问题，可以恢复备份文件。
