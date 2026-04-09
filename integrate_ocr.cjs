const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// 定义文件路径
const sandboxFilePath = path.join(__dirname, 'src-tauri', 'src', 'sandbox.rs');
const backupFilePath = path.join(__dirname, 'src-tauri', 'src', 'sandbox.rs.backup');

console.log('=== SafeClaw OCR 集成脚本 ===');
console.log('开始集成 Tesseract OCR 功能...');

try {
    // 读取原文件
    console.log('读取原文件...');
    const originalContent = fs.readFileSync(sandboxFilePath, 'utf8');
    console.log('原文件读取成功');

    // 备份原文件
    console.log('备份原文件...');
    fs.writeFileSync(backupFilePath, originalContent);
    console.log('原文件已备份到:', backupFilePath);

    // 检查是否已包含 OCR 功能
    if (originalContent.includes('ocr_image')) {
        console.log('OCR 功能已存在，跳过集成');
        process.exit(0);
    }

    // 构建 ocr_image 函数
    const ocrFunction = `

#[command]
pub async fn ocr_image(
    image_base64: String,
    file_name: String,
) -> Result<String, String> {
    println!("开始 OCR 识别图片: {}", file_name);
    
    // 验证图片数据
    if image_base64.trim().is_empty() {
        println!("图片数据为空");
        return Err("图片数据为空".to_string());
    }
    
    println!("图片数据长度: {} 字符", image_base64.len());
    
    // 创建临时文件
    let temp_dir = std::env::temp_dir().join("safeclaw_ocr");
    if let Err(e) = std::fs::create_dir_all(&temp_dir) {
        println!("创建临时目录失败: {}", e);
        return Err("创建临时目录失败".to_string());
    }
    
    let temp_image_path = temp_dir.join(format!("{}.png", file_name.replace(|c: char| !c.is_alphanumeric(), "_")));
    println!("临时图片路径: {}", temp_image_path.to_string_lossy());
    
    // 解码 Base64 并保存为临时文件
    match base64::decode(&image_base64) {
        Ok(image_data) => {
            if let Err(e) = std::fs::write(&temp_image_path, image_data) {
                println!("写入临时图片失败: {}", e);
                return Err("写入临时图片失败".to_string());
            }
            println!("临时图片写入成功");
        },
        Err(e) => {
            println!("Base64 解码失败: {}", e);
            return Err("Base64 解码失败".to_string());
        }
    }
    
    // 执行 Tesseract OCR
    println!("执行 Tesseract OCR...");
    let output = std::process::Command::new("tesseract")
        .arg(temp_image_path.to_str().ok_or("路径转换失败")?)
        .arg("stdout")
        .output()
        .map_err(|e| format!("执行 Tesseract 失败: {}", e))?;
    
    // 清理临时文件
    if let Err(e) = std::fs::remove_file(&temp_image_path) {
        println!("清理临时文件失败: {}", e);
    }
    
    // 读取 OCR 结果
    let ocr_text = String::from_utf8_lossy(&output.stdout).trim().to_string();
    println!("OCR 识别结果长度: {} 字符", ocr_text.len());
    
    if output.status.success() {
        println!("OCR 识别成功");
        Ok(ocr_text)
    } else {
        let stderr = String::from_utf8_lossy(&output.stderr).trim().to_string();
        println!("OCR 执行失败: {}", stderr);
        Err(format!("OCR 执行失败: {}", stderr))
    }
}
`;

    // 修改 describe_image 函数，集成 OCR 功能
    const modifiedDescribeImage = originalContent.replace(
        /(\#[command]\s+pub async fn describe_image\(.*?\)\s*->\s*Result<String,\s*String>\s*\{[\s\S]*?)(^\s*Ok\(response_text\.to_string\(\)\))([\s\S]*?\})/m,
        (match, before, okLine, after) => {
            return `${before}
    // 尝试进行 OCR 文字识别
    let ocr_result = match ocr_image(image_base64.clone(), file_name.clone()).await {
        Ok(text) => {
            if !text.trim().is_empty() {
                println!("OCR 识别到文字");
                Some(text)
            } else {
                println!("OCR 未识别到文字");
                None
            }
        },
        Err(e) => {
            println!("OCR 失败: {}", e);
            None
        }
    };
    
    // 合并视觉描述和 OCR 文字
    let final_description = if let Some(ocr_text) = ocr_result {
        format!("整体描述:\n{}\n\n识别到的文字:\n{}", response_text, ocr_text)
    } else {
        response_text.to_string()
    };
    
    println!("图片描述生成成功: {}", file_name);
    println!("完整响应内容: {}", final_description);
    Ok(final_description)${after}`;
        }
    );

    // 确保文件包含必要的导入
    let finalContent = modifiedDescribeImage;
    if (!finalContent.includes('use base64::decode;')) {
        finalContent = finalContent.replace(
            'use std::sync::Mutex;',
            'use std::sync::Mutex;\nuse base64::decode;'
        );
    }

    // 写入修改后的文件
    console.log('写入修改后的文件...');
    fs.writeFileSync(sandboxFilePath, finalContent);
    console.log('文件写入成功');

    // 验证修改是否成功
    const modifiedContent = fs.readFileSync(sandboxFilePath, 'utf8');
    if (modifiedContent.includes('ocr_image') && modifiedContent.includes('OCR 识别到文字')) {
        console.log('✅ OCR 功能集成成功！');
        console.log('\n接下来请：');
        console.log('1. 确保已安装 Tesseract OCR:');
        console.log('   - 安装路径:', 'C:\\Users\\kang\\Desktop\\module0_scaffold\\tesseract-ocr-setup-3.02.02.exe');
        console.log('   - 安装后请将 Tesseract 添加到系统 PATH');
        console.log('2. 重启 SafeClaw 应用');
        console.log('3. 测试图片描述功能，现在应该能识别图片中的文字了！');
    } else {
        console.error('❌ OCR 功能集成失败');
        // 恢复原文件
        fs.writeFileSync(sandboxFilePath, originalContent);
        console.log('已恢复原文件');
    }

} catch (error) {
    console.error('❌ 集成过程中发生错误:', error.message);
    process.exit(1);
}
