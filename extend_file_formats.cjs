const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// 日志函数
function log(message) {
  console.log(`[INFO] ${message}`);
}

function error(message) {
  console.error(`[ERROR] ${message}`);
}

// 备份文件函数
function backupFile(filePath) {
  try {
    if (fs.existsSync(filePath)) {
      const backupPath = `${filePath}.backup`;
      fs.copyFileSync(filePath, backupPath);
      log(`已备份文件: ${filePath} -> ${backupPath}`);
    }
  } catch (err) {
    error(`备份文件失败: ${filePath} - ${err.message}`);
  }
}

// 安装依赖
function installDependencies() {
  try {
    log('开始安装所需依赖...');
    execSync('npm install pdfjs-dist mammoth xlsx --save', { stdio: 'inherit' });
    log('依赖安装成功！');
  } catch (err) {
    error(`依赖安装失败: ${err.message}`);
    log('请手动运行以下命令安装依赖:');
    log('  npm install pdfjs-dist mammoth xlsx --save');
  }
}

// 修改 FileUpload.tsx，扩展文件格式支持
function updateFileUpload() {
  const uploadPath = path.join(__dirname, 'src', 'components', 'FileUpload', 'FileUpload.tsx');
  
  try {
    let content = fs.readFileSync(uploadPath, 'utf8');
    
    // 添加导入语句
    const updatedImports = content.replace(
      "import { useChat } from '../../contexts/ChatContext';",
      "import { useChat } from '../../contexts/ChatContext';\nimport * as pdfjsLib from 'pdfjs-dist';\nimport mammoth from 'mammoth';\nimport * as XLSX from 'xlsx';"
    );
    
    // 读取文件内容并手动修改
    const lines = updatedImports.split('\n');
    const newLines = [];
    
    let inBinarySection = false;
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      
      if (line.includes('// 二进制文件（如Word、PDF等）只传递文件信息，不读取内容')) {
        inBinarySection = true;
        continue;
      }
      
      if (inBinarySection) {
        if (line.includes('addFile(fileInfo);')) {
          // 替换整个二进制文件处理部分
          newLines.push('      } else if ([\'pdf\'].includes(ext)) {');
          newLines.push('        // PDF文件读取内容');
          newLines.push('        const reader = new FileReader();');
          newLines.push('        reader.onload = async (e) => {');
          newLines.push('          try {');
          newLines.push('            const arrayBuffer = e.target?.result as ArrayBuffer;');
          newLines.push('            const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;');
          newLines.push('            let text = \'\';');
          newLines.push('            for (let i = 1; i <= pdf.numPages; i++) {');
          newLines.push('              const page = await pdf.getPage(i);');
          newLines.push('              const textContent = await page.getTextContent();');
          newLines.push('              text += textContent.items.map(item => (item as any).str).join(\' \') + \'\\n\\n\';');
          newLines.push('            }');
          newLines.push('            console.log(`成功读取PDF文件内容: ${file.name}`);');
          newLines.push('            addFile({ ...fileInfo, content: text });');
          newLines.push('            if (onFileSelect) onFileSelect(fileInfo, text);');
          newLines.push('          } catch (err) {');
          newLines.push('            console.error(`读取PDF文件失败: ${file.name}`, err);');
          newLines.push('            addFile(fileInfo);');
          newLines.push('            if (onFileSelect) onFileSelect(fileInfo);');
          newLines.push('            showMessage(\'error\', `PDF文件 ${file.name} 读取失败`);');
          newLines.push('          } finally {');
          newLines.push('            processedCount++;');
          newLines.push('            checkCompletion();');
          newLines.push('          }');
          newLines.push('        };');
          newLines.push('        reader.onerror = (e) => {');
          newLines.push('          console.error(`读取PDF文件失败: ${file.name}`, e);');
          newLines.push('          addFile(fileInfo);');
          newLines.push('          if (onFileSelect) onFileSelect(fileInfo);');
          newLines.push('          showMessage(\'error\', `PDF文件 ${file.name} 读取失败`);');
          newLines.push('          processedCount++;');
          newLines.push('          checkCompletion();');
          newLines.push('        };');
          newLines.push('        reader.readAsArrayBuffer(file);');
          newLines.push('      } else if ([\'docx\'].includes(ext)) {');
          newLines.push('        // DOCX文件读取内容');
          newLines.push('        const reader = new FileReader();');
          newLines.push('        reader.onload = async (e) => {');
          newLines.push('          try {');
          newLines.push('            const arrayBuffer = e.target?.result as ArrayBuffer;');
          newLines.push('            const result = await mammoth.extractRawText({ arrayBuffer });');
          newLines.push('            console.log(`成功读取DOCX文件内容: ${file.name}`);');
          newLines.push('            addFile({ ...fileInfo, content: result.value });');
          newLines.push('            if (onFileSelect) onFileSelect(fileInfo, result.value);');
          newLines.push('          } catch (err) {');
          newLines.push('            console.error(`读取DOCX文件失败: ${file.name}`, err);');
          newLines.push('            addFile(fileInfo);');
          newLines.push('            if (onFileSelect) onFileSelect(fileInfo);');
          newLines.push('            showMessage(\'error\', `DOCX文件 ${file.name} 读取失败`);');
          newLines.push('          } finally {');
          newLines.push('            processedCount++;');
          newLines.push('            checkCompletion();');
          newLines.push('          }');
          newLines.push('        };');
          newLines.push('        reader.onerror = (e) => {');
          newLines.push('          console.error(`读取DOCX文件失败: ${file.name}`, e);');
          newLines.push('          addFile(fileInfo);');
          newLines.push('          if (onFileSelect) onFileSelect(fileInfo);');
          newLines.push('          showMessage(\'error\', `DOCX文件 ${file.name} 读取失败`);');
          newLines.push('          processedCount++;');
          newLines.push('          checkCompletion();');
          newLines.push('        };');
          newLines.push('        reader.readAsArrayBuffer(file);');
          newLines.push('      } else if ([\'xlsx\'].includes(ext)) {');
          newLines.push('        // XLSX文件读取内容');
          newLines.push('        const reader = new FileReader();');
          newLines.push('        reader.onload = (e) => {');
          newLines.push('          try {');
          newLines.push('            const arrayBuffer = e.target?.result as ArrayBuffer;');
          newLines.push('            const workbook = XLSX.read(arrayBuffer, { type: \'array\' });');
          newLines.push('            let text = \'\';');
          newLines.push('            ');
          newLines.push('            workbook.SheetNames.forEach(sheetName => {');
          newLines.push('              const worksheet = workbook.Sheets[sheetName];');
          newLines.push('              const csv = XLSX.utils.sheet_to_csv(worksheet);');
          newLines.push('              text += `=== 工作表: ${sheetName} ===\\n${csv}\\n\\n`;');
          newLines.push('            });');
          newLines.push('            ');
          newLines.push('            console.log(`成功读取XLSX文件内容: ${file.name}`);');
          newLines.push('            addFile({ ...fileInfo, content: text });');
          newLines.push('            if (onFileSelect) onFileSelect(fileInfo, text);');
          newLines.push('          } catch (err) {');
          newLines.push('            console.error(`读取XLSX文件失败: ${file.name}`, err);');
          newLines.push('            addFile(fileInfo);');
          newLines.push('            if (onFileSelect) onFileSelect(fileInfo);');
          newLines.push('            showMessage(\'error\', `XLSX文件 ${file.name} 读取失败`);');
          newLines.push('          } finally {');
          newLines.push('            processedCount++;');
          newLines.push('            checkCompletion();');
          newLines.push('          }');
          newLines.push('        };');
          newLines.push('        reader.onerror = (e) => {');
          newLines.push('          console.error(`读取XLSX文件失败: ${file.name}`, e);');
          newLines.push('          addFile(fileInfo);');
          newLines.push('          if (onFileSelect) onFileSelect(fileInfo);');
          newLines.push('          showMessage(\'error\', `XLSX文件 ${file.name} 读取失败`);');
          newLines.push('          processedCount++;');
          newLines.push('          checkCompletion();');
          newLines.push('        };');
          newLines.push('        reader.readAsArrayBuffer(file);');
          newLines.push('      } else {');
          newLines.push('        // 其他二进制文件只传递文件信息，不读取内容');
          newLines.push('        console.log(`添加二进制文件: ${file.name}`);');
          newLines.push('        addFile(fileInfo);');
          newLines.push('        if (onFileSelect) onFileSelect(fileInfo);');
          newLines.push('        processedCount++;');
          newLines.push('        checkCompletion();');
          newLines.push('      }');
          
          inBinarySection = false;
          continue;
      }
      }
      
      newLines.push(line);
    }
    
    const updatedContent = newLines.join('\n');
    fs.writeFileSync(uploadPath, updatedContent);
    log('更新 FileUpload.tsx: 添加PDF、DOCX、XLSX文件格式支持');
  } catch (err) {
    error(`更新 FileUpload.tsx 失败: ${err.message}`);
  }
}

// 主函数
function main() {
  log('开始扩展文件格式支持...');
  
  // 备份文件
  const filesToBackup = [
    'src/components/FileUpload/FileUpload.tsx'
  ];
  
  filesToBackup.forEach(filePath => {
    backupFile(path.join(__dirname, filePath));
  });
  
  // 安装依赖
  installDependencies();
  
  // 更新文件
  updateFileUpload();
  
  log('扩展完成！');
  log('请运行以下命令测试：');
  log('  npm run tauri dev');
}

// 运行脚本
main();
