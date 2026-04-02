@echo off
cd /d "%~dp0backend"
echo Starting F1 Search API backend on http://localhost:8000 ...
uvicorn main:app --reload --host 0.0.0.0 --port 8000
