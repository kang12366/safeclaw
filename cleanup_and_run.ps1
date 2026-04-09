# 清理所有占用端口的进程
Write-Host "=== 清理进程 ===" -ForegroundColor Cyan

# 杀掉所有 safeclaw 进程
$safeclawProcesses = Get-Process -Name "safeclaw" -ErrorAction SilentlyContinue
if ($safeclawProcesses) {
    Write-Host "找到 $($safeclawProcesses.Count) 个 safeclaw 进程" -ForegroundColor Yellow
    foreach ($proc in $safeclawProcesses) {
        Write-Host "  终止进程: PID=$($proc.Id)" -ForegroundColor Yellow
        Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
    }
}

# 杀掉占用端口 1420 的进程
$connections = netstat -ano | findstr :1420
if ($connections) {
    Write-Host "找到占用端口 1420 的连接:" -ForegroundColor Yellow
    $connections | ForEach-Object {
        $parts = $_ -split '\s+'
        $pid = $parts[-1]
        Write-Host "  终止进程: PID=$pid" -ForegroundColor Yellow
        Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue
    }
}

# 杀掉 node 进程（vite 开发服务器）
$nodeProcesses = Get-Process -Name "node" -ErrorAction SilentlyContinue | Where-Object {
    $_.CommandLine -like "*vite*" -or $_.CommandLine -like "*tsc*"
}
if ($nodeProcesses) {
    Write-Host "找到 $($nodeProcesses.Count) 个相关 node 进程" -ForegroundColor Yellow
    foreach ($proc in $nodeProcesses) {
        Write-Host "  终止进程: PID=$($proc.Id)" -ForegroundColor Yellow
        Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
    }
}

Start-Sleep -Seconds 2

Write-Host "清理完成！" -ForegroundColor Green
Write-Host ""
Write-Host "现在可以运行: npm run tauri dev" -ForegroundColor Cyan
