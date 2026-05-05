# OpenAI API Key Setup Script
Write-Host "=== OpenAI API Key Setup ===" -ForegroundColor Cyan
Write-Host ""
Write-Host "Current .env file contents:" -ForegroundColor Yellow
if (Test-Path .env) {
    Get-Content .env
} else {
    Write-Host ".env file not found!" -ForegroundColor Red
}
Write-Host ""
Write-Host "To set your API key:" -ForegroundColor Green
Write-Host "1. Open the .env file in a text editor"
Write-Host "2. Replace 'your_openai_api_key_here' with your actual OpenAI API key"
Write-Host "3. Save the file"
Write-Host "4. Restart your server"
Write-Host ""
Write-Host "Get your API key from: https://platform.openai.com/api-keys" -ForegroundColor Cyan
