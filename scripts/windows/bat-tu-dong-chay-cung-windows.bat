@echo off
chcp 65001 >nul
setlocal

title Chill Coffee POS - Bat tu dong chay cung Windows

echo ========================================================
echo   CHILL COFFEE POS - BAT TU DONG CHAY CUNG WINDOWS 10
echo ========================================================
echo.

where node >nul 2>&1
if errorlevel 1 (
    echo [LOI] May tinh chua cai dat Node.js.
    echo Vui long tai Node.js LTS tai https://nodejs.org va cai dat truoc khi bat tinh nang nay.
    echo.
    pause
    exit /b 1
)

pushd "%~dp0..\.."
if errorlevel 1 (
    echo [LOI] Khong the xac dinh thu muc goc cua du an.
    pause
    exit /b 1
)
set "REPO_DIR=%CD%"
popd

if "%REPO_DIR:~-1%"=="\" set "REPO_DIR=%REPO_DIR:~0,-1%"

if not exist "%REPO_DIR%\data" (
    mkdir "%REPO_DIR%\data"
    if errorlevel 1 (
        echo [LOI] Khong the tao thu muc du lieu data.
        pause
        exit /b 1
    )
)

set "STARTUP_DIR=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup"
if not exist "%STARTUP_DIR%" (
    echo [LOI] Khong tim thay thu muc Startup cua Windows:
    echo   %STARTUP_DIR%
    pause
    exit /b 1
)

set "VBS_FILE=%STARTUP_DIR%\ChillCoffeePOS.vbs"

powershell -NoProfile -ExecutionPolicy Bypass -Command "$q = [char]34; $qq = $q + $q; $r = $env:REPO_DIR; $lines = @('Set WshShell = CreateObject(' + $q + 'WScript.Shell' + $q + ')', 'WshShell.CurrentDirectory = ' + $q + $r + $q, 'WshShell.Run ' + $q + 'cmd.exe /c cd /d ' + $qq + $r + $qq + ' && node server\index.mjs >> data\server.log 2>&1' + $q + ', 0, False'); [System.IO.File]::WriteAllText($env:VBS_FILE, ($lines -join [Environment]::NewLine) + [Environment]::NewLine, [System.Text.Encoding]::Unicode)"
if errorlevel 1 (
    echo.
    echo [LOI] Khong the tao file khoi dong tu dong ChillCoffeePOS.vbs.
    echo.
    pause
    exit /b 1
)

if not exist "%VBS_FILE%" (
    echo.
    echo [LOI] File ChillCoffeePOS.vbs chua duoc tao thanh cong.
    echo.
    pause
    exit /b 1
)

echo [THANH CONG] Da bat che do tu dong chay ngam cung Windows 10.
echo.
echo   - Thu muc du an: %REPO_DIR%
echo   - File startup:  %VBS_FILE%
echo   - File nhat ky:  %REPO_DIR%\data\server.log
echo.
echo HUONG DAN:
echo   1. Tu lan khoi dong may tinh tiep theo, web server se tu dong chay ngam.
echo   2. Khong can mo cua so den. Truy cap tren PC tai: http://localhost:3000
echo   3. Tren dien thoai, truy cap qua dia chi IP LAN cua PC tren cong 3000.
echo   4. Luu y: Khong chay them file chay-chill-coffee.bat khi server ngam dang hoat dong
echo      vi se bi trung cong 3000.
echo   5. De tat che do nay, chay file tat-tu-dong-chay-cung-windows.bat.
echo.
pause
endlocal
