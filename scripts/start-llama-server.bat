@echo off
REM Start llama-server with Qwen3Guard GGUF for L3 safety detection
REM Model file should be at ../models/qwen3guard.gguf (or set MODEL_PATH env var)
setlocal

if not defined MODEL_PATH (
    if exist "%~dp0..\models\qwen3guard.gguf" (
        set MODEL_PATH=%~dp0..\models\qwen3guard.gguf
    ) else if exist "C:\temp-models\qwen3guard.gguf" (
        set MODEL_PATH=C:\temp-models\qwen3guard.gguf
    ) else (
        echo ERROR: qwen3guard.gguf not found. Set MODEL_PATH or place in ..\models\
        exit /b 1
    )
)

echo Starting llama-server with model: %MODEL_PATH%
echo Server will listen on http://127.0.0.1:8080

"%~dp0..\..\..\..\AppData\Local\Programs\Ollama\lib\ollama\llama-server.exe" ^
    -m "%MODEL_PATH%" ^
    --port 8080 ^
    --host 127.0.0.1 ^
    -t 4 ^
    -c 4096 ^
    --no-webui

endlocal
