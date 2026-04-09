# PDF 预览修复指南

## 问题分析
PDF 文件预览失败的原因：
1. 使用了 CDN 上的 pdfjs-dist worker，导致 CORS 错误
2. "Setting up fake worker failed" 错误

## 修复方案
已修改代码使用本地 worker，避免网络依赖：

### 1. 使用本地 worker
在 FileUpload.tsx 中配置：
```javascript
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.js', import.meta.url).toString();
```

### 2. 添加 Vite 配置
在 vite.config.ts 中添加 nodePolyfills 插件，确保 Buffer 等 Node.js API 可用：
```typescript
import { nodePolyfills } from 'vite-plugin-node-polyfills';

export default defineConfig({
  plugins: [
    react(),
    nodePolyfills()
  ]
});
```

## 测试步骤
1. 执行 `npm install` 安装依赖
2. 执行 `npm run tauri dev` 启动应用
3. 上传 PDF 文件测试预览功能
4. 检查浏览器控制台是否有错误

## 常见问题及解决方案

### 问题: worker 加载失败
- 确保 pdfjs-dist 已正确安装
- 检查 vite.config.ts 配置是否正确

### 问题: Buffer is not defined
- 确保 vite-plugin-node-polyfills 已添加到 vite.config.ts

### 问题: 文本提取为空
- 尝试使用其他 PDF 文件测试
- 检查 PDF 文件是否加密或损坏

## 替代方案
如果 pdfjs-dist 仍然有问题，可以考虑使用 pdf-parse 库：
```javascript
import pdf from 'pdf-parse';

const dataBuffer = new Uint8Array(arrayBuffer);
const data = await pdf(dataBuffer);
const text = data.text;
```
