@echo off
chcp 65001 >nul
setlocal

title Chill Coffee POS - Mo tuong lua LAN

net session >nul 2>&1
if errorlevel 1 (
    echo [THONG BAO] Dang yeu cau quyen Administrator de mo cong tuong lua...
    set "SELF_PATH=%~f0"
    powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process -FilePath $env:SELF_PATH -Verb RunAs"
    if errorlevel 1 (
        echo.
        echo [LOI] Khong the xin quyen Administrator.
        echo Vui long bam chuot phai vao file mo-tuong-lua-lan.bat
        echo va chon "Run as administrator".
        echo.
        pause
        exit /b 1
    )
    exit /b 0
)

set "RULE_NAME=Chill Coffee POS LAN (Port 3000)"

echo ========================================================
echo   CHILL COFFEE POS - CAU HINH TUONG LUA WINDOWS 10
echo ========================================================
echo.
echo Dang xoa quy tac cu neu da ton tai...
netsh advfirewall firewall delete rule name="%RULE_NAME%" >nul 2>&1

echo Dang them quy tac mo cong TCP 3000 cho mang Private...
netsh advfirewall firewall add rule name="%RULE_NAME%" dir=in action=allow protocol=TCP localport=3000 profile=private
if errorlevel 1 (
    echo.
    echo [LOI] Khong the them quy tac tuong lua Windows.
    echo Vui long kiem tra lai Windows Defender Firewall hoac phan mem diet virus.
    echo.
    pause
    exit /b 1
)

echo.
echo ========================================================
echo   DA MO CONG TCP 3000 THANH CONG
echo   Ten rule: %RULE_NAME%
echo   Pham vi:  Mang noi bo - Private
echo ========================================================
echo.
echo LUU Y QUAN TRONG:
echo   Hay dam bao ket noi Wi-Fi tren Windows 10 dang o che do Private.
echo   Kiem tra tai: Settings - Network and Internet - Wi-Fi - chon ten mang
echo   va chon "Private" trong muc Network profile.
echo.
pause
endlocal
