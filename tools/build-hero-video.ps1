# Web playback copy; preserves the original uploaded video.
$ErrorActionPreference = 'Stop'
$taskRoot = Split-Path $PSScriptRoot
ffmpeg -y -v error -i (Join-Path $taskRoot 'assets/Background/The Nyala Website Video.mp4') -map 0:v:0 -an -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -movflags +faststart (Join-Path $taskRoot 'assets/Background/nyala-hero.mp4')
if ($LASTEXITCODE -ne 0) { throw 'Could not build the landing video.' }

# The phone cut (640px and below, user request 2026-12-01). A 1200x1080 window from x=360 holds both Nyala figures and the
# whole coffee ring through the 60s loop; the lined paper, letter and chariot engraving (x 1570-1920, y 300-1080) are
# scaled to 75% and laid into the empty paper at the top right, their left and bottom edges softened (70px and 110px).
$original = Join-Path $taskRoot 'assets/Background/The Nyala Website Video.mp4'
$phone = Join-Path $taskRoot 'assets/Background/nyala-hero-phone.mp4'
$filter = '[0:v]split[a][b];[a]crop=1200:1080:360:0[base];[b]crop=350:780:1570:300,scale=262:585:flags=lanczos,format=rgba[p];' +
  "[1:v]format=gray,geq=lum='255*min(1,X/70)*min(1,(H-1-Y)/110)'[m];[p][m]alphamerge[patch];" +
  '[base][patch]overlay=x=938:y=0:shortest=1,scale=1080:972:flags=lanczos,format=yuv420p[out]'
ffmpeg -y -v error -i $original -f lavfi -i 'color=c=white:s=262x585:r=30' -filter_complex $filter -map '[out]' -an -c:v libx264 -profile:v high -preset slow -crf 30 -movflags +faststart -t 60 $phone
if ($LASTEXITCODE -ne 0) { throw 'Could not build the phone landing video.' }
# Its first frame is the phone hero's still (css/style.css) and the paper the phone unfold shows (js/paper-theatre.js).
ffmpeg -y -v error -i $phone -frames:v 1 -c:v libwebp -quality 82 (Join-Path $taskRoot 'assets/Background/nyala-hero-phone.webp')
if ($LASTEXITCODE -ne 0) { throw 'Could not build the phone landing still.' }
