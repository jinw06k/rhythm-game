// 게임 상태
let gameState = {
    bpm: 182, // 고정 BPM (GitHub 저장소와 동일)
    gameFolder: '',
    currentRound: 1,
    totalRounds: 5,
    rounds: [],
    names: {},
    isPlaying: false,
    animationFrameId: null,
    songAudio: null,
    songStartTime: 0,
    lastBeatIndex: -1,
    showLabels: true,
    offsetSec: 0.03, // 비트 동기화 오프셋 (초) - GitHub useAudioBeat.ts 참고
    beatStartTime: 0 // 비트 시작 시간 (audio.currentTime 기준)
};

// 화면 요소
const screens = {
    mainMenu: document.getElementById('main-menu'),
    gameScreen: document.getElementById('game-screen'),
    endScreen: document.getElementById('end-screen')
};

// 버튼 요소
const difficultySelect = document.getElementById('difficulty-select');
const folderSelect = document.getElementById('folder-select');
const showLabelsCheckbox = document.getElementById('show-labels');
const startButton = document.getElementById('start-button');
const stopButton = document.getElementById('stop-button');
const homeButton = document.getElementById('home-button');
const roundDisplay = document.getElementById('round-display');
const countdownDisplay = document.getElementById('countdown-display');
const gameGrid = document.getElementById('game-grid');

// 초기화
async function init() {
    await loadGameFolders();
    setupEventListeners();
}

// 게임 폴더 목록 로드 (game_folders.json 자동 생성됨 - start.command 실행 시)
async function loadGameFolders() {
    try {
        const response = await fetch('/game_folders.json?t=' + Date.now());
        const folders = await response.json();

        folderSelect.innerHTML = '';
        // 각 폴더의 name.txt를 읽어서 표시 이름 생성
        const loadPromises = folders.map(async folder => {
            let displayName = folder;
            try {
                const nameResp = await fetch(`/${folder}/name.txt?t=${Date.now()}`);
                const nameText = await nameResp.text();
                const names = nameText.trim().split('\n')
                    .map(line => line.split(':')[1]?.trim())
                    .filter(Boolean);
                if (names.length > 0) {
                    displayName = names.length > 1
                        ? `${names[0]}+${names.length - 1}`
                        : names[0];
                }
            } catch (e) { /* 이름 로드 실패 시 폴더명 사용 */ }
            return { folder, displayName };
        });

        const items = await Promise.all(loadPromises);
        items.forEach(({ folder, displayName }) => {
            const option = document.createElement('option');
            option.value = folder;
            option.textContent = displayName;
            folderSelect.appendChild(option);
        });
    } catch (error) {
        console.error('게임 폴더 목록을 불러올 수 없습니다:', error);
        alert('게임 폴더 목록을 불러올 수 없습니다. start.command를 실행해서 서버를 시작하세요.');
    }
}

// 이벤트 리스너 설정
function setupEventListeners() {
    startButton.addEventListener('click', startGame);
    stopButton.addEventListener('click', stopGame);
    homeButton.addEventListener('click', goHome);
}

// 게임 시작
async function startGame() {
    gameState.bpm = parseInt(difficultySelect.value);
    gameState.gameFolder = folderSelect.value;
    gameState.currentRound = 1;
    gameState.lastBeatIndex = -1;
    gameState.showLabels = showLabelsCheckbox.checked;

    if (!gameState.gameFolder) {
        alert('게임을 선택해주세요.');
        return;
    }

    // 게임 데이터 로드
    try {
        await loadGameData();
        showScreen('gameScreen');
        startRound();
    } catch (error) {
        console.error('게임 데이터 로드 실패:', error);
        alert('게임 데이터를 불러올 수 없습니다: ' + error.message);
    }
}

// 게임 데이터 로드
async function loadGameData() {
    const basePath = `/${gameState.gameFolder}`;

    // rounds.txt 로드 (캐시 방지)
    const roundsResponse = await fetch(`${basePath}/rounds.txt?t=${Date.now()}`);
    const roundsText = await roundsResponse.text();
    gameState.rounds = parseRounds(roundsText);

    // name.txt 로드 (캐시 방지)
    const namesResponse = await fetch(`${basePath}/name.txt?t=${Date.now()}`);
    const namesText = await namesResponse.text();
    gameState.names = parseNames(namesText);

    // song.mp3 로드 (루트 디렉토리에서)
    gameState.songAudio = new Audio('/src/song.mp3');
    gameState.songAudio.loop = true; // 음악 반복 재생
}

// rounds.txt 파싱
function parseRounds(text) {
    const lines = text.trim().split('\n');
    const rounds = [];

    lines.forEach(line => {
        const [roundNum, sequence] = line.split(':');
        if (roundNum && sequence) {
            rounds[parseInt(roundNum)] = sequence.trim();
        }
    });

    return rounds;
}

// name.txt 파싱
function parseNames(text) {
    const lines = text.trim().split('\n');
    const names = {};

    lines.forEach(line => {
        const [key, value] = line.split(':');
        if (key && value) {
            names[key.trim()] = value.trim();
        }
    });

    return names;
}

// 라운드 시작
function startRound() {
    gameState.isPlaying = true;
    roundDisplay.textContent = `${gameState.currentRound}/${gameState.totalRounds}`;

    // 그리드 생성
    createGrid(gameState.currentRound);

    // 카운트다운 초기화
    countdownDisplay.textContent = '';

    // 첫 라운드면 음악과 박자 추적 시작
    if (gameState.currentRound === 1) {
        // 음악 재생
        if (gameState.songAudio) {
            gameState.songAudio.currentTime = 0;

            // playbackRate 계산: 선택한 BPM / 원래 BPM (182)
            const originalBPM = 182;
            gameState.songAudio.playbackRate = gameState.bpm / originalBPM;

            gameState.songAudio.play().catch(error => {
                console.error('음악 재생 실패:', error);
            });
            gameState.songStartTime = Date.now();
            // 비트 시작 시간 기록 (GitHub useAudioBeat.ts 방식)
            gameState.beatStartTime = gameState.songAudio.currentTime;
        }

        // 박자 추적 시작
        startBeatTracking();
    }
}

// 박자 추적 시작 (GitHub useAudioBeat.ts 방식 적용)
function startBeatTracking() {
    // currentTime은 원본 음악 기준(182 BPM)으로 흐르므로, 항상 원본 BPM 사용
    const originalBPM = 182;
    const beatLength = 60 / originalBPM; // 각 박자의 길이 (초)

    function tick() {
        if (!gameState.isPlaying || !gameState.songAudio) {
            return;
        }

        // 경과 시간 계산 (GitHub useAudioBeat.ts 방식)
        const elapsed = gameState.songAudio.currentTime - gameState.beatStartTime;

        // 오프셋 적용으로 비트 동기화 보정
        const shiftedElapsed = elapsed + gameState.offsetSec;

        // 현재 박자 인덱스 계산 (0부터 시작)
        const beatIndex = Math.floor(shiftedElapsed / beatLength);

        // 새로운 박자가 시작되었을 때만 처리
        if (beatIndex > gameState.lastBeatIndex && beatIndex >= 0) {
            gameState.lastBeatIndex = beatIndex;
            onBeat(beatIndex);
        }

        // 다음 프레임 요청
        gameState.animationFrameId = requestAnimationFrame(tick);
    }

    // 시작
    tick();
}

// 박자마다 실행되는 함수
function onBeat(beatIndex) {
    // 현재 라운드 내 박자 (0~15)
    const beatInRound = beatIndex % 16;

    // 라운드 번호 계산 (0부터 시작)
    const roundNumber = Math.floor(beatIndex / 16) + 1;

    // 라운드 전환 체크
    if (roundNumber > gameState.currentRound) {
        nextRound();
    }

    // 카운트다운 표시 (5, 6, 7박자에 3, 2, 1)
    if (beatInRound === 5) {
        countdownDisplay.textContent = '3';
    } else if (beatInRound === 6) {
        countdownDisplay.textContent = '2';
    } else if (beatInRound === 7) {
        countdownDisplay.textContent = '1';
    } else if (beatInRound === 8) {
        countdownDisplay.textContent = '';
    }

    // 8~15박자: 하이라이트 (0~7 인덱스)
    if (beatInRound >= 8 && beatInRound < 16) {
        const highlightIndex = beatInRound - 8;
        highlightCell(highlightIndex);
    } else {
        // 0~7박자: 모든 테두리 제거
        document.querySelectorAll('.grid-item').forEach(item => {
            item.classList.remove('active');
        });
    }
}

// 그리드 생성
function createGrid(roundNum) {
    gameGrid.innerHTML = '';
    const sequence = gameState.rounds[roundNum];

    if (!sequence) {
        console.error('라운드 데이터가 없습니다:', roundNum);
        return;
    }

    for (let i = 0; i < 8; i++) {
        const letter = sequence[i];
        const gridItem = document.createElement('div');
        gridItem.className = 'grid-item';
        gridItem.dataset.index = i;

        const img = document.createElement('img');
        img.src = `/${gameState.gameFolder}/images/${letter}.png`;
        img.alt = letter;

        const label = document.createElement('div');
        label.className = gameState.showLabels ? 'label' : 'label hidden';
        label.textContent = gameState.names[letter] || letter;

        gridItem.appendChild(img);
        gridItem.appendChild(label);
        gameGrid.appendChild(gridItem);
    }
}

// 셀 하이라이트
function highlightCell(index) {
    // 모든 활성화 제거
    document.querySelectorAll('.grid-item').forEach(item => {
        item.classList.remove('active');
    });

    // 현재 셀 활성화
    const currentCell = document.querySelector(`.grid-item[data-index="${index}"]`);
    if (currentCell) {
        currentCell.classList.add('active');
    }
}

// 다음 라운드
function nextRound() {
    gameState.currentRound++;

    if (gameState.currentRound > gameState.totalRounds) {
        endGame('5라운드를 모두 완료했습니다!');
    } else {
        // 메트로놈은 계속 돌아가고, 라운드만 업데이트
        roundDisplay.textContent = `${gameState.currentRound}/${gameState.totalRounds}`;
        createGrid(gameState.currentRound);
        countdownDisplay.textContent = '';
    }
}

// 게임 중단
function stopGame() {
    gameState.isPlaying = false;
    if (gameState.animationFrameId) {
        cancelAnimationFrame(gameState.animationFrameId);
        gameState.animationFrameId = null;
    }
    // 음악 정지
    if (gameState.songAudio) {
        gameState.songAudio.pause();
        gameState.songAudio.currentTime = 0;
    }
    endGame('게임이 중단되었습니다.');
}

// 게임 종료
function endGame(message) {
    gameState.isPlaying = false;
    if (gameState.animationFrameId) {
        cancelAnimationFrame(gameState.animationFrameId);
        gameState.animationFrameId = null;
    }
    // 음악 정지
    if (gameState.songAudio) {
        gameState.songAudio.pause();
        gameState.songAudio.currentTime = 0;
    }

    document.getElementById('end-message').textContent = message;
    showScreen('endScreen');
}

// 홈으로
function goHome() {
    showScreen('mainMenu');
}

// 화면 전환
function showScreen(screenName) {
    Object.values(screens).forEach(screen => {
        screen.classList.remove('active');
    });
    screens[screenName].classList.add('active');
}

// 페이지 로드 시 초기화
window.addEventListener('DOMContentLoaded', init);
