#!/bin/bash
# Ghép trang game đợt 2. p_dot2.js được chèn vào trong p_game.js, ngay trước dòng chạy vòng lặp khung hình
# (dòng bắt đầu bằng "if(!HASH.startsWith('#test')){(function frame"), để dùng chung biến của trận và đăng ký trước khi trận chạy.
cd "$(dirname "$0")" || exit 1
n=$(grep -n "^if(!HASH.startsWith('#test')){(function frame" p_game.js | head -1 | cut -d: -f1)
[ -n "$n" ] || { echo "Không tìm thấy dòng chèn trong p_game.js"; exit 1; }
{ cat shell.html core.js; head -n $((n-1)) p_game.js; cat p_dot2.js; tail -n +$n p_game.js; cat tail.html; } > index.html && echo "Đã tạo index.html"
