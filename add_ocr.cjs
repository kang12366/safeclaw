const fs = require('fs');
const path = require('path');

console.log('=== 添加 OCR 文字识别功能 ===\n');

const sandboxPath = path.join(__dirname, 'src-tauri', 'src', 'sandbox.rs');
const backupPath = `${sandboxPath}.backup.${Date.now()}`;
fs.copyFileSync(sandboxPath, backupPath);
console.log(`✓ 已备份: sandbox.rs`);

let content = fs.readFileSync(sandboxPath, 'utf8');

// 找到 describe_image 函数的位置
const describeImageStart = content.indexOf('#[command]\npub async fn describe_image(');
const afterDescribeImage = content.indexOf('\n\n#[command]', describeImageStart + 1);
const describeImageEnd = afterDescribeImage > 0 ? afterDescribeImage + 2 : content.length;

const newDescribeImage = `#[command]
pub async fn describe_image(
  imagePath: String,
  fileName: String,
) -> Result<String, String> {
  println!("开始描述图片: {}", fileName);
  println!("图片路径: {}", imagePath);

  // 验证图片路径
  if imagePath.trim().is_empty() {
    println!("图片路径为空");
    return Err("图片路径为空".to_string());
  }

  // 检查文件是否存在
  if !std::path::Path::new(&imagePath).exists() {
    println!("文件不存在: {}", imagePath);
    return Err("文件不存在".to_string());
  }

  // 读取文件内容并转换为 Base64
  let image_data = match fs::read(&imagePath) {
    Ok(bytes) => {
      println!("成功读取文件，大小: {} 字节", bytes.len());
      base64::encode(&bytes)
    },
    Err(e) => {
      println!("读取文件失败: {}", e);
      return Err(format!("读取文件失败: {}", e));
    }
  };

  println!("Base64 数据长度: {} 字符", image_data.len());

  // 构建图片描述请求体
  let request_body = serde_json::json!({
    "model": "llava:latest",
    "prompt": "详细描述这张图片的内容，包括场景、物体、颜色等所有细节。",
    "images": [image_data],
    "stream": false
  });

  println!("请求体大小: {} 字节", serde_json::to_string(&request_body).unwrap().len());

  // 创建 HTTP 客户端
  let client = reqwest::Client::builder()
    .timeout(Duration::from_secs(60))
    .build()
    .map_err(|e| format!("创建 HTTP 客户端失败: {}", e))?;

  // 1. 获取图片描述
  let image_description = match client
    .post("http://localhost:11434/api/generate")
    .json(&request_body)
    .send()
    .await
  {
    Ok(response) => {
      println!("API 响应状态: {}", response.status());

      if response.status().is_success() {
        match response.json::<serde_json::Value>().await {
          Ok(data) => {
            println!("API 返回数据: {:?}", data);

            if let Some(response_text) = data.get("response").and_then(|v| v.as_str()) {
              println!("图片描述成功: {}", response_text);
              response_text.to_string()
            } else {
              println!("API 返回格式错误");
              return Err("API 返回格式错误".to_string());
            }
          }
          Err(e) => {
            println!("解析 API 响应失败: {}", e);
            return Err(format!("解析 API 响应失败: {}", e));
          }
        }
      } else {
        println!("API 请求失败: {}", response.status());
        return Err(format!("API 请求失败: {}", response.status()));
      }
    }
    Err(e) => {
      println!("连接 Ollama API 失败: {}", e);
      let error_str = e.to_string();
      if error_str.contains("connection refused") {
        return Err("无法连接到 Ollama 服务，请确保服务正在运行".to_string());
      } else if error_str.contains("timeout") {
        return Err("连接超时，图片可能太大，请尝试更小的图片".to_string());
      } else {
        return Err(format!("调用 Ollama API 失败: {}", e));
      }
    }
  };

  // 2. 进行 OCR 文字识别
  println!("开始 OCR 文字识别...");

  let ocr_result = match Command::new("tesseract")
    .arg(&imagePath)
    .arg("stdout")
    .arg("-l")
    .arg("chi_sim+eng")
    .output()
  {
    Ok(output) => {
      let stdout = String::from_utf8_lossy(&output.stdout).to_string();
      let stderr = String::from_utf8_lossy(&output.stderr).to_string();

      if !stderr.is_empty() {
        println!("Tesseract stderr: {}", stderr);
      }

      if output.status.success() {
        let text = stdout.trim().to_string();
        println!("OCR 识别成功: {} 个字符", text.len());
        text
      } else {
        println!("OCR 识别失败，退出码: {}", output.status);
        "未识别到文字".to_string()
      }
    }
    Err(e) => {
      println!("OCR 执行失败: {}", e);
      "OCR 功能暂不可用".to_string()
    }
  };

  // 3. 组合结果
  let final_result = if ocr_result == "未识别到文字" || ocr_result == "OCR 功能暂不可用" {
    format!("【图片描述】\n{}\n\n【文字识别】\n{}",
            image_description, ocr_result)
  } else {
    format!("【图片描述】\n{}\n\n【文字识别】\n{}",
            image_description, ocr_result)
  };

  println!("图片处理完成！");
  Ok(final_result)
}`;

// 替换 describe_image 函数
const beforeDescribe = content.substring(0, describeImageStart);
const afterDescribe = content.substring(describeImageEnd);
content = beforeDescribe + newDescribeImage + afterDescribe;

fs.writeFileSync(sandboxPath, content, 'utf8');
console.log('✓ 已修复: sandbox.rs');
console.log('\n添加的功能：');
console.log('1. 图片描述 - 使用 llava 模型描述图片内容');
console.log('2. OCR 文字识别 - 使用 Tesseract 识别图片中的文字');
console.log('3. 组合输出 - 同时展示图片描述和文字识别结果');
