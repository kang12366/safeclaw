use tauri::{command, Manager};
use std::time::Duration;
use std::process::{Command, Stdio};
use std::fs;
use std::path::Path;
use std::sync::Mutex;
use tokio::process::Command as AsyncCommand;

static LAST_WORKING_DIR: Mutex<Option<String>> = Mutex::new(None);

#[command]
pub async fn test_image_processing(
  imagePath: String,
  fileName: String,
) -> Result<String, String> {
  println!("=== 测试图片处理 ===");
  println!("图片路径: {}", imagePath);
  println!("文件名: {}", fileName);

  if !std::path::Path::new(&imagePath).exists() {
    return Err(format!("文件不存在: {}", imagePath));
  }

  let metadata = fs::metadata(&imagePath).map_err(|e| format!("读取文件元数据失败: {}", e))?;
  println!("文件大小: {} 字节", metadata.len());

  Ok(format!("测试成功: 文件 {} 存在，大小 {} 字节", fileName, metadata.len()))
}

#[command]
pub async fn describe_image(
  imagePath: String,
  fileName: String,
) -> Result<String, String> {
  println!("开始描述图片: {}", fileName);
  println!("图片路径: {}", imagePath);

  if imagePath.trim().is_empty() {
    println!("图片路径为空");
    return Err("图片路径为空".to_string());
  }

  if !std::path::Path::new(&imagePath).exists() {
    println!("文件不存在: {}", imagePath);
    return Err("文件不存在".to_string());
  }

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

  let request_body = serde_json::json!({
    "model": "llava:latest",
    "prompt": "详细描述这张图片的内容，包括场景、物体、颜色等所有细节。",
    "images": [image_data],
    "stream": false
  });

  println!("请求体大小: {} 字节", serde_json::to_string(&request_body).unwrap().len());

  let client = reqwest::Client::builder()
    .timeout(Duration::from_secs(60))
    .build()
    .map_err(|e| format!("创建 HTTP 客户端失败: {}", e))?;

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

  Ok(image_description)
}

#[command]
pub async fn proxy_fetch(url: String, method: String, body: Option<String>) -> Result<String, String> {
  println!("代理请求: {} {}", method, url);

  let client = reqwest::Client::builder()
    .timeout(Duration::from_secs(60))
    .danger_accept_invalid_certs(true)
    .build()
    .map_err(|e| format!("创建 HTTP 客户端失败: {}", e))?;

  let mut request_builder = match method.to_uppercase().as_str() {
    "GET" => client.get(&url),
    "POST" => client.post(&url),
    "PUT" => client.put(&url),
    "DELETE" => client.delete(&url),
    _ => return Err(format!("不支持的 HTTP 方法: {}", method)),
  };

  if let Some(body_content) = body {
    println!("请求体: {}", body_content);
    request_builder = request_builder.body(body_content);
  }

  match request_builder.send().await {
    Ok(response) => {
      let status = response.status();
      let text = response.text().await.map_err(|e| format!("读取响应失败: {}", e))?;
      println!("响应状态: {}, 内容长度: {}", status, text.len());

      if status.is_success() {
        Ok(text)
      } else {
        Err(format!("HTTP 错误: {} - {}", status, text))
      }
    }
    Err(e) => {
      println!("请求失败详细: {:?}", e);
      Err(format!("请求失败: {}", e))
    }
  }
}

#[command]
pub async fn execute_python(code: String, app_handle: tauri::AppHandle) -> Result<String, String> {
    println!("执行 Python 代码，长度: {} 字符", code.len());

    let temp_dir = app_handle.path().app_data_dir()
        .map_err(|e| format!("获取应用数据目录失败: {}", e))?
        .join("temp");

    if let Err(e) = std::fs::create_dir_all(&temp_dir) {
        println!("创建临时目录失败: {}", e);
        return Err(format!("创建临时目录失败: {}", e));
    }

    println!("使用沙箱目录: {}", temp_dir.to_string_lossy());

    let script_path = temp_dir.join(format!("safeclaw_script_{}.py", std::process::id()));

    let write_result = std::fs::write(&script_path, &code);
    if let Err(e) = write_result {
        println!("写入 Python 脚本失败: {}", e);
        return Err(format!("写入脚本文件失败: {}", e));
    }

    println!("脚本路径: {:?}", script_path);

    let output = Command::new("python")
        .arg(script_path.to_str().unwrap())
        .current_dir(&temp_dir)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .output();

    let result = match output {
        Ok(output) => {
            let stdout = String::from_utf8_lossy(&output.stdout).to_string();
            let stderr = String::from_utf8_lossy(&output.stderr).to_string();

            println!("Python stdout: {}", stdout);
            if !stderr.is_empty() {
                println!("Python stderr: {}", stderr);
            }

            if output.status.success() {
                Ok(stdout)
            } else {
                Err(format!("Python 执行失败: {}\n{}", stderr, stdout))
            }
        }
        Err(e) => {
            println!("启动 Python 失败: {}", e);
            Err(format!("启动 Python 解释器失败: {}", e))
        }
    };

    let _ = std::fs::remove_file(&script_path);

    result
}

#[command]
pub async fn preview_excel(file_path: String, max_rows: u32) -> Result<String, String> {
    println!("开始预览 Excel 文件: {}", file_path);
    
    if !std::path::Path::new(&file_path).exists() {
        println!("文件不存在: {}", file_path);
        return Err("文件不存在".to_string());
    }
    
    // 使用 Python 读取 Excel 文件的完整数据
    let python_code = "import pandas as pd\nimport json\n\ntry:\n    # 读取 Excel 文件\n    df = pd.read_excel(r'"
        .to_string()
        + &file_path.replace('\\', "\\\\")
        + "', nrows="
        + &max_rows.to_string()
        + ")\n    \n    # 获取数据大小信息
    info = f\"File: {df.shape[0]} rows × {df.shape[1]} columns\\n\"\n    info += f\"Columns: {', '.join(df.columns.tolist())}\\n\\n\"\n    \n    # 将数据转换为 JSON 格式（支持完整数据传输）\n    data_json = df.to_json(orient='records', force_ascii=False)\n    \n    # 输出信息和数据\n    print(info + data_json)\nexcept Exception as e:\n    print(f\"读取 Excel 文件失败: {str(e)}\")";
    
    
    let output = Command::new("python")
        .arg("-c")
        .arg(&python_code)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .output();
    
    match output {
        Ok(output) => {
            let stdout = String::from_utf8_lossy(&output.stdout).to_string();
            let stderr = String::from_utf8_lossy(&output.stderr).to_string();
            
            println!("Python stdout: {}", stdout);
            if !stderr.is_empty() {
                println!("Python stderr: {}", stderr);
            }
            
            if output.status.success() {
                Ok(stdout)
            } else {
                Err(format!("Python 执行失败: {}\n{}", stderr, stdout))
            }
        }
        Err(e) => {
            println!("启动 Python 失败: {}", e);
            Err(format!("启动 Python 解释器失败: {}", e))
        }
    }
}

#[command]
pub async fn ocr_image(imagePath: String) -> Result<String, String> {
  println!("开始 OCR 文字识别: {}", imagePath);

  if imagePath.trim().is_empty() {
    println!("图片路径为空");
    return Err("图片路径为空".to_string());
  }

  if !std::path::Path::new(&imagePath).exists() {
    println!("文件不存在: {}", imagePath);
    return Err("文件不存在".to_string());
  }

  println!("执行 Tesseract OCR...");
  let output = AsyncCommand::new("tesseract")
    .arg(&imagePath)
    .arg("stdout")
    .arg("-l")
    .arg("chi_sim+eng")
    .output()
    .await
    .map_err(|e| {
      println!("Tesseract 执行失败: {}", e);
      if e.to_string().contains("not found") || e.to_string().contains("找不到") {
        format!("Tesseract OCR 未安装或不在 PATH 中")
      } else {
        format!("OCR 执行失败: {}", e)
      }
    })?;

  let stdout = String::from_utf8_lossy(&output.stdout).to_string();
  let stderr = String::from_utf8_lossy(&output.stderr).to_string();

  if !stderr.is_empty() {
    println!("Tesseract stderr: {}", stderr);
  }

  if output.status.success() {
    let text = stdout.trim().to_string();
    if text.is_empty() {
      println!("OCR 未识别到文字");
      Ok("未识别到文字".to_string())
    } else {
      println!("OCR 识别成功: {} 个字符", text.len());
      Ok(text)
    }
  } else {
    println!("OCR 识别失败，退出码: {}", output.status);
    Err(format!("OCR 识别失败: {}", stderr))
  }
}

#[command]
pub async fn describe_image_with_ocr(
  imagePath: String,
  fileName: String,
) -> Result<String, String> {
  println!("=== 开始完整图片分析（描述+OCR）===");
  println!("图片路径: {}", imagePath);
  println!("文件名: {}", fileName);

  if imagePath.trim().is_empty() {
    println!("图片路径为空");
    return Err("图片路径为空".to_string());
  }

  if !std::path::Path::new(&imagePath).exists() {
    println!("文件不存在: {}", imagePath);
    return Err("文件不存在".to_string());
  }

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

  let request_body = serde_json::json!({
    "model": "llava:latest",
    "prompt": "详细描述这张图片的内容，包括场景、物体、颜色等所有细节。",
    "images": [image_data],
    "stream": false
  });

  println!("请求体大小: {} 字节", serde_json::to_string(&request_body).unwrap().len());

  let client = reqwest::Client::builder()
    .timeout(Duration::from_secs(60))
    .build()
    .map_err(|e| format!("创建 HTTP 客户端失败: {}", e))?;

  println!("调用 Ollama API 获取图片描述...");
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

  println!("调用 Tesseract OCR...");
  let ocr_result = match AsyncCommand::new("tesseract")
    .arg(&imagePath)
    .arg("stdout")
    .arg("-l")
    .arg("chi_sim+eng")
    .output()
    .await
  {
    Ok(output) => {
      let stdout = String::from_utf8_lossy(&output.stdout).to_string();
      let stderr = String::from_utf8_lossy(&output.stderr).to_string();

      if !stderr.is_empty() {
        println!("Tesseract stderr: {}", stderr);
      }

      if output.status.success() {
        let text = stdout.trim().to_string();
        if text.is_empty() {
          println!("OCR 未识别到文字");
          None
        } else {
          println!("OCR 识别成功: {} 个字符", text.len());
          Some(text)
        }
      } else {
        println!("OCR 识别失败，退出码: {}", output.status);
        None
      }
    }
    Err(e) => {
      println!("OCR 执行失败: {}", e);
      None
    }
  };

  let final_result = if let Some(ocr_text) = ocr_result {
    format!("【图片内容描述】\n{}\n\n【图片文字识别】\n{}", image_description, ocr_text)
  } else {
    format!("【图片内容描述】\n{}\n\n【图片文字识别】\n未识别到文字（或 OCR 不可用）", image_description)
  };

  println!("图片分析完成！");
  Ok(final_result)
}

#[command]
pub async fn open_temp_dir(app_handle: tauri::AppHandle) -> Result<String, String> {
    println!("开始打开沙箱临时目录");

    let target_dir = if let Some(dir_str) = LAST_WORKING_DIR.lock().unwrap().clone() {
        println!("使用最近一次工作目录: {}", dir_str);
        std::path::PathBuf::from(dir_str)
    } else {
        let temp_dir = app_handle.path().app_data_dir()
            .map_err(|e| format!("获取应用数据目录失败: {}", e))?
            .join("temp");

        if let Err(e) = std::fs::create_dir_all(&temp_dir) {
            println!("创建临时目录失败: {}", e);
            return Err(format!("创建临时目录失败: {}", e));
        }

        println!("使用默认沙箱目录: {}", temp_dir.to_string_lossy());
        temp_dir
    };

    println!("打开目录: {}", target_dir.to_string_lossy());

    let result = if cfg!(target_os = "windows") {
        std::process::Command::new("explorer")
            .arg(target_dir.to_str().ok_or("路径转换失败")?)
            .spawn()
            .map_err(|e| format!("执行 explorer 失败: {}", e))
    } else if cfg!(target_os = "macos") {
        std::process::Command::new("open")
            .arg(target_dir.to_str().ok_or("路径转换失败")?)
            .spawn()
            .map_err(|e| format!("执行 open 失败: {}", e))
    } else {
        std::process::Command::new("xdg-open")
            .arg(target_dir.to_str().ok_or("路径转换失败")?)
            .spawn()
            .map_err(|e| format!("执行 xdg-open 失败: {}", e))
    };

    match result {
        Ok(_) => {
            println!("成功打开沙箱目录");
            Ok("成功打开沙箱目录".to_string())
        },
        Err(e) => {
            println!("打开沙箱目录失败: {}", e);
            Err(e)
        }
    }
}

#[command]
pub async fn get_temp_dir(app_handle: tauri::AppHandle) -> Result<String, String> {
    println!("开始获取临时目录路径");

    let temp_dir = app_handle.path().app_data_dir()
        .map_err(|e| format!("获取应用数据目录失败: {}", e))?
        .join("temp");

    if let Err(e) = std::fs::create_dir_all(&temp_dir) {
        println!("创建临时目录失败: {}", e);
        return Err(format!("创建临时目录失败: {}", e));
    }

    println!("临时目录: {}", temp_dir.to_string_lossy());
    Ok(temp_dir.to_string_lossy().to_string())
}

fn extract_file_name_from_code(code: &str) -> Option<String> {
    // 从代码中提取文件名，例如：pd.read_excel('文件名.xlsx')
    if let Some(start) = code.find("pd.read_excel('") {
        let start = start + 15;
        if let Some(end) = code[start..].find('\'') {
            return Some(code[start..start + end].to_string());
        }
    }
    if let Some(start) = code.find("pd.read_excel(\"") {
        let start = start + 15;
        if let Some(end) = code[start..].find('"') {
            return Some(code[start..start + end].to_string());
        }
    }
    None
}

fn find_uploaded_file(file_name: &str) -> Option<std::path::PathBuf> {
    // 在常见的上传目录中查找文件
    let search_dirs = [
        std::env::temp_dir(),
        std::env::current_dir().ok()?,
    ];
    
    for dir in &search_dirs {
        let file_path = dir.join(file_name);
        if file_path.exists() {
            return Some(file_path);
        }
    }
    
    None
}

