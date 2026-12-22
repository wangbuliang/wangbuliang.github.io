@echo off
chcp 65001 >nul
cd /d "%~dp0"
set PYCMD=
where py >nul 2>nul && set PYCMD=py -3
if defined PYCMD goto run
where python >nul 2>nul && set PYCMD=python
if defined PYCMD goto run
set PYCMD="C:\Users\buliang\AppData\Local\Programs\Python\Python312\python.exe"
:run
%PYCMD% admin\server.py
if errorlevel 1 pause
