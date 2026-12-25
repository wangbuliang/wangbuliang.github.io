@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo ================================================
echo   Violet 博客 · 统一云端管理后台
echo ================================================
echo.
echo [1/3] 正在拉取线上最新数据到本地仓库...
git pull --rebase origin main
if errorlevel 1 echo 提示：本地有未提交改动，暂未自动拉取（不影响云端后台）。

echo.
echo [2/3] 正在启动统一云端管理后台（与手机共用同一份数据）...
set PYCMD=
where py >nul 2>nul && set PYCMD=py -3
if not defined PYCMD set PYCMD=python
set ADMIN_PASS=B85Y8NL5
set PORT=9900
set GH_TOKEN=
for /f "usebackq delims=" %%T in (`(echo protocol=https^&echo host=github.com^&echo.) ^| git credential fill 2^>nul ^| %PYCMD% -c "import sys;print(dict(l.strip().split('=',1) for l in sys.stdin if '=' in l).get('password',''))"`) do set GH_TOKEN=%%T

echo.
echo [3/3] 打开管理后台与线上博客...
start "" "https://hamlet-blog-admin.app.workbuddy.host/?sharecode=3TFT6JP7OQ"
start "" "https://wangbuliang.github.io/"

echo.
echo 以后手机、电脑都打开上面这个管理链接，保存后两边自动同步。
echo 关闭本窗口即停止本地后台服务；线上分享链接无需本窗口也可使用。
echo.
%PYCMD% "E:\Hamlet管理后台\server.py"
if errorlevel 1 pause
