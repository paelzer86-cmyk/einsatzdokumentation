# Erstelle einfache Icons für die PWA
Add-Type -AssemblyName System.Drawing

# Icon 192x192 - roter Hintergrund
$bitmap192 = New-Object System.Drawing.Bitmap(192, 192)
$graphics192 = [System.Drawing.Graphics]::FromImage($bitmap192)
$graphics192.Clear([System.Drawing.Color]::FromArgb(220, 38, 38))
$bitmap192.Save("icon-192.png", [System.Drawing.Imaging.ImageFormat]::Png)
$graphics192.Dispose()
$bitmap192.Dispose()

# Icon 512x512 - roter Hintergrund
$bitmap512 = New-Object System.Drawing.Bitmap(512, 512)
$graphics512 = [System.Drawing.Graphics]::FromImage($bitmap512)
$graphics512.Clear([System.Drawing.Color]::FromArgb(220, 38, 38))
$bitmap512.Save("icon-512.png", [System.Drawing.Imaging.ImageFormat]::Png)
$graphics512.Dispose()
$bitmap512.Dispose()

Write-Host "Icons erstellt!"
