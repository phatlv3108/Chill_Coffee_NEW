@echo off
chcp 65001 >nul
setlocal

title Chill Coffee POS - Cai dat lan dau

echo ========================================================
echo   CHILL COFFEE POS - CAI DAT LAN DAU CHO WINDOWS 10
echo ========================================================
echo.

pushd "%~dp0..\.."
if errorlevel 1 (
    echo [LOI] Khong the chuyen ve thu muc goc cua du an.
    pause
    exit /b 1
)

echo [1/4] Dang kiem tra Node.js...
where node >nul 2>&1
if errorlevel 1 (
    echo.
    echo [LOI] May tinh chua duoc cai dat Node.js.
    echo Vui long tai va cai dat ban Node.js LTS tai:
    echo   https://nodejs.org
    echo Sau khi cai dat xong, hay dong cua so nay va chay lai file cai-dat-lan-dau.bat.
    echo.
    popd
    pause
    exit /b 1
)

for /f "delims=" %%v in ('node -v') do set "NODE_VER=%%v"
echo   - Phien ban Node.js: %NODE_VER%

where npm >nul 2>&1
if errorlevel 1 (
    echo [LOI] Khong tim thay npm. Vui long cai lai Node.js LTS tu https://nodejs.org
    popd
    pause
    exit /b 1
)

for /f "delims=" %%v in ('call npm -v') do set "NPM_VER=%%v"
echo   - Phien ban npm:     %NPM_VER%
echo.

echo [2/4] Dang cai dat thu vien bang npm install...
echo Qua trinh nay co the mat 1-3 phut tuy toc do mang.
echo.
call npm install
if errorlevel 1 (
    echo.
    echo [LOI] Qua trinh cai dat thu vien that bai.
    echo Hay kiem tra ket noi Internet va thu chay lai file nay.
    echo.
    popd
    pause
    exit /b 1
)
echo.

echo [3/4] Dang bien dich giao dien ung dung bang npm run build...
echo.
call npm run build
if errorlevel 1 (
    echo.
    echo [LOI] Qua trinh build ung dung that bai.
    echo Vui long kiem tra lai ma nguon hoac thong bao loi o tren.
    echo.
    popd
    pause
    exit /b 1
)
echo.

echo [4/4] Hoan tat cai dat!
echo ========================================================
echo   CAI DAT THANH CONG - CHILL COFFEE POS DA SAN SANG
echo ========================================================
echo.
echo Cac buoc tiep theo:
echo   1. Chay file scripts\windows\mo-tuong-lua-lan.bat
echo      de mo cong 3000 cho dien thoai ket noi qua Wi-Fi LAN.
echo   2. Chay file scripts\windows\chay-chill-coffee.bat
echo      de khoi dong may chu va mo giao dien ban hang.
echo.

popd
pause
endlocal
