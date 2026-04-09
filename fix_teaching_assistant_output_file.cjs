const fs = require('fs');
const path = require('path');

// 日志函数
function log(message) {
    console.log(`[${new Date().toLocaleString()}] ${message}`);
}

// 备份文件函数
function backupFile(filePath) {
    if (fs.existsSync(filePath)) {
        const backupPath = `${filePath}.backup.${Date.now()}`;
        fs.copyFileSync(filePath, backupPath);
        log(`已备份文件: ${filePath} -> ${backupPath}`);
        return backupPath;
    }
    return null;
}

// 修改 codeGen.ts 文件
function modifyCodeGen() {
    const codeGenPath = path.join(__dirname, 'src', 'services', 'codeGen.ts');
    
    if (!fs.existsSync(codeGenPath)) {
        log(`错误: 文件不存在 ${codeGenPath}`);
        return false;
    }
    
    // 备份文件
    backupFile(codeGenPath);
    
    let content = fs.readFileSync(codeGenPath, 'utf8');
    
    // 查找教学辅助模板的位置
    const teachingAssistStart = content.indexOf("teaching_assist: {");
    if (teachingAssistStart === -1) {
        log('错误: 未找到教学辅助模板');
        return false;
    }
    
    // 找到模板结束位置
    let bracketCount = 0;
    let teachingAssistEnd = teachingAssistStart;
    
    for (let i = teachingAssistStart; i < content.length; i++) {
        const char = content[i];
        
        if (char === '{') {
            bracketCount++;
        } else if (char === '}') {
            bracketCount--;
            if (bracketCount === 0) {
                teachingAssistEnd = i + 1;
                break;
            }
        }
    }
    
    if (teachingAssistEnd === teachingAssistStart) {
        log('错误: 无法找到教学辅助模板结束位置');
        return false;
    }
    
    // 构建新的教学辅助模板
    const newTeachingAssistTemplate = `teaching_assist: {
    name: '教学辅助',
    systemPrompt: \`你是一个教学数据分析助手。请生成 Python 代码来分析 Excel 成绩文件并保存结果。

【文件信息】
文件路径: {file_path}
文件名: {file_name}

【强制要求】
1. 直接使用上述文件路径读取 Excel 文件，禁止硬编码路径！
2. 使用 pandas 的 read_excel 读取文件
3. 代码必须包含错误处理
4. 【重要】分析完成后必须保存结果到新文件！
5. 【重要】代码执行成功后必须打印生成的文件路径，格式为: "生成文件路径: /完整/文件/路径.xlsx"

【代码模板】
import pandas as pd
import os
from datetime import datetime

# 使用用户上传的文件路径
input_file = "{file_path}"

# 检查文件是否存在
if not os.path.exists(input_file):
    print(f"错误：文件不存在 {input_file}")
else:
    # 读取 Excel 文件
    df = pd.read_excel(input_file)
    
    print(f"成功读取文件：{input_file}")
    print(f"数据形状: {df.shape}")
    print(f"列名: {list(df.columns)}")
    
    # 自动识别成绩列
    score_columns = [col for col in df.columns if any(keyword in str(col).lower() for keyword in ['成绩', '分数', 'score', 'grade', '分'])]
    
    # 创建结果 DataFrame
    result_data = {"指标": [], "值": []}
    
    if score_columns:
        score_col = score_columns[0]
        scores = df[score_col].dropna()
        
        result_data["指标"].extend(["平均分", "最高分", "最低分", "及格率", "总人数"])
        result_data["值"].extend([
            f"{scores.mean():.2f}",
            f"{scores.max():.2f}",
            f"{scores.min():.2f}",
            f"{(scores >= 60).sum() / len(scores) * 100:.1f}%",
            str(len(scores))
        ])
        
        # 【重要】不输出纯文本统计结果到控制台，仅用于调试
        print(f"\\n=== {score_col} 统计分析（调试信息）===")
        print(f"平均分: {scores.mean():.2f}")
        print(f"最高分: {scores.max():.2f}")
        print(f"最低分: {scores.min():.2f}")
        print(f"及格率(>=60分): {(scores >= 60).sum() / len(scores) * 100:.1f}%")
        print(f"总人数: {len(scores)}")
    
    # 生成输出文件名
    base_name = os.path.splitext(os.path.basename(input_file))[0]
    output_file = os.path.join(".", f"{base_name}_分析结果.xlsx")
    
    # 保存结果到新文件
    result_df = pd.DataFrame(result_data)
    with pd.ExcelWriter(output_file, engine='openpyxl') as writer:
        df.to_excel(writer, sheet_name='原始数据', index=False)
        result_df.to_excel(writer, sheet_name='统计分析', index=False)
    
    # 获取完整路径用于显示
    abs_output = os.path.abspath(output_file)
    # 【重要】按照固定格式打印生成的文件路径，供前端解析
    print(f"生成文件路径: {abs_output}")\`,
    filePattern: /成绩|教学辅助|统计成绩|作业统计|成绩数据|成绩分析/,
  }`;
    
    // 替换内容
    const newContent = content.substring(0, teachingAssistStart) + newTeachingAssistTemplate + content.substring(teachingAssistEnd);
    
    fs.writeFileSync(codeGenPath, newContent, 'utf8');
    log('成功修改 codeGen.ts 文件');
    return true;
}

// 修改 ChatContext.tsx 文件
function modifyChatContext() {
    const chatContextPath = path.join(__dirname, 'src', 'contexts', 'ChatContext.tsx');
    
    if (!fs.existsSync(chatContextPath)) {
        log(`错误: 文件不存在 ${chatContextPath}`);
        return false;
    }
    
    // 备份文件
    backupFile(chatContextPath);
    
    let content = fs.readFileSync(chatContextPath, 'utf8');
    
    // 查找 executeCode 函数的开始位置
    const executeCodeStart = content.indexOf("const executeCode = async (code: string, _prompt: string) => {");
    if (executeCodeStart === -1) {
        log('错误: 未找到 executeCode 函数');
        return false;
    }
    
    // 找到函数结束位置
    let bracketCount = 0;
    let executeCodeEnd = executeCodeStart;
    
    for (let i = executeCodeStart; i < content.length; i++) {
        const char = content[i];
        
        if (char === '{') {
            bracketCount++;
        } else if (char === '}') {
            bracketCount--;
            if (bracketCount === 0) {
                executeCodeEnd = i + 1;
                break;
            }
        }
    }
    
    if (executeCodeEnd === executeCodeStart) {
        log('错误: 无法找到 executeCode 函数结束位置');
        return false;
    }
    
    // 构建新的 executeCode 函数（使用字符串拼接避免转义问题）
    const newExecuteCode = [
        "const executeCode = async (code: string, _prompt: string) => {",
        "    console.log('=== 开始执行代码 ===');",
        "    console.log('执行代码:', code);",
        "    ",
        "    try {",
        "      // 分析代码操作摘要",
        "      const action = codeGenService.analyzeCodeAction(code);",
        "      ",
        "      // 弹出确认对话框",
        "      const confirmed = await dialog.confirm(`即将${action}，是否继续？`);",
        "      ",
        "      if (!confirmed) {",
        "        console.log('用户取消代码执行');",
        "        const cancelMessage: Message = {",
        "          id: (Date.now() + 1).toString(),",
        "          type: 'assistant',",
        "          content: '代码执行已取消',",
        "          timestamp: new Date()",
        "        };",
        "        setMessages(prev => [...prev, cancelMessage]);",
        "        return;",
        "      }",
        "      ",
        "      // 添加代码执行消息",
        "      const codeMessage: Message = {",
        "        id: (Date.now() + 1).toString(),",
        "        type: 'assistant',",
        "        content: '```python\\n' + code + '\\n```',",
        "        timestamp: new Date()",
        "      };",
        "      setMessages(prev => [...prev, codeMessage]);",
        "      ",
        "      // 执行代码（最多重试3次）",
        "      let result = '';",
        "      let currentCode = code;",
        "      let retryCount = 0;",
        "      const maxRetries = 3;",
        "      ",
        "      while (retryCount < maxRetries) {",
        "        try {",
        "          console.log(`执行代码，尝试 ${retryCount + 1}/${maxRetries}`);",
        "          // 检查 Tauri 环境",
        "          if (!isTauriEnvironment()) {",
        "            throw new Error('必须在 Tauri 环境中执行代码');",
        "          }",
        "          result = await invoke('execute_python', { code: currentCode });",
        "          console.log('代码执行成功:', result);",
        "          break;",
        "        } catch (error) {",
        "          retryCount++;",
        "          console.error(`代码执行失败 (${retryCount}/${maxRetries}):`, error);",
        "          ",
        "          // 获取完整的错误信息",
        "          let errorMessage = '';",
        "          if (error instanceof Error) {",
        "            errorMessage = error.message;",
        "            console.error('错误详情:', error.stack);",
        "          } else {",
        "            errorMessage = String(error);",
        "          }",
        "          ",
        "          if (retryCount >= maxRetries) {",
        "            // 抛出包含完整错误信息的异常",
        "            throw new Error(`代码执行失败: ${errorMessage}`);",
        "          }",
        "          ",
        "          // 尝试修复代码",
        "          console.log('尝试修复代码...');",
        "          try {",
        "            currentCode = await codeGenService.fixCode(currentCode, errorMessage);",
        "            console.log('代码修复成功');",
        "          } catch (fixError) {",
        "            console.error('代码修复失败:', fixError);",
        "            throw new Error(`代码修复失败: ${fixError instanceof Error ? fixError.message : String(fixError)}`);",
        "          }",
        "        }",
        "      }",
        "      ",
        "      // 添加执行结果消息",
        "      let resultContent = '代码执行成功！\\n\\n';",
        "      ",
        "      // 解析生成的文件路径",
        "      const filePathMatch = result.match(/生成文件路径:\\s*(.+)/);",
        "      let generatedFilePath = null;",
        "      ",
        "      if (filePathMatch && filePathMatch[1]) {",
        "        generatedFilePath = filePathMatch[1].trim();",
        "        console.log('解析到生成的文件路径:', generatedFilePath);",
        "      }",
        "      ",
        "      // 如果是教学辅助相关的代码（包含成绩统计），显示下载提示",
        "      if (_prompt.includes('成绩') || _prompt.includes('教学辅助') || _prompt.includes('统计') || generatedFilePath) {",
        "        if (generatedFilePath) {",
        "          resultContent += '📊 统计结果已生成！\\n\\n';",
        "          resultContent += '\\n\\n💾 文件信息：\\n';",
        "          resultContent += '生成的文件：' + path.basename(generatedFilePath) + '\\n';",
        "          resultContent += '文件路径：' + generatedFilePath + '\\n\\n';",
        "          ",
        "          // 添加下载按钮提示",
        "          resultContent += '\\n\\n🖱️ 操作选项：\\n';",
        "          resultContent += '• 点击下方按钮打开文件所在目录\\n';",
        "          resultContent += '• 或手动前往沙箱临时目录查看文件\\n\\n';",
        "          ",
        "          // 尝试打开临时目录",
        "          try {",
        "            await invoke('open_temp_dir');",
        "            resultContent += '✅ 已为您打开文件所在目录\\n';",
        "          } catch (error) {",
        "            console.error('打开临时目录失败:', error);",
        "            resultContent += '⚠️ 无法自动打开目录，请手动前往沙箱临时目录查看\\n';",
        "          }",
        "        } else {",
        "          resultContent += '代码执行成功，但未找到生成的文件路径\\n\\n';",
        "          resultContent += '请检查代码是否正确输出了文件路径\\n';",
        "        }",
        "      } else {",
        "        // 普通代码执行结果",
        "        resultContent += result + '\\n\\n';",
        "        ",
        "        // 如果代码涉及文件操作，提示用户文件位置",
        "        if (code.includes('open(') || code.includes('write') || code.includes('save') || code.includes('file') || code.includes('mkdir')) {",
        "          try {",
        "            const tempDir = await invoke('get_temp_dir');",
        "            resultContent += '\\n\\n📁 文件保存位置：\\n';",
        "            resultContent += '生成的文件保存在：' + tempDir;",
        "          } catch (error) {",
        "            console.error('获取临时目录失败:', error);",
        "            resultContent += '\\n\\n📁 文件保存位置提示：\\n';",
        "            resultContent += '生成的文件保存在沙箱临时目录中。\\n';",
        "            resultContent += '在 Windows 上：%APPDATA%\\\\SafeClaw\\\\temp\\n';",
        "            resultContent += '在 macOS 上：~/Library/Application Support/SafeClaw/temp\\n';",
        "            resultContent += '在 Linux 上：~/.config/safeclaw/temp';",
        "          }",
        "        }",
        "      }",
        "      ",
        "      const resultMessage: Message = {",
        "        id: (Date.now() + 2).toString(),",
        "        type: 'assistant',",
        "        content: resultContent,",
        "        timestamp: new Date()",
        "      };",
        "      setMessages(prev => [...prev, resultMessage]);",
        "      ",
        "    } catch (error) {",
        "      console.error('代码执行最终失败:', error);",
        "      console.error('错误堆栈:', error instanceof Error ? error.stack : null);",
        "      ",
        "      // 添加详细的错误消息",
        "      let errorContent = '代码执行遇到问题：\\n\\n';",
        "      ",
        "      if (error instanceof Error) {",
        "        errorContent += '错误信息: ' + error.message + '\\n\\n';",
        "        if (error.stack) {",
        "          errorContent += '错误详情:\\n```\\n' + error.stack + '\\n```\\n';",
        "        }",
        "      } else {",
        "        errorContent += '错误信息: ' + String(error) + '\\n';",
        "      }",
        "      ",
        "      errorContent += '\\n请检查代码逻辑或查看控制台日志获取更多信息。';",
        "      ",
        "      const errorMessage: Message = {",
        "        id: (Date.now() + 2).toString(),",
        "        type: 'assistant',",
        "        content: errorContent,",
        "        timestamp: new Date()",
        "      };",
        "      ",
        "      setMessages(prev => [...prev, errorMessage]);",
        "    }",
        "  };"
    ].join('\n');
    
    // 替换内容
    const newContent = content.substring(0, executeCodeStart) + newExecuteCode + content.substring(executeCodeEnd);
    
    fs.writeFileSync(chatContextPath, newContent, 'utf8');
    log('成功修改 ChatContext.tsx 文件');
    return true;
}

// 主函数
function main() {
    log('开始执行教学辅助功能输出文件修改脚本');
    
    try {
        // 修改 codeGen.ts
        const codeGenSuccess = modifyCodeGen();
        
        // 修改 ChatContext.tsx
        const chatContextSuccess = modifyChatContext();
        
        if (codeGenSuccess && chatContextSuccess) {
            log('✅ 所有文件修改完成！');
            log('');
            log('修改内容总结：');
            log('1. 修改了 codeGen.ts 中的教学辅助系统提示词');
            log('   - 要求生成的 Python 代码必须输出固定格式的文件路径');
            log('   - 确保统计结果保存到 Excel 文件');
            log('');
            log('2. 修改了 ChatContext.tsx 中的 executeCode 方法');
            log('   - 解析 Python 代码输出的文件路径');
            log('   - 为教学辅助功能添加了下载/打开目录的提示');
            log('   - 自动调用 open_temp_dir 打开文件所在目录');
            log('');
            log('请重启应用后测试教学辅助功能！');
        } else {
            log('❌ 文件修改失败，请检查错误信息');
            process.exit(1);
        }
    } catch (error) {
        log(`❌ 执行过程中发生错误: ${error.message}`);
        process.exit(1);
    }
}

// 运行脚本
main();
