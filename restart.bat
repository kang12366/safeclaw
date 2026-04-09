@echo off
echo === 完全清理和重启 SafeClaw ===

echo.
echo 1. 杀掉所有相关进程...
taskkill /F /IM safeclaw.exe 2>nul
taskkill /F /IM node.exe 2>nul

echo.
echo 2. 等待进程完全退出...
timeout /t 3 /nobreak >nul

echo.
echo 3. 删除缓存目录...
if exist "src-tauri\target" rmdir /s /q "src-tauri\target"
if exist "dist" rmdir /s /q "dist"
if exist ".vite" rmdir /s /q ".vite"

echo.
echo 4. 清理完成！现在启动应用...
echo.
pause

npm run tauri dev
