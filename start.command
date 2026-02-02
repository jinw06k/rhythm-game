#!/bin/bash
cd "$(dirname "$0")"

# games/game_ 으로 시작하는 폴더를 자동 스캔하여 game_folders.json 생성
echo "[" > game_folders.json
first=true
for dir in games/game_*/; do
    dir="${dir%/}"
    # name.txt와 rounds.txt가 있는 유효한 게임 폴더만 포함
    if [ -f "$dir/name.txt" ] && [ -f "$dir/rounds.txt" ]; then
        if [ "$first" = true ]; then
            first=false
        else
            echo "," >> game_folders.json
        fi
        printf '"%s"' "$dir" >> game_folders.json
    fi
done
echo "" >> game_folders.json
echo "]" >> game_folders.json

echo "게임 폴더 자동 감지 완료: $(cat game_folders.json)"
echo ""
echo "서버 시작: http://localhost:8000/src/index.html"
echo ""
open "http://localhost:8000/src/index.html" &
python3 -m http.server 8000
