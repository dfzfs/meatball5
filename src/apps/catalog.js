// The shop window: what each built-in app is, in words, and where it sits on the phone. This file is all that is
// loaded for an app that is off; the app's own module (src/apps/<id>.js) is imported only when it is switched on.
export const COST = { zero: '토큰 0', low: '조금', tap: '누를 때만' };
// 「요약 확장이랑 같이 쓰기」: the apps whose records are handed to the memory extension (the date and place, people,
// ties, promises — the keys in src/core/share.js). Every other app stays Meatball's own. Shown on the home screen.
export const SHARED = ['scene', 'people', 'bonds', 'todo'];

// ext (4.28): the app moved out of Meatball into its own extension, this folder (= repository dfzfs/<ext>). The
// 앱스토어 downloads it with SillyTavern's own installer; its code is never in this repository any more.
// needs: [[app, what goes wrong without it]] — shown on the app's page while that app is off (with a 켜기 button)
export const BUILTIN = [
    // 상태
    { id: 'scene', icon: '🧭', name: '장면', tab: '요약', color: '#3a8ee6', cost: 'low', desc: '지금 언제 · 어디서 · 누구와 무슨 일인지 한눈에 요약해 두고, AI가 헷갈리지 않게 알려 줘요.' },
    { id: 'people', icon: '👥', name: '인물', tab: '소개', color: '#4d908e', cost: 'low', desc: '이야기에 나온 사람들을 한 줄 소개와 함께 모아 두고, 지금 장면에 있는 사람만 AI에 알려 줘요.' },
    { id: 'look', icon: '👕', name: '차림새', tab: '차림새', color: '#577590', cost: 'low', desc: '누가 뭘 입고 있는지, 어디를 다쳤는지 기억해서 다음 답에서 옷이나 상처가 멋대로 바뀌지 않게 해요.' },
    { id: 'bonds', icon: '💞', name: '관계', tab: '관계', color: '#e0567f', cost: 'low', desc: '두 사람이 어디까지 가까워졌는지 적어 두고, AI가 단계를 건너뛰지 않게 속도를 지켜요.' },
    { id: 'secrets', icon: '🔒', name: '비밀', tab: '비밀', color: '#6c5ce7', cost: 'low', desc: 'AI가 숨겨야 할 비밀을 먼저 말해 버리지 않게 지켜요. 비밀 내용은 본편 AI에 보내지 않아요.' },
    { id: 'heart', needs: [['bonds', '점수를 계산할 기록이 안 쌓여요']], icon: '💗', name: '호감', tab: '호감', color: '#ff5d8f', cost: 'zero', desc: '애정 · 신뢰를 숫자로, 질투와 마음 비교, 고백 · 청혼 · 이별 카드. 관계가 적은 것을 받아 셈해서 AI에 더 묻지 않아요.' },
    { id: 'mind', needs: [['scene', '지금 장면에 누가 있는지 몰라서 고를 사람이 없어요']], icon: '💭', name: '속마음', tab: '속마음', color: '#a78bfa', cost: 'tap', desc: '누르면 지금 장면 속 인물의 속마음을 살짝 보여 줘요. 나만 보고, 본편 AI에는 안 가요.' },
    { id: 'schedule', icon: '📆', name: '일정', color: '#7a6ad8', cost: 'tap', desc: '👥 공동 일정 안에 사람마다 루틴(시간대 · 일과 · 동선)이 색깔별로 들어가요. 🪄 한 번이면 다 짜 줘요.' },
    { id: 'calendar', needs: [['scene', '이야기 날짜가 넘어가지 않아요']], icon: '📅', name: '달력', color: '#3a8ee6', cost: 'zero', desc: '이야기 속 날짜를 달력으로 보여 주고, 내가 표시한 날이 다가오면 AI에 알려 줘요.' },
    { id: 'map', ext: 'meatball5-world', icon: '🗺', name: '지도', color: '#2f9e7a', cost: 'zero', desc: '다녀온 곳을 노선도로 그려요. 누가 어디 있는지, 가는 길, 건물 안까지 보여 줘요. 장면이 적어 둔 걸 읽기만 해요.' },
    { id: 'stats', icon: '❤️', name: '수치', tab: '수치', color: '#ff6b6b', cost: 'low', desc: '체력 · 기운처럼 내가 정한 수치를 막대로 보여 주고, 낮아지면 AI가 그에 맞게 쓰게 해요.' },
    { id: 'wallet', icon: '💰', name: '지갑', tab: '지갑', color: '#f4a261', cost: 'low', desc: '돈만 코드가 세어서, 없는 돈을 쓰지 않게 해요. 물건은 🎒 가방이 따로 세요.' },
    { id: 'bag', icon: '🎒', name: '인벤토리', tab: '인벤토리', color: '#c08552', cost: 'low', desc: '가진 물건을 칸으로 보여 주고, 잃은 물건이 다시 나오거나 없는 물건을 꺼내 쓰지 않게 해요.' },
    { id: 'life', needs: [['scene', '이야기 시간이 안 흘러서 허기 · 졸림이 줄지 않아요']], icon: '🧸', name: '생활', tab: '생활', color: '#f4978e', cost: 'low', desc: '시간이 흐르면 허기 · 졸림 · 청결 · 사람이 저절로 줄어요. 먹고 자고 씻고 누굴 만나면 다시 차요.' },
    // 지시
    { id: 'helper', icon: '😼', name: '도우미', color: '#f2a65a', cost: 'tap', desc: '미트볼 고양이에게 말로 시켜요. 고칠 걸 말하면 먼저 보여 주고 확인하면 고쳐요. 기능 질문에도 답해요.' },
    { id: 'director', ext: 'meatball5-direct', icon: '🎬', name: '지시', color: '#264653', cost: 'low', desc: '채팅에 남지 않는 지시를 적어요. 다음 답 한 번 · 이 장면 동안 · 계속 중에서 골라요.' },
    { id: 'echo', ext: 'meatball5-direct', icon: '🔁', name: '되풀이 막기', color: '#2a9d8f', cost: 'zero', desc: '같은 표현 · 같은 첫머리가 답마다 되풀이되면, 되풀이되는 동안만 살짝 말려요.' },
    { id: 'guard', ext: 'meatball5-direct', icon: '🛡', name: '어긋남 지킴이', color: '#5c7cfa', cost: 'low', desc: 'AI 답이 적어 둔 것과 어긋나면(없는 사람이 말함, 벗은 옷을 입고 있음, 없는 돈을 씀) 잡아내고, 다음 답에서 조용히 바로잡게 해요.' },
    { id: 'todo', needs: [['scene', '이야기 시간을 몰라서 「오늘까지 · 늦음」을 못 세요']], icon: '📌', name: '약속', color: '#e76f51', cost: 'low', desc: '이야기 속 약속 · 할 일을 적어 두고, AI가 잊지 않게 열린 것만 알려 줘요.' },
    { id: 'memo', icon: '📝', name: '메모', tab: '메모', color: '#43aa8b', cost: 'zero', desc: '이 채팅에서 AI가 늘 기억했으면 하는 걸 적어 둬요. 적은 그대로만 보내요.' },
    { id: 'record', icon: '📒', name: '기록', tab: '답 기록', color: '#e9c46a', cost: 'zero', desc: '답마다 무엇이 적혔는지 한눈에 보고, 틀리게 읽은 답만 골라 다시 읽혀요.' },
    { id: 'choices', ext: 'meatball5-talk', icon: '🎯', name: '선택지', color: '#ef476f', cost: 'tap', desc: 'AI 답 끝의 선택지를 누르기 쉬운 목록으로 보여 주고, 누르면 입력창에 넣어 줘요.' },
    { id: 'lore', icon: '📘', name: '설정집', tab: '설정집', color: '#8d6e63', cost: 'tap', desc: '카드 · 로어북 · 대화를 통째로 읽어 설정집 한 권을 만들어요. 미트볼이 AI를 부를 때마다 이 설정집이 잘리지 않고 다 들어가요.' },
    { id: 'custom', icon: '🧩', name: '내 칸', tab: '내 칸', color: '#5e60ce', cost: 'low', desc: '내가 정한 것을 따로 적게 해요(예: 명성, 마나, 수상함). 칸을 만들 때만 읽기에 한 줄이 늘어요.' },
    // 재미
    { id: 'fate', ext: 'meatball5-world', icon: '🃏', name: '운명', tab: '운명 카드', color: '#3d348b', cost: 'zero', desc: '축복 · 저주 · 사건 카드를 뽑아요. 몇 답 동안 이야기에 스며들다 저절로 꺼져요.' },
    { id: 'group', ext: 'meatball5-talk', icon: '💬', name: '단체방', tab: '단체방', color: '#00b4d8', cost: 'tap', desc: '인물들끼리의 단체 대화방. 누르면 자기들끼리 떠드는 몇 줄을 받아요.' },
    { id: 'hypno', ext: 'meatball5-world', icon: '💫', name: '최면', tab: '최면', color: '#7b2cbf', cost: 'zero', desc: '한 인물에게 암시를 걸어요. 정한 답 수만큼 따르다가 풀려요.' },
    { id: 'dice', ext: 'meatball5-talk', icon: '🎲', name: '주사위', color: '#7c5cff', cost: 'tap', desc: '판정이 필요할 때 눌러서 굴려요. 결과는 다음 답에 한 번만 반영돼요.' },
    { id: 'contacts', ext: 'meatball5-talk', icon: '📞', name: '연락', tab: '문자', color: '#34c759', cost: 'tap', desc: '이야기 속 인물에게 문자를 보내고 답장을 받아요. 주고받은 문자는 다음 답에 한 번 알려 줘요.' },
    { id: 'fortune', ext: 'meatball5-world', icon: '🔮', name: '점집', tab: '점집', color: '#9b5de5', cost: 'tap', desc: '이야기 속 하루에 한 번 운세를 뽑아요. 원하면 그날의 운이 이야기에 살짝 스며들어요.' },
    { id: 'music', ext: 'meatball5-world', icon: '🎵', name: '추천 음악', color: '#ff8fab', cost: 'tap', desc: '누르면 지금 장면에 어울리는 실제 곡을 하나 골라 줘요.' },
    { id: 'twist', ext: 'meatball5-world', icon: '🌀', name: '이야기 장치', tab: '장치', color: '#118ab2', cost: 'zero', desc: '이야기가 알아서 조금씩 출렁이게 하는 장치 열 가지. AI를 따로 부르지 않아요.' },
    { id: 'touch', ext: 'meatball5-talk', needs: [['bonds', '누가 연인인지 몰라서 아무 일도 안 일어나요']], icon: '💌', name: '연인의 손길', tab: '연인의 손길', color: '#ff5d8f', cost: 'zero', desc: '연인(한 명만)이 가끔 내 폰을 몰래 만져요. 연락처 이름 · 달력 · 쪽지 · 돈 · 물건 · 약속까지. 티 나게, AI 호출 없이.' },
    { id: 'news', ext: 'meatball5-world', icon: '📰', name: '소식', tab: '소식', color: '#6c7a89', cost: 'tap', desc: '누르면 이야기 속 세상의 소식 몇 줄을 만들어 줘요. 원하면 소문으로 이야기에 흘려 넣어요.' },
    // 4.30 🎮 미트볼 순간: was inside Meatball (moment/, 4.26–4.29); now downloaded like the others
    { id: 'moment', ext: 'meatball5-talk', icon: '🎲', name: '미트볼 순간', color: '#e76f51', cost: 'tap', desc: '소설이 흘러가다 내가 답하거나 고를 순간(대화 · 문자 · 통화 · 갈림길 · 주사위)이 오면 답 밑에 카드가 떠요.' },
    // 5.0 🫧 몸과 마음의 셋째 부분 (core)
    { id: 'mood', icon: '🫧', name: '무들렛', tab: '기분', color: '#f78fb3', cost: 'low', desc: '시간이 지나면 사라지는 기분 조각(「창피함 +2 · 6시간」)이 모여 지금 감정이 돼요. 욕구가 바닥나면 저절로 붙어요.' },
    // 5.0 🎮 게임 앱 (meatball5-game): each switched on and off by itself; only the ones on talk to each other
    { id: 'skills', ext: 'meatball5-game', icon: '✨', name: '기술', color: '#f9c74f', cost: 'low', desc: '한 일에서 경험치가 쌓여 기술 레벨(1~10)이 올라요. 일반 기술과 그 세계만의 기술. 직업 · 제작 · 장비가 이 레벨을 봐요.' },
    { id: 'traits', ext: 'meatball5-game', icon: '🧬', name: '특성', color: '#90be6d', cost: 'zero', desc: '성격 셋을 고르거나 점수로 골라요. 욕구가 줄어드는 빠르기, 잘 드는 기분, 기술 오르는 빠르기가 달라져요.' },
    { id: 'job', ext: 'meatball5-game', icon: '💼', name: '직업', color: '#577590', cost: 'low', desc: '일상: 그 세계 직업 10단계 · 근무 · 성과 · 승진 · 급여. 모험: 클래스 · 레벨 · 주 능력치 · 스킬.' },
    { id: 'chance', ext: 'meatball5-game', needs: [['job', '일하는 곳이 없어서 아무 일도 안 일어나요']], icon: '🃏', name: '찬스 카드', color: '#f3722c', cost: 'zero', desc: '근무 중에 가끔 고를 일이 생겨요. 고른 대로 성과 · 돈이 바뀌어요.' },
    { id: 'reward', ext: 'meatball5-game', icon: '🎁', name: '보상', color: '#ffb703', cost: 'zero', desc: '하루의 바람 · 열망 · 업적에서 점수가 쌓이고, 보상 상점에서 오래가는 혜택으로 바꿔요.' },
    { id: 'gear', ext: 'meatball5-game', needs: [['bag', '낄 물건이 없어요']], icon: '🛡', name: '장비', color: '#6d597a', cost: 'low', desc: '무기 · 방어구 · 장신구 · 도구 칸에 인벤토리 물건을 껴요. 능력치 보너스, 원하면 내구도.' },
    { id: 'home', ext: 'meatball5-game', icon: '🏠', name: '거처', color: '#bc6c25', cost: 'low', desc: '사는 곳이나 은신처: 바리케이드 · 보관함 · 수도 · 전기 · 청구서, 제작으로 만든 불 · 밭 · 우리.' },
    { id: 'craft', ext: 'meatball5-game', needs: [['bag', '재료를 셀 곳이 없어요']], icon: '🔨', name: '제작', color: '#8d6e63', cost: 'low', desc: '자급자족일 때만 켜요. 인벤토리 재료를 실제로 줄여 만들고, 밭에 심고, 가축을 길러요.' },
    { id: 'market', ext: 'meatball5-game', needs: [['wallet', '낼 돈을 셀 곳이 없어요']], icon: '🛒', name: '마켓', color: '#2a9d8f', cost: 'tap', desc: '가게 장면에서 진열을 보고(처음 한 번 AI) 사요. 돈은 지갑에서, 물건은 인벤토리로.' },
    { id: 'infect', ext: 'meatball5-game', icon: '🦠', name: '감염', color: '#7f9a65', cost: 'low', desc: '아포칼립스일 때 켜요. 그 세계의 위협에게 물리거나 긁히면 이야기 시간으로 감염이 진행돼요. 치료하면 멈춰요.' },
    { id: 'loot', ext: 'meatball5-game', needs: [['bag', '챙긴 물건을 넣을 곳이 없어요']], icon: '🔦', name: '뒤지기', color: '#6c757d', cost: 'tap', desc: '버려진 곳을 뒤져 남은 물건을 챙겨요. 무게를 보고 골라요.' },
    { id: 'quest', ext: 'meatball5-world', icon: '📜', name: '의뢰', color: '#9c6644', cost: 'low', desc: '소식 게시판에 의뢰가 붙어요. 받으면 진행 칸(「들쥐 2/4」)이 싸움 · 한 일로 저절로 올라가요.' },
];

// The phone's three shelves. An entry with one app opens that app; an entry with several is one page whose inner
// tabs are those apps (each still switches on and off by itself, so an unused part costs nothing).
export const SHELVES = [
    { id: 'state', icon: '📋', name: '상태', hint: '지금 이야기가 어떤지', entries: [
        { id: 'lore', apps: ['lore'] },
        { id: 'scene', apps: ['scene'] },
        { id: 'cast', front: true, icon: '👥', name: '인물', color: '#4d908e', desc: '사람마다 소개 · 차림새 · 관계 · 호감 · 비밀 · 속마음을 한 장에. 부분마다 켜고 꺼요', apps: ['people', 'look', 'bonds', 'heart', 'secrets', 'mind'] },
        { id: 'plan', icon: '📆', name: '일정', color: '#7a6ad8', desc: '약속 · 달력 · 사람별 루틴을 한 곳에. 부분마다 켜고 꺼요', apps: ['todo', 'calendar', 'schedule'] },
        { id: 'map', apps: ['map'] },
        { id: 'body', front: true, icon: '🫧', name: '몸과 마음', color: '#ff6b6b', desc: '게이지 · 욕구 · 기분을 한 곳에. 부분마다 켜고 꺼요', apps: ['stats', 'life', 'mood'] },
        { id: 'wallet', icon: '💰', name: '지갑', color: '#f4a261', desc: '돈, 그리고 가게에서 사기', apps: ['wallet', 'market'] },
        { id: 'bag', icon: '🎒', name: '인벤토리', color: '#c08552', desc: '가진 물건 · 무게, 그리고 뒤지기', apps: ['bag', 'loot'] },
        { id: 'custom', apps: ['custom'] },
    ] },
    { id: 'direct', icon: '🎬', name: '지시', hint: '이야기를 내 뜻대로', entries: [
        { id: 'helper', apps: ['helper'] },
        { id: 'director', apps: ['director'] },
        { id: 'echo', apps: ['echo'] },
        { id: 'guard', apps: ['guard'] },
        { id: 'memo', apps: ['memo'] },
        { id: 'record', apps: ['record'] },
    ] },
    { id: 'game', icon: '🎮', name: '게임', hint: '켠 것끼리만 이어져요', entries: [
        { id: 'skills', apps: ['skills'] },
        { id: 'traits', apps: ['traits'] },
        { id: 'job', icon: '💼', name: '직업', color: '#577590', desc: '직업과 근무 중 찬스 카드', apps: ['job', 'chance'] },
        { id: 'reward', apps: ['reward'] },
        { id: 'gear', apps: ['gear'] },
        { id: 'home', apps: ['home'] },
        { id: 'craft', apps: ['craft'] },
        { id: 'infect', apps: ['infect'] },
    ] },
    { id: 'fun', icon: '🎡', name: '재미', hint: '누를 때만 움직여요', entries: [
        { id: 'moment', icon: '🎮', name: '미트볼 순간', color: '#e76f51', desc: '대화 · 문자 · 갈림길 순간, 답 끝 선택지, 판정 주사위', apps: ['moment', 'choices', 'dice'] },
        { id: 'contacts', icon: '📞', name: '연락', color: '#34c759', desc: '인물과 문자, 단체방, 연인이 몰래 만진 폰', apps: ['contacts', 'group', 'touch'] },
        { id: 'news', icon: '📰', name: '소식', color: '#6c7a89', desc: '세상 소식과 의뢰 게시판', apps: ['news', 'quest'] },
        { id: 'twist', icon: '🌀', name: '이야기 장치', color: '#118ab2', desc: '저절로 출렁이는 장치 · 운명 카드 · 오늘의 운 · 암시', apps: ['twist', 'fate', 'fortune', 'hypno'] },
        { id: 'music', apps: ['music'] },
    ] },
];
// 5.0 🎮 게임처럼 켜기: a bundle switches a set of apps on, wears its theme (unless the person picked one) and suggests
// reading the world. Nothing more: it has no code of its own, and any app can be switched off again one by one.
export const BUNDLES = [
    { id: 'rp', icon: '💕', name: '기본 롤플', desc: '게임 없이 · 생활 수치 · 기분 · 호감 · 관계 · 날짜만 가볍게 세요', apps: ['scene', 'people', 'life', 'mood', 'bonds', 'heart', 'mind', 'calendar', 'record'] },
    { id: 'life', icon: '🏠', name: '인생 시뮬', theme: 'life', desc: '욕구 · 기분 · 기술 · 직업 · 보상으로 하루하루를 살아요', set: { cfg: { job: { mode: 'life' } } }, apps: ['scene', 'stats', 'life', 'mood', 'bag', 'wallet', 'skills', 'traits', 'job', 'chance', 'reward', 'home', 'todo', 'calendar'] },
    { id: 'self', icon: '🏝', name: '자급자족', theme: 'self', desc: '맨손에서 모으고 · 만들고 · 심고 · 길러요', apps: ['scene', 'life', 'mood', 'bag', 'skills', 'craft', 'home', 'reward'] },
    { id: 'apoc', icon: '🧟', name: '아포칼립스', theme: 'apoc', desc: '다치고 · 뒤지고 · 막고 · 버텨요', apps: ['scene', 'stats', 'life', 'mood', 'bag', 'loot', 'skills', 'traits', 'home', 'gear', 'infect'] },
    { id: 'rpg', icon: '⚔', name: '판타지 RPG', theme: 'rpg', desc: '레벨 · 장비 · 의뢰 · 가게', set: { cfg: { job: { mode: 'adv' } }, store: { stats: { bars: [{ key: 'hp', name: 'HP', icon: '❤️', max: 100, start: 100 }, { key: 'mp', name: 'MP', icon: '🔷', max: 50, start: 50 }] } } }, apps: ['scene', 'stats', 'mood', 'bag', 'wallet', 'market', 'skills', 'job', 'gear', 'news', 'quest'] },
];
export const GAME_APPS = ['skills', 'traits', 'job', 'chance', 'reward', 'gear', 'home', 'craft', 'market', 'loot', 'quest', 'infect'];
export const entryOf = (id) => { for (const s of SHELVES) for (const e of s.entries) if (e.id === id) return e; return null; };
// Where an app lives: -> { shelf, entry } (null for an app from outside)
export const homeOf = (appId) => { for (const s of SHELVES) for (const e of s.entries) if (e.apps.includes(appId)) return { shelf: s, entry: e }; return null; };

// Kept for older code that still asks for groups.
export const GROUPS = SHELVES.map((s) => ({ id: s.id, name: s.name, hint: s.hint }));

// First-run question: 「어떤 롤플을 해요?」
export const PRESETS = [
    { id: 'story', icon: '📖', name: '이야기만 편하게', desc: '가장 가볍게. 상황 요약만 적어 두고 되풀이를 막아요.', apps: ['lore', 'scene', 'people', 'echo', 'record', 'helper'] },
    { id: 'romance', icon: '💕', name: '연애 · 관계 중심', desc: '천천히 가까워지고, 비밀은 지켜요.', apps: ['lore', 'scene', 'people', 'bonds', 'secrets', 'look', 'mind', 'echo', 'record', 'helper'] },
    { id: 'sim', icon: '🎒', name: '생활 · 모험 시뮬', desc: '돈 · 수치 · 생활 · 약속을 세고, 판정은 주사위로.', apps: ['lore', 'scene', 'people', 'wallet', 'bag', 'stats', 'life', 'todo', 'calendar', 'schedule', 'map', 'dice', 'record', 'helper'] },
    { id: 'direct', icon: '🎬', name: '내가 감독', desc: '몰래 지시를 넣고, 선택지 · 장치로 이야기를 굴려요.', apps: ['lore', 'director', 'memo', 'secrets', 'echo', 'scene', 'choices', 'twist', 'record', 'helper'] },
];
