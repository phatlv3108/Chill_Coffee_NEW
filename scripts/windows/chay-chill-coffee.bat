@echo off
chcp 65001 >nul
setlocal

title Chill Coffee POS - May chu LAN

pushd "%~dp0..\.."
if errorlevel 1 (
    echo [LOI] Khong the chuyen ve thu muc goc cua du an.
    pause
    exit /b 1
)

where node >nul 2>&1
if errorlevel 1 (
    echo [LOI] May tinh chua cai dat Node.js.
    echo Vui long tai Node.js LTS tai https://nodejs.org va cai dat truoc khi chay.
    echo.
    popd
    pause
    exit /b 1
)

if not exist "node_modules" (
    echo [THONG BAO] Chua tim thay thu muc node_modules.
    echo He thong se tu dong chay cai-dat-lan-dau.bat...
    echo.
    call "%~dp0cai-dat-lan-dau.bat"
    if not exist "node_modules" (
        echo.
        echo [LOI] Cai dat thu vien chua thanh cong. Khong the khoi dong may chu.
        popd
        pause
        exit /b 1
    )
)

if not exist "dist\index.html" (
    echo [THONG BAO] Chua tim thay ban build dist\index.html.
    echo Dang tu dong build giao dien bang npm run build...
    echo.
    call npm run build
    if errorlevel 1 (
        echo.
        echo [LOI] Build giao dien that bai. Khong the khoi dong may chu.
        popd
        pause
        exit /b 1
    )
)

if not exist "server\index.mjs" (
    echo [LOI] Khong tim thay file server\index.mjs trong thu muc du an.
    popd
    pause
    exit /b 1
)

if not defined PORT set "PORT=3000"

echo ========================================================
echo   DANG KHOI DONG CHILL COFFEE POS TREN CONG %PORT%
echo   Khong dong cua so nay khi quan dang hoat dong.
echo   Nhan Ctrl+C de dung may chu an toan.
echo ========================================================
echo.

node server\index.mjs --open
set "SERVER_ERR=%ERRORLEVEL%"

if not "%SERVER_ERR%"=="0" (
    echo.
    echo ========================================================
    echo [LOI] May chu dung dot ngot - Ma loi: %SERVER_ERR%
    echo Goi y kiem tra:
    echo   - Cong %PORT% co the dang bi chiem boi phan mem khac
    echo     hoac server chay ngam tu tinh nang tu dong chay cung Windows.
    echo   - Mo Task Manager de kiem tra tien trinh node.exe neu can.
    echo   - Thu dat bien moi truong PORT khac truoc khi chay, vi du: set PORT=3001
    echo ========================================================
    echo.
    popd
    pause
    exit /b %SERVER_ERR%
)

popd
endlocal
