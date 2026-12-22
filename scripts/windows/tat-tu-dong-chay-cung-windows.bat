@echo off
chcp 65001 >nul
setlocal

title Chill Coffee POS - Tat tu dong chay cung Windows

echo ========================================================
echo   CHILL COFFEE POS - TAT TU DONG CHAY CUNG WINDOWS 10
echo ========================================================
echo.

set "VBS_FILE=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\ChillCoffeePOS.vbs"

if not exist "%VBS_FILE%" (
    echo [THONG BAO] Tinh nang tu dong chay cung Windows hien chua duoc bat.
    echo Khong tim thay file:
    echo   %VBS_FILE%
    echo.
    pause
    exit /b 0
)

del /f /q "%VBS_FILE%"
if errorlevel 1 (
    echo [LOI] Khong the xoa file khoi dong tu dong:
    echo   %VBS_FILE%
    echo Vui long kiem tra quyen truy cap va thu lai.
    echo.
    pause
    exit /b 1
)

if exist "%VBS_FILE%" (
    echo [LOI] File van con ton tai sau khi xoa. Vui long xoa thu cong:
    echo   %VBS_FILE%
    echo.
    pause
    exit /b 1
)

echo [THANH CONG] Da tat tinh nang tu dong chay cung Windows 10.
echo Da xoa file:
echo   %VBS_FILE%
echo.
echo LUU Y:
echo   Neu may chu hien dang chay ngam tu truoc, no se dung han sau khi
echo   khoi dong lai may tinh, hoac ban co the mo Task Manager va ket thuc tien trinh node.exe.
echo.
pause
endlocal
