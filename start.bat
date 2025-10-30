@echo off
title Feuerwehr Einsatzdokumentation
echo.
echo ========================================
echo   Feuerwehr Einsatzdokumentation
echo ========================================
echo.
echo Starte Anwendung...
echo.

REM Prüfe ob Chrome installiert ist
set "chrome_path="
if exist "C:\Program Files\Google\Chrome\Application\chrome.exe" (
    set "chrome_path=C:\Program Files\Google\Chrome\Application\chrome.exe"
) else if exist "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe" (
    set "chrome_path=C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"
) else if exist "%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe" (
    set "chrome_path=%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"
)

REM Prüfe ob Edge installiert ist
set "edge_path="
if exist "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" (
    set "edge_path=C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
) else if exist "%LOCALAPPDATA%\Microsoft\Edge\Application\msedge.exe" (
    set "edge_path=%LOCALAPPDATA%\Microsoft\Edge\Application\msedge.exe"
)

REM Prüfe ob Firefox installiert ist
set "firefox_path="
if exist "C:\Program Files\Mozilla Firefox\firefox.exe" (
    set "firefox_path=C:\Program Files\Mozilla Firefox\firefox.exe"
) else if exist "C:\Program Files (x86)\Mozilla Firefox\firefox.exe" (
    set "firefox_path=C:\Program Files (x86)\Mozilla Firefox\firefox.exe"
)

REM Starte Browser mit der Anwendung
if defined chrome_path (
    echo Verwende Google Chrome...
    start "" "%chrome_path%" --kiosk --disable-infobars --disable-session-crashed-bubble --disable-web-security --user-data-dir="%TEMP%\firefighter_app" "%~dp0index.html"
) else if defined edge_path (
    echo Verwende Microsoft Edge...
    start "" "%edge_path%" --kiosk --disable-infobars --disable-session-crashed-bubble --disable-web-security --user-data-dir="%TEMP%\firefighter_app" "%~dp0index.html"
) else if defined firefox_path (
    echo Verwende Mozilla Firefox...
    start "" "%firefox_path%" -kiosk "%~dp0index.html"
) else (
    echo Kein unterstützter Browser gefunden!
    echo Bitte installieren Sie Chrome, Edge oder Firefox.
    echo.
    echo Versuche mit Standard-Browser...
    start "" "%~dp0index.html"
)

echo.
echo Anwendung wird gestartet...
echo Drücken Sie Alt+F4 oder ESC zum Beenden.
echo.
pause

