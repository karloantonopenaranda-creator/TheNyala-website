# Build two seamless, silent collage loops from the site's own artwork.
# The HTML scenes are editable source files; the hero footage is not used.
$ErrorActionPreference = 'Stop'
$taskRoot = Split-Path $PSScriptRoot
$backgroundRoot = Join-Path $taskRoot 'assets/Background'
$browser = Get-ChildItem (Join-Path $env:LOCALAPPDATA 'ms-playwright') -Filter 'chrome-headless-shell.exe' -Recurse -File -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty FullName
if (-not $browser) { throw 'Chromium headless shell was not found in ms-playwright.' }
if (-not (Get-Command ffmpeg -ErrorAction SilentlyContinue)) { throw 'FFmpeg is required to build the section videos.' }

$frameCount = 720 # 12 seconds at 60 fps
$motion = "crop=1920:1080:x='64+44*sin(2*PI*n/$frameCount)':y='36+24*cos(2*PI*n/$frameCount)',scale=1600:900:flags=lanczos"
foreach ($name in 'readings', 'reviews') {
  $scene = Join-Path $PSScriptRoot "section-scene-$name.html"
  $source = Join-Path $backgroundRoot ".$name-scene-source.png"
  $temporaryVideo = Join-Path $backgroundRoot ".$name-video.tmp.mp4"
  $temporaryMobile = Join-Path $backgroundRoot ".$name-mobile.tmp.mp4"
  $video = Join-Path $backgroundRoot "nyala-$name.mp4"
  $mobile = Join-Path $backgroundRoot "nyala-$name-mobile.mp4"
  $poster = Join-Path $backgroundRoot "nyala-$name-poster.jpg"
  try {
    $url = ([System.Uri]::new($scene)).AbsoluteUri
    & $browser --headless --no-sandbox --disable-gpu --allow-file-access-from-files --hide-scrollbars --force-device-scale-factor=1 "--screenshot=$source" --window-size=2048,1152 $url
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path $source)) { throw "Could not render the $name scene." }
    $inputs = @('-loop','1','-framerate','60','-i',$source)
    if ($name -eq 'readings') {
      foreach ($art in 'caterpillar','chrysalis','butterfly') {
        $inputs += @('-loop','1','-framerate','60','-i',(Join-Path $taskRoot "assets/engravings/$art.webp"))
      }
      $inputs += @('-loop','1','-framerate','60','-i',(Join-Path $taskRoot 'assets/deck/embossed-wheel.webp'))
      $filter = @(
        "[0:v]$motion,format=rgba[paper]"
        '[1:v]scale=600:-1,format=rgba,colorchannelmixer=aa=0.48,rotate=-0.28:ow=rotw(-0.28):oh=roth(-0.28):c=none[cat]'
        '[2:v]scale=320:-1,format=rgba,colorchannelmixer=aa=0.45,rotate=0.22:ow=rotw(0.22):oh=roth(0.22):c=none[chry]'
        '[3:v]scale=650:-1,format=rgba,colorchannelmixer=aa=0.49,rotate=0.16:ow=rotw(0.16):oh=roth(0.16):c=none[butter]'
        '[4:v]scale=245:-1,format=rgba,colorchannelmixer=aa=0.5,rotate=-0.13:ow=rotw(-0.13):oh=roth(-0.13):c=none[wheel]'
        "[paper][cat]overlay=x='-115+28*sin(2*PI*t/12)':y='330+20*cos(2*PI*t/12)':format=auto[a]"
        "[a][chry]overlay=x='1290+24*sin(2*PI*t/12+1.2)':y='470+26*cos(2*PI*t/12+1.2)':format=auto[b]"
        "[b][butter]overlay=x='1210+30*sin(2*PI*t/12+2.4)':y='55+24*cos(2*PI*t/12+2.4)':format=auto[c]"
        "[c][wheel]overlay=x='145+18*sin(2*PI*t/12+0.8)':y='590+18*cos(2*PI*t/12+0.8)':format=auto,format=yuv420p[out]"
      ) -join ';'
    } else {
      foreach ($page in 'page-203-recto','page-205-verso','page-206-recto') {
        $inputs += @('-loop','1','-framerate','60','-i',(Join-Path $taskRoot "assets/guestbook/$page.webp"))
      }
      foreach ($art in 'embossed-hermit','embossed-wheel') {
        $inputs += @('-loop','1','-framerate','60','-i',(Join-Path $taskRoot "assets/deck/$art.webp"))
      }
      $filter = @(
        "[0:v]$motion,format=rgba[paper]"
        '[1:v]scale=520:-1,format=rgba,colorchannelmixer=aa=0.37,rotate=-0.17:ow=rotw(-0.17):oh=roth(-0.17):c=none[left]'
        '[2:v]scale=520:-1,format=rgba,colorchannelmixer=aa=0.37,rotate=0.15:ow=rotw(0.15):oh=roth(0.15):c=none[right]'
        '[3:v]scale=460:-1,format=rgba,colorchannelmixer=aa=0.27,rotate=1.25:ow=rotw(1.25):oh=roth(1.25):c=none[low]'
        '[4:v]scale=220:-1,format=rgba,colorchannelmixer=aa=0.5,rotate=-0.12:ow=rotw(-0.12):oh=roth(-0.12):c=none[hermit]'
        '[5:v]scale=270:-1,format=rgba,colorchannelmixer=aa=0.43,rotate=0.14:ow=rotw(0.14):oh=roth(0.14):c=none[wheel]'
        "[paper][left]overlay=x='-275+28*sin(2*PI*t/12)':y='35+24*cos(2*PI*t/12)':format=auto[a]"
        "[a][right]overlay=x='1340+27*sin(2*PI*t/12+1.7)':y='115+22*cos(2*PI*t/12+1.7)':format=auto[b]"
        "[b][low]overlay=x='540+30*sin(2*PI*t/12+2.5)':y='620+22*cos(2*PI*t/12+2.5)':format=auto[c]"
        "[c][hermit]overlay=x='175+18*sin(2*PI*t/12+0.9)':y='565+18*cos(2*PI*t/12+0.9)':format=auto[d]"
        "[d][wheel]overlay=x='1130+19*sin(2*PI*t/12+2.1)':y='570+18*cos(2*PI*t/12+2.1)':format=auto,format=yuv420p[out]"
      ) -join ';'
    }
    & ffmpeg -y -v error @inputs -filter_complex $filter -map '[out]' -frames:v $frameCount -an -c:v libx264 -preset veryfast -crf 20 -pix_fmt yuv420p -r 60 -movflags +faststart $temporaryVideo
    if ($LASTEXITCODE -ne 0) { throw "Could not build the $name video." }
    & ffmpeg -y -v error -i $temporaryVideo -vf 'scale=960:540:flags=lanczos' -an -c:v libx264 -preset veryfast -crf 21 -pix_fmt yuv420p -movflags +faststart $temporaryMobile
    if ($LASTEXITCODE -ne 0) { throw "Could not build the $name phone video." }
    & ffmpeg -y -v error -i $temporaryVideo -frames:v 1 -q:v 2 $poster
    if ($LASTEXITCODE -ne 0) { throw "Could not build the $name poster." }
    Move-Item -LiteralPath $temporaryVideo -Destination $video -Force
    Move-Item -LiteralPath $temporaryMobile -Destination $mobile -Force
  } finally {
    Remove-Item -LiteralPath $source,$temporaryVideo,$temporaryMobile -ErrorAction SilentlyContinue
  }
}
