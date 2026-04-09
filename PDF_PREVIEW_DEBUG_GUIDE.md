# PDF 预览调试指南

## 问题分析
PDF 文件预览失败可能的原因：
1. pdfjs-dist worker 未正确配置
2. PDF 文件格式问题或加密
3. 跨域问题（浏览器环境）
4. 文件过大导致内存问题

## 调试步骤

### 1. 检查浏览器控制台日志
打开开发者工具（F12），查看控制台输出：
- 查找 "开始处理PDF文件" 日志
- 查看 "PDF页数" 和 "文本长度" 信息
- 检查是否有错误信息

### 2. 检查 PDF 文件
- 确认 PDF 文件未加密
- 尝试使用其他 PDF 文件测试
- 检查文件大小，过大的文件可能无法处理

### 3. 检查网络请求
在网络标签页中：
- 确认 pdf.worker.min.js 已成功加载
- 检查是否有 404 或其他错误

### 4. 手动测试代码
在浏览器控制台中运行以下代码测试 pdfjs-dist：
```javascript
// 测试 pdfjs-dist 是否正常工作
console.log('PDFJS version:', pdfjsLib.version);

// 测试 worker 是否加载
console.log('Worker src:', pdfjsLib.GlobalWorkerOptions.workerSrc);
```

## 修复方案

### 方案 1: 使用 CDN worker
已在代码中配置使用 unpkg CDN 的 worker：
```javascript
pdfjsLib.GlobalWorkerOptions.workerSrc = '//unpkg.com/pdfjs-dist@5.5.207/build/pdf.worker.min.js';
```

### 方案 2: 使用本地 worker
如果 CDN 不可用，可以使用本地 worker：
1. 安装 pdfjs-dist
2. 复制 worker 文件到 public 目录
3. 修改 workerSrc 指向本地文件

### 方案 3: 使用替代库
如果 pdfjs-dist 仍然失败，可以使用 pdf-parse 作为替代方案。

## 常见错误及解决方案

### 错误: "Missing PDF worker"
- 确保 workerSrc 配置正确
- 检查网络连接

### 错误: "Failed to load PDF document"
- PDF 文件可能损坏或加密
- 尝试使用其他 PDF 文件

### 错误: "Invalid PDF structure"
- PDF 文件格式不符合标准
- 尝试重新生成 PDF 文件

## 性能优化
对于大文件，可以考虑：
- 限制文件大小
- 分页加载
- 使用 Web Workers 处理

## 联系支持
如果问题仍然存在，请提供：
1. 浏览器控制台的完整日志
2. PDF 文件的基本信息（大小、页数）
3. 使用的浏览器和版本
