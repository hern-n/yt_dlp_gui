Write-Host "Starting Python API..." -ForegroundColor Cyan
$pythonJob = Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location 'C:\Users\holme\Projects\yt_dlp_gui'; & '.\venv\Scripts\python.exe' -m uvicorn api.index:app --port 8001" -PassThru

Write-Host "Starting Next.js dev server..." -ForegroundColor Cyan
npm run dev

$pythonJob.Kill()
