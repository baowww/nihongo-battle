@echo off
cd /d "%~dp0"
echo Dang khoi dong Nihongo Battle...
start "" "http://localhost:3000/battle"
call npm.cmd run dev
