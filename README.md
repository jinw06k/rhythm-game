# 키사 MT 리듬 게임

BPM에 맞춰 이미지를 순차적으로 하이라이트하는 리듬 게임입니다.

## 게임 규칙

1. 게임은 총 5라운드로 구성됩니다
2. 각 라운드는 2x4 그리드로 8개의 이미지를 표시합니다
3. 난이도 선택:
   - Very Easy (160 BPM) - 음악 느리게 재생
   - Easy (170 BPM) - 음악 약간 느리게 재생
   - Normal (182 BPM) - 원래 속도로 재생
4. 게임 진행:
   - 루트 디렉토리의 song.mp3가 반복 재생됩니다 (모든 게임 공통)
   - 8박자 대기 (마지막 3박자에 카운트다운 3, 2, 1 표시)
   - 8박자 동안 이미지를 순차적으로 빨간 테두리로 하이라이트
   - 순서: 왼쪽 상단 → 오른쪽 → 두번째 줄 왼쪽 → 오른쪽
   - 음악의 실제 재생 시간을 기반으로 박자 추적
5. 중단 버튼으로 언제든 게임 종료 가능

## 설치 및 실행

### 1. 로컬 서버 실행

웹 브라우저의 보안 정책 때문에 로컬 파일을 직접 열 수 없습니다.
로컬 서버를 실행해야 합니다.

**Python이 설치되어 있는 경우:**

```bash
# Python 3
python -m http.server 8000

# 또는 Python 2
python -m SimpleHTTPServer 8000
```

**Node.js가 설치되어 있는 경우:**

```bash
# http-server 설치 (한 번만)
npm install -g http-server

# 서버 실행
http-server -p 8000
```

### 2. 브라우저에서 열기

서버를 실행한 후 브라우저에서 다음 주소로 접속:
```
http://localhost:8000
```

## 프로젝트 구조

```
02_rhythm-game/
├── song.mp3              (모든 게임에서 공통으로 사용)
├── KISA_LOGO.png         (홈 화면 배경)
├── index.html
├── styles.css
├── game.js
├── game_folders.json
└── game_폴더이름/
    ├── images/
    │   ├── A.png
    │   ├── B.png
    │   └── C.png
    ├── name.txt
    └── rounds.txt
```

**중요:** `song.mp3` 파일은 루트 디렉토리(02_rhythm-game/)에 위치하며, 모든 게임에서 동일한 음악을 사용합니다.

### name.txt 형식

각 줄에 `이미지키:설명` 형식으로 작성:

```
A:사과
B:바나나
C:체리
```

### rounds.txt 형식

각 줄에 `라운드번호:이미지순서` 형식으로 작성 (8개의 문자):

```
1:AABBCCAA
2:ABCABCAB
3:BACBACBA
4:CCAABBCC
5:ABCABCAB
```

### 게임 폴더 등록

새 게임 폴더를 만든 후 `game_folders.json` 파일에 추가:

```json
["game_example", "game_star", "game_animal"]
```

## 예시 게임

`game_example` 폴더에 예시 게임이 포함되어 있습니다.
테스트를 위해 다음 파일들을 추가하세요:
- `game_example/images/` 디렉토리에 A.png, B.png, C.png 이미지
- 루트 디렉토리(02_rhythm-game/)에 `song.mp3` 음악 파일

## 이미지 준비

- 이미지는 PNG 또는 JPG 형식
- 정사각형 이미지 권장 (예: 200x200px)
- 파일명은 대문자 알파벳 (A.png, B.png, C.png 등)
- 각 게임 폴더의 `images/` 디렉토리에 저장

## 음악 파일 준비

- 파일명은 반드시 `song.mp3`
- **위치: 루트 디렉토리(02_rhythm-game/)에 저장**
- **BPM 182의 음악 사용 권장** (Normal 난이도 기준)
- 난이도에 따라 음악 재생 속도 자동 조절:
  - Very Easy (160 BPM): 0.879배속 재생
  - Easy (170 BPM): 0.934배속 재생
  - Normal (182 BPM): 1.0배속 재생 (원래 속도)
- 음악은 자동으로 반복 재생됩니다
- 게임 중단 시 자동으로 정지됩니다
- 모든 게임에서 동일한 음악이 재생됩니다
- 음악의 실제 재생 시간(currentTime)을 기반으로 박자가 자동 추적됩니다

## 문제 해결

### 게임 폴더 목록을 불러올 수 없습니다

- 로컬 서버가 실행 중인지 확인
- 브라우저 콘솔(F12)에서 에러 확인

### 이미지가 표시되지 않습니다

- 이미지 파일이 `game_폴더이름/images/` 안에 있는지 확인
- 이미지 파일명이 rounds.txt의 문자와 일치하는지 확인
- 파일 확장자가 .png 또는 .jpg인지 확인

### 음악이 재생되지 않습니다

- 루트 디렉토리(02_rhythm-game/)에 `song.mp3` 파일이 있는지 확인
- 파일명이 정확히 `song.mp3`인지 확인 (대소문자 구분)
- 브라우저에서 오디오 재생을 허용했는지 확인
- 일부 브라우저는 사용자 인터랙션 후에만 오디오 재생 가능
- 브라우저 콘솔(F12)에서 오디오 로드 에러 확인

### 박자와 음악이 맞지 않습니다

- 음악 파일이 BPM 182인지 확인
- BPM 측정 도구로 음악의 정확한 BPM 확인 권장
- song.mp3는 182 BPM이어야 하며, 난이도별로 재생 속도가 자동 조절됩니다
- 다른 BPM의 음악을 사용하려면 game.js의 `originalBPM` 값을 수정하세요

## 기술 스택

- HTML5
- CSS3
- Vanilla JavaScript
- HTML5 Audio API (음악 재생)
- requestAnimationFrame (정밀한 박자 추적)
