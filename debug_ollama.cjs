const http = require('http');

console.log('=== 诊断 Ollama 服务和 API ===');
console.log('');

// 1. 测试 Ollama 服务是否运行
console.log('1. 测试 Ollama 服务连接...');

const options = {
  hostname: 'localhost',
  port: 11434,
  path: '/api/tags',
  method: 'GET'
};

const req = http.request(options, (res) => {
  console.log(`   Ollama 服务状态: ${res.statusCode}`);
  
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    try {
      const json = JSON.parse(data);
      console.log('   可用模型:', json.models.map(m => m.name));
      console.log('');
      
      // 2. 测试图片生成（使用简单文本）
      testImageGeneration();
    } catch (e) {
      console.log('   解析响应失败:', e);
      console.log('   响应:', data);
    }
  });
});

req.on('error', (e) => {
  console.error('   连接失败:', e.message);
  console.error('   请确保 Ollama 服务正在运行: ollama serve');
});

req.end();

// 测试图片生成功能
function testImageGeneration() {
  console.log('2. 测试 Ollama API 调用（文本模式）...');
  
  const postData = JSON.stringify({
    model: 'llava:latest',
    prompt: 'Hello',
    stream: false
  });
  
  const postOptions = {
    hostname: 'localhost',
    port: 11434,
    path: '/api/generate',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(postData)
    }
  };
  
  const postReq = http.request(postOptions, (res) => {
    console.log(`   API 响应状态: ${res.statusCode}`);
    
    let data = '';
    res.on('data', (chunk) => {
      data += chunk;
    });
    
    res.on('end', () => {
      try {
        const json = JSON.parse(data);
        if (json.response) {
          console.log('   API 响应正常:', json.response.substring(0, 50) + '...');
        } else {
          console.log('   API 响应:', json);
        }
        console.log('');
        console.log('=== 诊断完成 ===');
        console.log('');
        console.log('如果以上测试都正常，问题可能在 Tauri 应用的代码中。');
        console.log('请检查:');
        console.log('1. 浏览器控制台的详细错误信息');
        console.log('2. Tauri 应用的日志输出');
      } catch (e) {
        console.log('   解析响应失败:', e);
        console.log('   响应:', data);
      }
    });
  });
  
  postReq.on('error', (e) => {
    console.error('   API 调用失败:', e.message);
  });
  
  postReq.write(postData);
  postReq.end();
}
