# 重新构建 index.html（从 src/ 片段拼接）
# 用法：pwsh -File build.ps1  或 右键“使用 PowerShell 运行”
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$parts = @(
  'src\_head.html',
  'src\_data_1.js', 'src\_data_2.js', 'src\_data_3.js',
  'src\_data_4.js', 'src\_data_5.js', 'src\_data_6.js',
  'src\_data_7.js', 'src\_data_8.js', 'src\_data_9.js', 'src\_data_10.js',
  'src\_data_11.js', 'src\_data_12.js', 'src\_data_13.js',
  'src\_data_14.js', 'src\_data_15.js', 'src\_data_16.js', 'src\_data_17.js', 'src\_data_18.js', 'src\_data_19.js',
  'src\_mid.html',
  'src\_app_1.js', 'src\_app_2.js', 'src\_app_3.js',
  'src\_tail.html'
)
$sb = New-Object System.Text.StringBuilder
foreach ($p in $parts) {
  $path = Join-Path $root $p
  if (-not (Test-Path $path)) { throw "缺少源文件: $p" }
  [void]$sb.Append((Get-Content -Raw -Encoding UTF8 -Path $path))
}
$out = Join-Path $root 'index.html'
[System.IO.File]::WriteAllText($out, $sb.ToString(), [System.Text.UTF8Encoding]::new($false))
$sizeKb = [math]::Round((Get-Item $out).Length / 1KB, 1)
Write-Host ("已生成 index.html（" + $sizeKb + " KB）")
Write-Host "提示：可运行 node validate.js 校验数据完整性"
