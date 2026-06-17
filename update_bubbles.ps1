# PowerShell 脚本 - 用 PowerShell 的字符串替换来更新气泡样式
$filepath = 'd:\ruanjianbei\public\style.css'
$content = [System.IO.File]::ReadAllText($filepath)

# 定义一个替换函数（注意 PowerShell 中需保留精确换行）
function Replace-Content($content, $old, $new, $name) {
    if ($content.Contains($old)) {
        $content = $content.Replace($old, $new)
        Write-Host "$name 已更新"
    } else {
        Write-Host "警告：未找到 $name 的原始内容"
        # 尝试调试：查找前 50 个字符
        $firstPart = $old.Substring(0, [Math]::Min(80, $old.Length))
        if ($content.Contains($firstPart)) {
            Write-Host "  找到了起始部分，但是完整匹配失败"
        } else {
            Write-Host "  起始部分也未找到"
        }
    }
    return $content
}

# ========== bubble-2 (Periwinkle 冷色) ==========
$old2 = @'
.bubble-2 {
  top: clamp(15px, 2vw, 50px);
  right: clamp(-100px, -8vw, -45px);
  width: clamp(80px, 9vw, 145px);
  height: clamp(80px, 9vw, 145px);
  z-index: 0;
  background:
    radial-gradient(ellipse at 30% 25%,
      rgba(255, 255, 255, 0.45) 0%,
      transparent 55%),
    linear-gradient(135deg,
      rgba(248, 248, 255, 0.7) 0%,
      rgba(184, 181, 224, 0.6) 50%,
      rgba(216, 216, 240, 0.55) 100%);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  box-shadow:
    0 10px 28px rgba(184, 181, 224, 0.35),
    0 4px 12px rgba(216, 216, 240, 0.2),
    inset 0 2px 4px rgba(255, 255, 255, 255, 0.5),
    inset 0 -3px 6px rgba(184, 181, 224, 0.25);
  animation: candy-float-2 6.5s ease-in-out infinite 1.1s;
}
'@

$new2 = @'
.bubble-2 {
  top: clamp(15px, 2vw, 50px);
  right: clamp(-100px, -8vw, -45px);
  width: clamp(80px, 9vw, 145px);
  height: clamp(80px, 9vw, 145px);
  z-index: 0;
  /* 液态玻璃：白色高光 + Periwinkle 色调 + 底部阴影 */
  background:
    /* 顶部强光高光 */
    radial-gradient(ellipse at 28% 12%,
      rgba(255, 255, 255, 0.95) 0%,
      rgba(255, 255, 255, 0.5) 15%,
      transparent 45%),
    /* 右下小高光点 */
    radial-gradient(circle at 68% 40%,
      rgba(255, 255, 255, 0.4) 0%,
      transparent 20%),
    /* 主色渐变 Periwinkle (冷色) */
    linear-gradient(145deg,
      rgba(248, 248, 255, 0.6) 0%,
      rgba(184, 181, 224, 0.5) 45%,
      rgba(216, 216, 240, 0.4) 100%),
    /* 底部暗部（水滴厚度感） */
    radial-gradient(ellipse at 80% 90%,
      rgba(100, 100, 150, 0.15) 0%,
      transparent 50%);
  /* 液态玻璃边框 */
  box-shadow:
    /* 内阴影 - 顶部高光边 */
    inset 3px 3px 6px rgba(255, 255, 255, 0.85),
    /* 内阴影 - 左侧高光 */
    inset -2px -2px 4px rgba(184, 181, 224, 0.3),
    /* 内阴影 - 底部暗边 */
    inset 0 -6px 12px rgba(100, 100, 150, 0.12),
    /* 外发光 Periwinkle */
    0 6px 20px rgba(184, 181, 224, 0.35),
    0 12px 36px rgba(184, 181, 224, 0.2);
  border: 1.5px solid rgba(255, 255, 255, 0.7);
  backdrop-filter: blur(14px) saturate(150%);
  -webkit-backdrop-filter: blur(14px) saturate(150%);
  animation: candy-float-2 6.5s ease-in-out infinite 1.1s;
}
'@

$content = Replace-Content $content $old2 $new2 "bubble-2"

# ========== bubble-3 (Periwinkle 冷色) ==========
$old3 = @'
.bubble-3 {
  top: clamp(130px, 12vw, 220px);
  left: clamp(-50px, -4vw, -18px);
  width: clamp(70px, 8vw, 130px);
  height: clamp(70px, 8vw, 130px);
  gap: 4px;
  z-index: 3;
  background:
    radial-gradient(ellipse at 30% 25%,
      rgba(255, 255, 255, 0.55) 0%,
      transparent 55%),
    linear-gradient(135deg,
      rgba(248, 248, 255, 0.8) 0%,
      rgba(184, 181, 224, 0.7) 50%,
      rgba(216, 216, 240, 0.65) 100%);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  box-shadow:
    0 10px 28px rgba(184, 181, 224, 0.4),
    inset 0 2px 4px rgba(255, 255, 255, 0.55),
    inset 0 -3px 6px rgba(184, 181, 224, 0.3);
  animation: candy-float-3 4.5s ease-in-out infinite 0.7s;
}
'@

$new3 = @'
.bubble-3 {
  top: clamp(130px, 12vw, 220px);
  left: clamp(-50px, -4vw, -18px);
  width: clamp(70px, 8vw, 130px);
  height: clamp(70px, 8vw, 130px);
  gap: 4px;
  z-index: 3;
  /* 液态玻璃：白色高光 + Periwinkle 色调 + 底部阴影 */
  background:
    /* 顶部强光高光 */
    radial-gradient(ellipse at 28% 12%,
      rgba(255, 255, 255, 0.95) 0%,
      rgba(255, 255, 255, 0.5) 15%,
      transparent 45%),
    /* 右下小高光点 */
    radial-gradient(circle at 68% 40%,
      rgba(255, 255, 255, 0.4) 0%,
      transparent 20%),
    /* 主色渐变 Periwinkle (冷色) */
    linear-gradient(145deg,
      rgba(248, 248, 255, 0.6) 0%,
      rgba(184, 181, 224, 0.5) 45%,
      rgba(216, 216, 240, 0.4) 100%),
    /* 底部暗部（水滴厚度感） */
    radial-gradient(ellipse at 80% 90%,
      rgba(100, 100, 150, 0.15) 0%,
      transparent 50%);
  /* 液态玻璃边框 */
  box-shadow:
    /* 内阴影 - 顶部高光边 */
    inset 3px 3px 6px rgba(255, 255, 255, 0.85),
    /* 内阴影 - 左侧高光 */
    inset -2px -2px 4px rgba(184, 181, 224, 0.3),
    /* 内阴影 - 底部暗边 */
    inset 0 -6px 12px rgba(100, 100, 150, 0.12),
    /* 外发光 Periwinkle */
    0 6px 20px rgba(184, 181, 224, 0.35),
    0 12px 36px rgba(184, 181, 224, 0.2);
  border: 1.5px solid rgba(255, 255, 255, 0.7);
  backdrop-filter: blur(14px) saturate(150%);
  -webkit-backdrop-filter: blur(14px) saturate(150%);
  animation: candy-float-3 4.5s ease-in-out infinite 0.7s;
}
'@

$content = Replace-Content $content $old3 $new3 "bubble-3"

# ========== bubble-4 (Peach Fuzz 暖色) ==========
$old4 = @'
.bubble-4 {
  top: clamp(170px, 16vw, 280px);
  right: clamp(-60px, -5vw, -25px);
  width: clamp(85px, 9.5vw, 155px);
  height: clamp(85px, 9.5vw, 155px);
  gap: 4px;
  z-index: 3;
  background:
    radial-gradient(ellipse at 30% 25%,
      rgba(255, 255, 255, 0.55) 0%,
      transparent 55%),
    linear-gradient(135deg,
      rgba(248, 248, 255, 0.8) 0%,
      rgba(244, 198, 168, 0.7) 50%,
      rgba(245, 240, 232, 0.65) 100%);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  box-shadow:
    0 12px 32px rgba(244, 198, 168, 0.4),
    inset 0 2px 4px rgba(255, 255, 255, 0.55),
    inset 0 -3px 6px rgba(244, 198, 168, 0.3);
  animation: candy-float-1 5.8s ease-in-out infinite 1.5s;
}
'@

$new4 = @'
.bubble-4 {
  top: clamp(170px, 16vw, 280px);
  right: clamp(-60px, -5vw, -25px);
  width: clamp(85px, 9.5vw, 155px);
  height: clamp(85px, 9.5vw, 155px);
  gap: 4px;
  z-index: 3;
  /* 液态玻璃：白色高光 + Peach Fuzz 色调 + 底部阴影 */
  background:
    /* 顶部强光高光 */
    radial-gradient(ellipse at 28% 12%,
      rgba(255, 255, 255, 0.95) 0%,
      rgba(255, 255, 255, 0.5) 15%,
      transparent 45%),
    /* 右下小高光点 */
    radial-gradient(circle at 68% 40%,
      rgba(255, 255, 255, 0.4) 0%,
      transparent 20%),
    /* 主色渐变 Peach Fuzz (暖色) */
    linear-gradient(145deg,
      rgba(255, 240, 220, 0.55) 0%,
      rgba(244, 198, 168, 0.45) 45%,
      rgba(245, 240, 232, 0.35) 100%),
    /* 底部暗部（水滴厚度感） */
    radial-gradient(ellipse at 80% 90%,
      rgba(180, 130, 90, 0.15) 0%,
      transparent 50%);
  /* 液态玻璃边框 */
  box-shadow:
    /* 内阴影 - 顶部高光边 */
    inset 3px 3px 6px rgba(255, 255, 255, 0.85),
    /* 内阴影 - 左侧高光 */
    inset -2px -2px 4px rgba(244, 198, 168, 0.3),
    /* 内阴影 - 底部暗边 */
    inset 0 -6px 12px rgba(180, 130, 90, 0.12),
    /* 外发光 Peach Fuzz */
    0 6px 20px rgba(244, 198, 168, 0.35),
    0 12px 36px rgba(244, 198, 168, 0.2);
  border: 1.5px solid rgba(255, 255, 255, 0.7);
  backdrop-filter: blur(14px) saturate(150%);
  -webkit-backdrop-filter: blur(14px) saturate(150%);
  animation: candy-float-1 5.8s ease-in-out infinite 1.5s;
}
'@

$content = Replace-Content $content $old4 $new4 "bubble-4"

# ========== bubble-5 (Peach Fuzz 暖色) ==========
$old5 = @'
.bubble-5 {
  bottom: clamp(-20px, -1.5vw, -3px);
  left: clamp(-70px, -5vw, -30px);
  width: clamp(65px, 7.5vw, 125px);
  height: clamp(65px, 7.5vw, 125px);
  gap: 3px;
  z-index: 0;
  background:
    radial-gradient(ellipse at 30% 25%,
      rgba(255, 255, 255, 0.4) 0%,
      transparent 55%),
    linear-gradient(135deg,
      rgba(248, 248, 255, 0.65) 0%,
      rgba(244, 198, 168, 0.55) 50%,
      rgba(245, 240, 232, 0.5) 100%);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  box-shadow:
    0 6px 18px rgba(244, 198, 168, 0.3),
    inset 0 2px 4px rgba(255, 255, 255, 0.4),
    inset 0 -2px 4px rgba(244, 198, 168, 0.2);
  animation: candy-float-2 4.8s ease-in-out infinite 2.2s;
}
'@

$new5 = @'
.bubble-5 {
  bottom: clamp(-20px, -1.5vw, -3px);
  left: clamp(-70px, -5vw, -30px);
  width: clamp(65px, 7.5vw, 125px);
  height: clamp(65px, 7.5vw, 125px);
  gap: 3px;
  z-index: 0;
  /* 液态玻璃：白色高光 + Peach Fuzz 色调 + 底部阴影 */
  background:
    /* 顶部强光高光 */
    radial-gradient(ellipse at 28% 12%,
      rgba(255, 255, 255, 0.95) 0%,
      rgba(255, 255, 255, 0.5) 15%,
      transparent 45%),
    /* 右下小高光点 */
    radial-gradient(circle at 68% 40%,
      rgba(255, 255, 255, 0.4) 0%,
      transparent 20%,
      rgba(255, 240, 220, 0.55) 0%,
      rgba(244, 198, 168, 0.45) 45%,
      rgba(245, 240, 232, 0.35) 100%),
    /* 底部暗部（水滴厚度感） */
    radial-gradient(ellipse at 80% 90%,
      rgba(180, 130, 90, 0.15) 0%,
      transparent 50%);
  /* 液态玻璃边框 */
  box-shadow:
    /* 内阴影 - 顶部高光边 */
    inset 3px 3px 6px rgba(255, 255, 255, 0.85),
    /* 内阴影 - 左侧高光 */
    inset -2px -2px 4px rgba(244, 198, 168, 0.3),
    /* 内阴影 - 底部暗边 */
    inset 0 -6px 12px rgba(180, 130, 90, 0.12),
    /* 外发光 Peach Fuzz */
    0 6px 20px rgba(244, 198, 168, 0.35),
    0 12px 36px rgba(244, 198, 168, 0.2);
  border: 1.5px solid rgba(255, 255, 255, 0.7);
  backdrop-filter: blur(14px) saturate(150%);
  -webkit-backdrop-filter: blur(14px) saturate(150%);
  animation: candy-float-2 4.8s ease-in-out infinite 2.2s;
}
'@

$content = Replace-Content $content $old5 $new5 "bubble-5"

# ========== bubble-6 (Periwinkle 冷色) ==========
$old6 = @'
.bubble-6 {
  bottom: clamp(-45px, -4vw, -15px);
  right: clamp(-85px, -7vw, -40px);
  width: clamp(78px, 8.8vw, 140px);
  height: clamp(78px, 8.8vw, 140px);
  gap: 3px;
  z-index: 3;
  background:
    radial-gradient(ellipse at 30% 25%,
      rgba(255, 255, 255, 0.55) 0%,
      transparent 55%),
    linear-gradient(135deg,
      rgba(248, 248, 255, 0.8) 0%,
      rgba(184, 181, 224, 0.7) 50%,
      rgba(216, 216, 240, 0.65) 100%);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  box-shadow:
    0 10px 28px rgba(184, 181, 224, 0.4),
    inset 0 2px 4px rgba(255, 255, 255, 0.55),
    inset 0 -3px 6px rgba(184, 181, 224, 0.3);
  animation: candy-float-3 5.5s ease-in-out infinite 2.8s;
}
'@

$new6 = @'
.bubble-6 {
  bottom: clamp(-45px, -4vw, -15px);
  right: clamp(-85px, -7vw, -40px);
  width: clamp(78px, 8.8vw, 140px);
  height: clamp(78px, 8.8vw, 140px);
  gap: 3px;
  z-index: 3;
  /* 液态玻璃：白色高光 + Periwinkle 色调 + 底部阴影 */
  background:
    /* 顶部强光高光 */
    radial-gradient(ellipse at 28% 12%,
      rgba(255, 255, 255, 0.95) 0%,
      rgba(255, 255, 255, 0.5) 15%,
      transparent 45%),
    /* 右下小高光点 */
    radial-gradient(circle at 68% 40%,
      rgba(255, 255, 255, 0.4) 0%,
      transparent 20%),
    /* 主色渐变 Periwinkle (冷色) */
    linear-gradient(145deg,
      rgba(248, 248, 255, 0.6) 0%,
      rgba(184, 181, 224, 0.5) 45%,
      rgba(216, 216, 240, 0.4) 100%),
    /* 底部暗部（水滴厚度感） */
    radial-gradient(ellipse at 80% 90%,
      rgba(100, 100, 150, 0.15) 0%,
      transparent 50%);
  /* 液态玻璃边框 */
  box-shadow:
    /* 内阴影 - 顶部高光边 */
    inset 3px 3px 6px rgba(255, 255, 255, 0.85),
    /* 内阴影 - 左侧高光 */
    inset -2px -2px 4px rgba(184, 181, 224, 0.3),
    /* 内阴影 - 底部暗边 */
    inset 0 -6px 12px rgba(100, 100, 150, 0.12),
    /* 外发光 Periwinkle */
    0 6px 20px rgba(184, 181, 224, 0.35),
    0 12px 36px rgba(184, 181, 224, 0.2);
  border: 1.5px solid rgba(255, 255, 255, 0.7);
  backdrop-filter: blur(14px) saturate(150%);
  -webkit-backdrop-filter: blur(14px) saturate(150%);
  animation: candy-float-3 5.5s ease-in-out infinite 2.8s;
}
'@

$content = Replace-Content $content $old6 $new6 "bubble-6"

# 写回文件
[System.IO.File]::WriteAllText($filepath, $content)
Write-Host "所有气泡样式更新完成！"
