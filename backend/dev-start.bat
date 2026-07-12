@echo off
echo Stopping any process on port 8089...
for /f "tokens=5" %%a in ('netstat -ano 2^>nul ^| findstr ":8089 " ^| findstr "LISTENING"') do (
    echo Killing PID %%a
    taskkill /PID %%a /F >nul 2>&1
)
timeout /t 2 /nobreak >nul
echo Starting tenant-cartography-service...
.\gradlew.bat bootRun
