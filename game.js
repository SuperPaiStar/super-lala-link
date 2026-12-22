/* ============================================================
   超级辣辣连连看 · 游戏逻辑
   纯原生 JavaScript，无外部依赖。所有 27 关都保证唯一解。
   ============================================================ */

(() => {
  'use strict';

  const GAME_TITLE = '超级辣辣连连看';
  const SAVE_KEY = 'lala-link-save-v1';
  const DEFAULT_SHOW = 3;
  const DEFAULT_HINT = 5;
  const DOUBLE_TAP_MS = 350;

  // 六张照片都是用户上传的辣辣本猫。
  const CATS = [
    {
      thumb: './assets/photos/lala-1-sm.webp',
      full: './assets/photos/lala-1.webp',
      title: '本辣出场',
      tag: '眼神杀',
      caption: '眉头一皱，发现这个位置很不错。',
      alt: '辣辣皱着眉头的近距离特写'
    },
    {
      thumb: './assets/photos/lala-2-sm.webp',
      full: './assets/photos/lala-2.webp',
      title: '被窝辣',
      tag: '床霸',
      caption: '床单一铺好，辣辣自动就位。',
      alt: '辣辣趴在浅蓝色床单上'
    },
    {
      thumb: './assets/photos/lala-3-sm.webp',
      full: './assets/photos/lala-3.webp',
      title: '大眼睛辣',
      tag: '警觉',
      caption: '眼睛瞪得圆圆的：罐头是不是开了？',
      alt: '辣辣睁着圆圆的大眼睛看向镜头'
    },
    {
      thumb: './assets/photos/lala-4-sm.webp',
      full: './assets/photos/lala-4.webp',
      title: '端坐辣',
      tag: '端庄',
      caption: '端端正正坐好，等铲屎官交出零食。',
      alt: '辣辣端坐在床边'
    },
    {
      thumb: './assets/photos/lala-5-sm.webp',
      full: './assets/photos/lala-5.webp',
      title: '巡逻辣',
      tag: '巡逻',
      caption: '地毯巡逻中，顺便检查玩具。',
      alt: '辣辣在地毯上向前巡逻'
    },
    {
      thumb: './assets/photos/lala-6-sm.webp',
      full: './assets/photos/lala-6.webp',
      title: '陪玩辣',
      tag: '营业',
      caption: '羽毛一出，辣辣立刻开始营业。',
      alt: '辣辣趴在麻布地毯上，旁边放着羽毛玩具'
    }
  ];

  const MASCOT_TIPS = [
    '单击格子打 × 排除，双击格子请辣辣落座。',
    '放错了也没关系，双击把辣辣抱走，再换一个位置。',
    '先找只有一个位置可选的行或列，会轻松很多。',
    '辣辣不喜欢贴贴：上下左右和斜对角都要空出来。',
    '点「提示」，辣辣会悄悄告诉你下一个位置。'
  ];

  const LEVELS = Array.isArray(window.LALA_LEVELS) ? window.LALA_LEVELS : [];
  const LEVEL_BY_ID = new Map(LEVELS.map((level) => [Number(level.id), level]));

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const dom = {
    homeScreen: $('#homeScreen'),
    gameScreen: $('#gameScreen'),

    homeWall: $('#homeWall'),
    homeGalleryBtn: $('#homeGalleryBtn'),
    homeGalleryBtn2: $('#homeGalleryBtn2'),
    homeLevelsBtn: $('#homeLevelsBtn'),
    startBtn: $('#startBtn'),
    startBtnLabel: $('#startBtnLabel'),
    startBtnMeta: $('#startBtnMeta'),
    howBtn: $('#howBtn'),
    specialBtn: $('#specialBtn'),
    homeProgress: $('#homeProgress'),

    backBtn: $('#backBtn'),
    levelTitle: $('#levelTitle'),
    gameBrand: $('.game-brand'),
    eyeBtn: $('#eyeBtn'),
    gameSettingsBtn: $('#gameSettingsBtn'),
    helpBtn: $('#helpBtn'),
    gameGalleryBtn: $('#gameGalleryBtn'),
    rosterGroup: $('#rosterGroup'),
    progressCount: $('#progressCount'),
    progressTotal: $('#progressTotal'),
    statusText: $('#statusText'),
    timer: $('#timer'),
    restartBtn: $('#restartBtn'),
    boardWrap: $('#boardWrap'),
    coordCols: $('#coordCols'),
    coordRows: $('#coordRows'),
    board: $('#board'),
    clearBtn: $('#clearBtn'),
    showBtn: $('#showBtn'),
    showCat: $('#showCat'),
    showBadge: $('#showBadge'),
    hintBtn: $('#hintBtn'),
    hintBadge: $('#hintBadge'),
    coordsBtn: $('#coordsBtn'),
    gameMascot: $('#gameMascot'),
    mascotImg: $('#mascotImg'),
    mascotText: $('#mascotText'),

    rulesDialog: $('#rulesDialog'),
    galleryDialog: $('#galleryDialog'),
    levelsDialog: $('#levelsDialog'),
    levelsBody: $('#levelsBody'),
    settingsDialog: $('#settingsDialog'),
    winDialog: $('#winDialog'),
    confirmDialog: $('#confirmDialog'),
    galleryGrid: $('#galleryGrid'),

    soundToggle: $('#soundToggle'),
    colorblindToggle: $('#colorblindToggle'),
    coordsToggle: $('#coordsToggle'),
    settingsRestartBtn: $('#settingsRestartBtn'),
    resetProgressBtn: $('#resetProgressBtn'),

    winConfetti: $('#winConfetti'),
    winPhotoStrip: $('#winPhotoStrip'),
    winSub: $('#winSub'),
    winTime: $('#winTime'),
    winHelp: $('#winHelp'),
    winBest: $('#winBest'),
    nextLevelBtn: $('#nextLevelBtn'),
    nextLevelLabel: $('#nextLevelLabel'),
    nextLevelMeta: $('#nextLevelMeta'),
    winReplayBtn: $('#winReplayBtn'),
    winHomeBtn: $('#winHomeBtn'),
    winGalleryBtn: $('#winGalleryBtn'),

    confirmTitle: $('#confirmTitle'),
    confirmText: $('#confirmText'),
    confirmCancel: $('#confirmCancel'),
    confirmOk: $('#confirmOk'),

    toast: $('#toast')
  };

  const state = {
    screen: 'home',
    level: null,
    n: 0,
    cats: new Set(),
    excluded: new Set(),
    lastTap: null,
    showLeft: DEFAULT_SHOW,
    hintLeft: DEFAULT_HINT,
    showsUsed: 0,
    hintsUsed: 0,
    won: false,
    hintTimeout: 0,
    winTimeout: 0,
    nextLevelId: null,
    focusIndex: 0
  };

  const timer = {
    base: 0,
    startAt: 0,
    running: false,
    intervalId: 0
  };

  let save = loadSave();
  let audioCtx = null;
  let toastTimer = 0;
  let pendingConfirm = null;

  // ------------------------------------------------------------
  // 小工具
  // ------------------------------------------------------------

  function defaultSave() {
    return {
      completed: {},
      lastLevel: null,
      settings: {
        sound: true,
        colorblind: false,
        coords: false
      }
    };
  }

  function loadSave() {
    const base = defaultSave();
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) return base;
      const data = JSON.parse(raw);
      if (!data || typeof data !== 'object') return base;

      if (data.settings && typeof data.settings === 'object') {
        base.settings.sound = data.settings.sound !== false;
        base.settings.colorblind = Boolean(data.settings.colorblind);
        base.settings.coords = Boolean(data.settings.coords);
      }

      if (data.completed && typeof data.completed === 'object') {
        for (const [idText, record] of Object.entries(data.completed)) {
          const id = Number(idText);
          if (!LEVEL_BY_ID.has(id) || !record || typeof record !== 'object') continue;
          const bestTime = Number(record.bestTime);
          if (!Number.isFinite(bestTime)) continue;
          base.completed[id] = {
            bestTime: Math.max(0, Math.floor(bestTime)),
            helps: Math.max(0, Math.floor(Number(record.helps) || 0))
          };
        }
      }

      if (data.lastLevel != null && LEVEL_BY_ID.has(Number(data.lastLevel))) {
        base.lastLevel = Number(data.lastLevel);
      }
    } catch (error) {
      // 隐私模式或文件协议下 localStorage 可能不可用，此时直接用内存存档。
    }
    return base;
  }

  function persist() {
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch (error) {
      // 忽略无法写入的情况，保证游戏仍可继续。
    }
  }

  function hasCompleted(id) {
    return Boolean(save.completed[Number(id)]);
  }

  function completedCount() {
    return LEVELS.reduce((count, level) => count + (hasCompleted(level.id) ? 1 : 0), 0);
  }

  function formatTime(seconds) {
    const total = Math.max(0, Math.floor(seconds));
    const minutes = Math.floor(total / 60);
    const secs = total % 60;
    return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function letterForColumn(column) {
    return String.fromCharCode(65 + column);
  }

  function coordinateFor(index, n = state.n) {
    const row = Math.floor(index / n);
    const column = index % n;
    return `${letterForColumn(column)}${row + 1}`;
  }

  function levelMeta(level) {
    if (!level) return '';
    return level.special
      ? `第 ${level.id} 关 · 原版同款`
      : `第 ${level.id} 关 · ${level.size}×${level.size}`;
  }

  function photoIndexForRow(row, levelId) {
    return (row + Number(levelId) + 2) % CATS.length;
  }

  function pickRandom(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  // ------------------------------------------------------------
  // 存档与首页
  // ------------------------------------------------------------

  function getSuggestedLevel() {
    const lastId = Number(save.lastLevel);
    if (lastId && LEVEL_BY_ID.has(lastId) && !hasCompleted(lastId)) {
      return LEVEL_BY_ID.get(lastId);
    }
    return LEVELS.find((level) => !hasCompleted(level.id)) || LEVELS[0] || null;
  }

  function updateHome() {
    const suggestion = getSuggestedLevel();
    if (!suggestion) return;

    const done = completedCount();
    const allDone = done === LEVELS.length;

    dom.startBtn.dataset.levelId = String(suggestion.id);
    if (done === 0) {
      dom.startBtnLabel.textContent = '开始占座';
    } else if (allDone) {
      dom.startBtnLabel.textContent = '再玩一轮';
    } else {
      dom.startBtnLabel.textContent = '继续占座';
    }

    dom.startBtnMeta.textContent = allDone
      ? `${LEVELS.length} 关全部通关 · 随时再玩`
      : levelMeta(suggestion);

    dom.homeProgress.textContent = `已通关 ${done} / ${LEVELS.length} · 全部关卡已开放`;
  }

  function showHome(options = {}) {
    cancelWinTimeout();
    clearTransientMarks();
    resetTapTracking();
    stopTimer();
    resetTimer();

    state.won = false;
    state.screen = 'home';

    dom.gameScreen.hidden = true;
    dom.homeScreen.hidden = false;
    closeAllDialogs();
    updateHome();
    document.title = GAME_TITLE;

    if (!options.initial) {
      window.scrollTo(0, 0);
    }
  }

  // ------------------------------------------------------------
  // 照片、规则图和通关图
  // ------------------------------------------------------------

  function renderHomeWall() {
    dom.homeWall.innerHTML = '';
    const tilts = [-3.2, 2.3, 3.1, -2.1, 2.8, -2.9];
    const fragment = document.createDocumentFragment();

    CATS.forEach((cat, index) => {
      const card = document.createElement('div');
      card.className = 'wall-photo';
      card.style.setProperty('--tilt', `${tilts[index]}deg`);

      const img = document.createElement('img');
      img.src = cat.full;
      img.alt = cat.alt;
      img.width = 720;
      img.height = 720;
      img.decoding = 'async';

      const indexLabel = document.createElement('span');
      indexLabel.className = 'wall-index';
      indexLabel.textContent = String(index + 1).padStart(2, '0');

      card.append(img, indexLabel);
      fragment.append(card);
    });

    dom.homeWall.append(fragment);
  }

  function renderRoster() {
    dom.rosterGroup.innerHTML = '';
    const fragment = document.createDocumentFragment();
    CATS.forEach((cat) => {
      const img = document.createElement('img');
      img.src = cat.thumb;
      img.alt = '';
      img.width = 64;
      img.height = 64;
      img.decoding = 'async';
      fragment.append(img);
    });
    dom.rosterGroup.append(fragment);
  }

  function renderWinStrip() {
    dom.winPhotoStrip.innerHTML = '';
    const tilts = [-8, 5, -3, 7, -5, 8];
    const fragment = document.createDocumentFragment();
    CATS.forEach((cat, index) => {
      const img = document.createElement('img');
      img.src = cat.thumb;
      img.alt = '';
      img.width = 64;
      img.height = 64;
      img.decoding = 'async';
      img.style.setProperty('--tilt', `${tilts[index]}deg`);
      fragment.append(img);
    });
    dom.winPhotoStrip.append(fragment);
  }

  function renderGallery() {
    dom.galleryGrid.innerHTML = '';
    const tilts = [-0.7, 0.6, 0.8, -0.5, 0.5, -0.6];
    const fragment = document.createDocumentFragment();

    CATS.forEach((cat, index) => {
      const card = document.createElement('figure');
      card.className = 'gallery-card';
      card.style.setProperty('--tilt', `${tilts[index]}deg`);

      const img = document.createElement('img');
      img.src = cat.full;
      img.alt = cat.alt;
      img.width = 720;
      img.height = 720;
      img.loading = 'lazy';
      img.decoding = 'async';

      const caption = document.createElement('figcaption');
      const title = document.createElement('h3');
      title.textContent = cat.title;
      const tag = document.createElement('span');
      tag.textContent = cat.tag;
      title.append(tag);

      const text = document.createElement('p');
      text.textContent = cat.caption;

      caption.append(title, text);
      card.append(img, caption);
      fragment.append(card);
    });

    dom.galleryGrid.append(fragment);
  }

  function buildMiniGrid(container, kind) {
    container.innerHTML = '';
    container.dataset.mini = kind;

    for (let index = 0; index < 9; index += 1) {
      const cell = document.createElement('span');
      cell.className = 'mini-cell';
      if (index === 4) {
        cell.classList.add('cat');
        const img = document.createElement('img');
        img.src = CATS[2].thumb;
        img.alt = '';
        img.width = 72;
        img.height = 72;
        img.decoding = 'async';
        cell.append(img);
      } else {
        cell.classList.add('x');
        cell.textContent = '×';
      }
      container.append(cell);
    }
  }

  function buildMiniGrids() {
    $$('[data-mini]').forEach((container) => {
      buildMiniGrid(container, container.dataset.mini);
    });
  }

  // ------------------------------------------------------------
  // 棋盘渲染
  // ------------------------------------------------------------

  function startLevel(levelId) {
    const level = LEVEL_BY_ID.get(Number(levelId));
    if (!level) return;

    cancelWinTimeout();
    clearTransientMarks();
    closeAllDialogs();

    state.level = level;
    state.screen = 'game';
    state.n = level.size;
    state.cats.clear();
    state.excluded.clear();
    state.lastTap = null;
    state.showLeft = DEFAULT_SHOW;
    state.hintLeft = DEFAULT_HINT;
    state.showsUsed = 0;
    state.hintsUsed = 0;
    state.won = false;
    state.nextLevelId = null;
    state.focusIndex = 0;

    save.lastLevel = level.id;
    persist();

    dom.homeScreen.hidden = true;
    dom.gameScreen.hidden = false;

    dom.gameBrand.textContent = level.special
      ? '原版第 67 关 · 截图同款'
      : GAME_TITLE;
    dom.levelTitle.textContent = `第 ${level.id} 关`;
    dom.progressTotal.textContent = String(level.size);
    dom.showCat.src = CATS[(level.id + 1) % CATS.length].thumb;
    dom.mascotImg.src = CATS[(level.id + 3) % CATS.length].thumb;
    dom.mascotText.textContent = MASCOT_TIPS[Math.abs(Number(level.id)) % MASCOT_TIPS.length];
    dom.timer.textContent = '00:00';
    dom.boardWrap.classList.toggle('show-coords', save.settings.coords);
    dom.coordsBtn.setAttribute('aria-pressed', String(save.settings.coords));

    renderBoard();
    setStatus('单击打 × 排除，双击请辣辣落座');
    updateCounters();

    document.title = `第 ${level.id} 关 · ${GAME_TITLE}`;
    window.scrollTo(0, 0);

    startTimer();
  }

  function renderBoard() {
    const level = state.level;
    if (!level) return;
    const n = level.size;
    const gap = n >= 9 ? 3 : n >= 8 ? 4 : 5;

    dom.boardWrap.style.setProperty('--n', String(n));
    dom.boardWrap.style.setProperty('--cell-gap', `${gap}px`);
    dom.board.setAttribute('aria-label', '辣辣占座棋盘。单击打叉排除，双击放辣辣。');
    dom.board.setAttribute('aria-rowcount', String(n));
    dom.board.setAttribute('aria-colcount', String(n));
    dom.board.classList.remove('is-won');
    dom.board.innerHTML = '';

    const fragment = document.createDocumentFragment();

    for (let index = 0; index < n * n; index += 1) {
      const row = Math.floor(index / n);
      const column = index % n;
      const region = level.regions[index];

      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'cell';
      cell.dataset.index = String(index);
      cell.dataset.row = String(row);
      cell.dataset.col = String(column);
      cell.dataset.region = String(region);
      cell.style.setProperty('--tile-color', `var(--tile-${region})`);
      cell.style.setProperty('--tilt', `${(((row * 3 + column * 5 + level.id) % 5) - 2) * 0.9}deg`);
      cell.setAttribute('role', 'gridcell');
      cell.setAttribute('aria-rowindex', String(row + 1));
      cell.setAttribute('aria-colindex', String(column + 1));
      cell.setAttribute('aria-pressed', 'false');
      cell.tabIndex = index === 0 ? 0 : -1;

      const number = document.createElement('span');
      number.className = 'region-num';
      number.setAttribute('aria-hidden', 'true');
      number.textContent = String(region + 1);

      const xMark = document.createElement('span');
      xMark.className = 'x-mark';
      xMark.setAttribute('aria-hidden', 'true');

      cell.append(number, xMark);

      fragment.append(cell);
    }

    dom.board.append(fragment);
    renderCoordinates(n);
    refreshBoard();
  }

  function renderCoordinates(n) {
    const cols = document.createDocumentFragment();
    const rows = document.createDocumentFragment();

    for (let column = 0; column < n; column += 1) {
      const label = document.createElement('span');
      label.textContent = letterForColumn(column);
      cols.append(label);
    }
    for (let row = 0; row < n; row += 1) {
      const label = document.createElement('span');
      label.textContent = String(row + 1);
      rows.append(label);
    }

    dom.coordCols.innerHTML = '';
    dom.coordRows.innerHTML = '';
    dom.coordCols.append(cols);
    dom.coordRows.append(rows);
  }

  function cellAriaLabel(index, conflicts) {
    const level = state.level;
    if (!level) return '';
    const row = Math.floor(index / level.size);
    const column = index % level.size;
    const region = level.regions[index] + 1;
    const hasCat = state.cats.has(index);
    const hasX = state.excluded.has(index) && !hasCat;
    const stateText = hasCat ? '有辣辣' : hasX ? '已打叉排除' : '空位';
    let label = `${letterForColumn(column)}${row + 1}，第 ${row + 1} 行第 ${column + 1} 列，区域 ${region}，${stateText}`;
    if (hasCat && conflicts.has(index)) label += '，位置冲突';
    return label;
  }

  function getConflicts() {
    const cats = Array.from(state.cats);
    const conflicts = new Set();
    const n = state.n;
    const regions = state.level ? state.level.regions : [];

    for (let first = 0; first < cats.length; first += 1) {
      for (let second = first + 1; second < cats.length; second += 1) {
        const a = cats[first];
        const b = cats[second];
        const aRow = Math.floor(a / n);
        const aColumn = a % n;
        const bRow = Math.floor(b / n);
        const bColumn = b % n;

        const sameRow = aRow === bRow;
        const sameColumn = aColumn === bColumn;
        const sameRegion = regions[a] === regions[b];
        const adjacent = Math.abs(aRow - bRow) <= 1 && Math.abs(aColumn - bColumn) <= 1;

        if (sameRow || sameColumn || sameRegion || adjacent) {
          conflicts.add(a);
          conflicts.add(b);
        }
      }
    }
    return conflicts;
  }

  function getWrongCats() {
    const level = state.level;
    const wrong = new Set();
    if (!level) return wrong;

    for (const index of state.cats) {
      const row = Math.floor(index / level.size);
      const column = index % level.size;
      if (level.solution[row] !== column) wrong.add(index);
    }
    return wrong;
  }

  function findMissingSolutionCells() {
    const level = state.level;
    if (!level) return [];
    const missing = [];
    for (let row = 0; row < level.size; row += 1) {
      const index = row * level.size + level.solution[row];
      if (!state.cats.has(index)) missing.push(index);
    }
    return missing;
  }

  function refreshBoard() {
    const level = state.level;
    if (!level) return;

    const conflicts = getConflicts();
    const cells = Array.from(dom.board.children);

    cells.forEach((cell, index) => {
      const hasCat = state.cats.has(index);
      const hasX = state.excluded.has(index) && !hasCat;
      cell.classList.toggle('has-cat', hasCat);
      cell.classList.toggle('has-x', hasX);
      cell.classList.toggle('is-conflict', conflicts.has(index));

      const existingToken = cell.querySelector('.cat-token');
      if (hasCat && !existingToken) {
        const row = Math.floor(index / level.size);
        const img = document.createElement('img');
        img.className = 'cat-token';
        img.alt = '';
        img.width = 96;
        img.height = 96;
        img.decoding = 'async';
        img.draggable = false;
        img.src = CATS[photoIndexForRow(row, level.id)].thumb;
        cell.append(img);
      } else if (!hasCat && existingToken) {
        existingToken.remove();
      }

      cell.setAttribute('aria-pressed', String(hasCat));
      cell.setAttribute('aria-label', cellAriaLabel(index, conflicts));
    });

    dom.progressCount.textContent = String(state.cats.size);
    updateCounters();
  }

  function updateCounters() {
    dom.showBadge.textContent = String(state.showLeft);
    dom.hintBadge.textContent = String(state.hintLeft);

    dom.showBtn.setAttribute('aria-disabled', String(state.showLeft <= 0));
    dom.hintBtn.setAttribute('aria-disabled', String(state.hintLeft <= 0));

    dom.showBtn.setAttribute(
      'aria-label',
      state.showLeft > 0 ? `显示一只辣辣，还剩 ${state.showLeft} 次` : '显示次数用完了'
    );
    dom.hintBtn.setAttribute(
      'aria-label',
      state.hintLeft > 0 ? `提示下一步，还剩 ${state.hintLeft} 次` : '提示次数用完了'
    );
  }

  // ------------------------------------------------------------
  // 玩家操作
  // ------------------------------------------------------------

  function handleBoardClick(event) {
    const cell = event.target.closest('.cell');
    if (!cell || !dom.board.contains(cell) || state.won) return;
    handleCellTap(Number(cell.dataset.index));
  }

  function resetTapTracking() {
    state.lastTap = null;
  }

  function handleCellTap(index) {
    if (state.won || !state.level) return;

    const now = performance.now();
    const last = state.lastTap;
    const isDouble = Boolean(last && last.index === index && now - last.at <= DOUBLE_TAP_MS);

    if (isDouble) {
      state.lastTap = null;
      clearTransientMarks();
      handleDoubleTap(index);
      return;
    }

    state.lastTap = { index, at: now };
    clearTransientMarks();
    handleSingleTap(index);
  }

  function handleSingleTap(index) {
    if (state.cats.has(index)) {
      setStatus('双击这只辣辣，可以把它抱走');
      return;
    }

    if (state.excluded.has(index)) {
      state.excluded.delete(index);
      refreshBoard();
      sfx('remove');
      setStatus('已取消叉叉');
      return;
    }

    state.excluded.add(index);
    refreshBoard();
    sfx('mark');
    setStatus('已打叉排除 · 双击可让辣辣落座');
  }

  function handleDoubleTap(index) {
    if (state.cats.has(index)) {
      state.cats.delete(index);
      refreshBoard();
      sfx('remove');
      setStatus(state.cats.size > 0 ? '把辣辣抱走啦，再换一个位置' : '把辣辣抱走啦，重新安排');
      return;
    }

    state.excluded.delete(index);
    state.cats.add(index);
    const conflicts = getConflicts();
    refreshBoard();

    if (conflicts.size > 0) {
      setStatus('有辣辣在抢位置，红圈提醒你啦');
      sfx('error');
      return;
    }

    sfx('place');
    if (state.cats.size === state.n) {
      completeLevel();
    } else {
      setStatus('辣辣已就位，真会挑位置');
    }
  }

  function handleBoardKeydown(event) {
    if (state.won) return;
    const cell = event.target.closest('.cell');
    if (!cell) return;

    const n = state.n;
    let row = Number(cell.dataset.row);
    let column = Number(cell.dataset.col);
    let changed = false;

    switch (event.key) {
      case 'ArrowLeft':
        column = Math.max(0, column - 1);
        changed = true;
        break;
      case 'ArrowRight':
        column = Math.min(n - 1, column + 1);
        changed = true;
        break;
      case 'ArrowUp':
        row = Math.max(0, row - 1);
        changed = true;
        break;
      case 'ArrowDown':
        row = Math.min(n - 1, row + 1);
        changed = true;
        break;
      case 'Home':
        row = 0;
        column = 0;
        changed = true;
        break;
      case 'End':
        row = n - 1;
        column = n - 1;
        changed = true;
        break;
      default:
        break;
    }

    if (!changed) return;
    event.preventDefault();

    const target = dom.board.children[row * n + column];
    if (target) target.focus();
  }

  function handleBoardFocus(event) {
    const cell = event.target.closest('.cell');
    if (!cell) return;
    const index = Number(cell.dataset.index);
    state.focusIndex = index;
    Array.from(dom.board.children).forEach((item, itemIndex) => {
      item.tabIndex = itemIndex === index ? 0 : -1;
    });
  }

  function clearTransientMarks() {
    if (state.hintTimeout) {
      window.clearTimeout(state.hintTimeout);
      state.hintTimeout = 0;
    }
    $$('.cell.is-hint, .cell.is-wrong', dom.board).forEach((cell) => {
      cell.classList.remove('is-hint', 'is-wrong');
    });
  }

  function markHint(index, duration = 4200) {
    const cell = dom.board.children[index];
    if (!cell) return;
    cell.classList.add('is-hint');
    state.hintTimeout = window.setTimeout(() => {
      cell.classList.remove('is-hint');
      state.hintTimeout = 0;
    }, duration);
  }

  function markWrong(wrong, duration = 2800) {
    wrong.forEach((index) => {
      const cell = dom.board.children[index];
      if (cell) cell.classList.add('is-wrong');
    });
    state.hintTimeout = window.setTimeout(() => {
      clearTransientMarks();
    }, duration);
  }

  function showHintCellMessage(index, prefix) {
    const coord = coordinateFor(index, state.n);
    setStatus(`${prefix}${coord}，双击让辣辣落座`);
  }

  function handleHint() {
    if (state.won || !state.level) return;
    resetTapTracking();
    clearTransientMarks();

    if (state.hintLeft <= 0) {
      setStatus('提示次数用完啦，靠你啦');
      toast('提示次数用完了，自己也能找到正确的位置');
      sfx('error');
      return;
    }

    const conflicts = getConflicts();
    if (conflicts.size > 0) {
      setStatus('双击红圈里的辣辣，把它抱走');
      toast('双击红圈里的辣辣，把它抱走后继续找位置');
      sfx('error');
      return;
    }

    const wrong = getWrongCats();
    if (wrong.size > 0) {
      markWrong(wrong);
      setStatus('这只辣辣坐错了，双击把它抱走');
      sfx('error');
      return;
    }

    const missing = findMissingSolutionCells();
    if (!missing.length) return;

    const index = pickRandom(missing);
    const coord = coordinateFor(index, state.n);

    state.hintLeft -= 1;
    state.hintsUsed += 1;
    updateCounters();
    markHint(index);
    showHintCellMessage(index, '试试 ');
    sfx('hint');
    toast(`提示：双击 ${coord} 让辣辣落座`);
  }

  function handleShow() {
    if (state.won || !state.level) return;
    resetTapTracking();
    clearTransientMarks();

    if (state.showLeft <= 0) {
      setStatus('显示次数用完啦，靠你啦');
      toast('显示次数用完了，这一关剩下的交给你的眼力和猫感');
      sfx('error');
      return;
    }

    const conflicts = getConflicts();
    if (conflicts.size > 0) {
      setStatus('双击红圈里的辣辣，把它抱走');
      toast('双击红圈里的辣辣，把它抱走后再显示');
      sfx('error');
      return;
    }

    const wrong = getWrongCats();
    if (wrong.size > 0) {
      markWrong(wrong);
      setStatus('这只辣辣坐错了，双击把它抱走');
      toast('有辣辣坐错位置了，双击把它抱走后再显示');
      sfx('error');
      return;
    }

    const missing = findMissingSolutionCells();
    if (!missing.length) return;

    const index = pickRandom(missing);
    state.showLeft -= 1;
    state.showsUsed += 1;
    state.excluded.delete(index);

    const cell = dom.board.children[index];
    // 直接落下时也给它一个鼠标/触摸可感知的动画类。
    if (cell) cell.classList.add('is-pressed');
    state.cats.add(index);
    refreshBoard();
    if (cell) {
      window.setTimeout(() => cell.classList.remove('is-pressed'), 140);
    }

    sfx('place');
    const coord = coordinateFor(index, state.n);
    setStatus(`显示了一步：${coord} 已落座`);

    if (state.cats.size === state.n) {
      completeLevel();
    }
  }

  function handleClear() {
    if (state.won || !state.level) return;
    resetTapTracking();
    clearTransientMarks();

    if (state.cats.size === 0 && state.excluded.size === 0) {
      setStatus('棋盘还是空的，先单击格子打叉吧');
      toast('还没有辣辣或叉叉呢');
      sfx('tap');
      return;
    }

    state.cats.clear();
    state.excluded.clear();
    refreshBoard();
    setStatus('辣辣和叉叉都清空啦，重新安排');
    sfx('remove');
  }

  // ------------------------------------------------------------
  // 胜负与通关
  // ------------------------------------------------------------

  function completeLevel() {
    if (state.won || !state.level) return;
    state.won = true;
    resetTapTracking();

    const finalSeconds = Math.floor(getElapsedMs() / 1000);
    pauseTimer();
    wipeTimerInterval();
    dom.timer.textContent = formatTime(finalSeconds);
    setStatus('全部落座！辣辣很满意');
    clearTransientMarks();
    dom.board.classList.add('is-won');

    const level = state.level;
    const previous = save.completed[level.id];
    const helps = state.showsUsed + state.hintsUsed;
    const bestTime = previous ? Math.min(previous.bestTime, finalSeconds) : finalSeconds;
    save.completed[level.id] = {
      bestTime,
      helps: previous && previous.bestTime <= finalSeconds ? previous.helps : helps
    };

    const next = getNextLevel(level.id);
    state.nextLevelId = next ? next.id : null;
    save.lastLevel = next ? next.id : level.id;
    persist();
    updateHome();

    const totalHelps = helps;
    dom.winSub.textContent = level.special
      ? `原版第 67 关，被辣辣拿下啦。`
      : `第 ${level.id} 关，被辣辣拿下啦。`;
    dom.winTime.textContent = formatTime(finalSeconds);
    dom.winHelp.textContent = `${totalHelps} 次`;
    dom.winBest.textContent = formatTime(bestTime);

    if (next) {
      dom.nextLevelLabel.textContent = '下一关';
      dom.nextLevelMeta.textContent = levelMeta(next);
    } else {
      dom.nextLevelLabel.textContent = '再玩一次';
      dom.nextLevelMeta.textContent = '原版第 67 关，继续陪辣辣';
    }

    sfx('win');

    state.winTimeout = window.setTimeout(() => {
      if (state.screen === 'game' && state.won) {
        launchConfetti();
        openDialog(dom.winDialog);
      }
    }, 430);
  }

  function launchConfetti() {
    dom.winConfetti.innerHTML = '';
    const colors = ['#F76545', '#FFC75B', '#81D8E9', '#9778D6', '#AED994', '#EB85B7', '#FFAA6D'];
    const fragment = document.createDocumentFragment();

    for (let index = 0; index < 28; index += 1) {
      const piece = document.createElement('span');
      piece.className = 'confetti-piece';
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.background = pickRandom(colors);
      piece.style.setProperty('--dx', `${(Math.random() - 0.5) * 150}px`);
      piece.style.setProperty('--spin', `${420 + Math.random() * 700}deg`);
      piece.style.animationDelay = `${Math.random() * 0.35}s`;
      piece.style.animationDuration = `${1.25 + Math.random() * 0.7}s`;
      if (Math.random() > 0.55) piece.style.borderRadius = '50%';
      fragment.append(piece);
    }

    dom.winConfetti.append(fragment);
  }

  function getNextLevel(id) {
    const index = LEVELS.findIndex((level) => Number(level.id) === Number(id));
    if (index < 0) return null;
    return LEVELS[index + 1] || null;
  }

  function cancelWinTimeout() {
    if (state.winTimeout) {
      window.clearTimeout(state.winTimeout);
      state.winTimeout = 0;
    }
  }

  function handleWinNext() {
    const nextId = state.nextLevelId;
    const currentId = state.level ? state.level.id : null;
    closeDialog(dom.winDialog);
    if (nextId) {
      startLevel(nextId);
    } else if (currentId) {
      startLevel(currentId);
    }
  }

  function handleWinReplay() {
    const currentId = state.level ? state.level.id : null;
    closeDialog(dom.winDialog);
    if (currentId) startLevel(currentId);
  }

  // ------------------------------------------------------------
  // 计时器（打开弹层或切到后台时暂停）
  // ------------------------------------------------------------

  function getElapsedMs() {
    return timer.base + (timer.running ? Date.now() - timer.startAt : 0);
  }

  function renderTimer() {
    dom.timer.textContent = formatTime(Math.floor(getElapsedMs() / 1000));
  }

  function wipeTimerInterval() {
    if (timer.intervalId) {
      window.clearInterval(timer.intervalId);
      timer.intervalId = 0;
    }
  }

  function startTimer() {
    wipeTimerInterval();
    timer.base = 0;
    timer.startAt = Date.now();
    timer.running = true;
    dom.timer.textContent = '00:00';
    timer.intervalId = window.setInterval(renderTimer, 500);
  }

  function pauseTimer() {
    if (!timer.running) return;
    timer.base += Date.now() - timer.startAt;
    timer.running = false;
    renderTimer();
  }

  function resumeTimer() {
    if (timer.running) return;
    timer.startAt = Date.now();
    timer.running = true;
  }

  function stopTimer() {
    pauseTimer();
    wipeTimerInterval();
  }

  function resetTimer() {
    stopTimer();
    timer.base = 0;
    timer.startAt = 0;
    timer.running = false;
    dom.timer.textContent = '00:00';
  }

  function syncTimer() {
    const gameVisible = !dom.gameScreen.hidden && state.screen === 'game' && state.level && !state.won;
    if (gameVisible && !anyDialogOpen() && !document.hidden) {
      resumeTimer();
    } else {
      pauseTimer();
    }
  }

  function handleVisibilityChange() {
    syncTimer();
  }

  // ------------------------------------------------------------
  // 弹层
  // ------------------------------------------------------------

  function anyDialogOpen() {
    return Boolean(document.querySelector('dialog[open]'));
  }

  function openDialog(dialog) {
    if (!dialog || dialog.open) return;
    resetTapTracking();
    if (typeof dialog.showModal === 'function') {
      try {
        dialog.showModal();
      } catch (error) {
        dialog.setAttribute('open', '');
      }
    } else {
      dialog.setAttribute('open', '');
    }
    // 让焦点先落在弹层本身，避免刚打开时关闭按钮出现一圈不好看的焦点框。
    dialog.setAttribute('tabindex', '-1');
    dialog.focus({ preventScroll: true });
    pauseTimer();
  }

  function closeDialog(dialog) {
    if (!dialog || !dialog.open) return;
    if (typeof dialog.close === 'function') {
      dialog.close();
    } else {
      dialog.removeAttribute('open');
    }
  }

  function closeAllDialogs() {
    $$('dialog[open]').forEach((dialog) => closeDialog(dialog));
  }

  function setupDialogDismiss(dialog, closeOnBackdrop) {
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog || !closeOnBackdrop) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom;
      if (!inside) closeDialog(dialog);
    });
  }

  function handleDialogClose(dialog) {
    if (dialog === dom.confirmDialog) pendingConfirm = null;
    window.setTimeout(syncTimer, 0);
  }

  function openRules() {
    openDialog(dom.rulesDialog);
  }

  function openGallery() {
    openDialog(dom.galleryDialog);
  }

  function openSettings() {
    dom.settingsRestartBtn.hidden = state.screen !== 'game';
    updateSettingsUI();
    openDialog(dom.settingsDialog);
  }

  function openLevels() {
    renderLevels();
    openDialog(dom.levelsDialog);
  }

  function renderLevels() {
    const done = completedCount();
    const currentId =
      state.screen === 'game' && state.level
        ? Number(state.level.id)
        : Number((getSuggestedLevel() || {}).id);

    const stages = [];
    for (const level of LEVELS) {
      if (level.special) continue;
      let stage = stages.find((item) => item.name === level.stage);
      if (!stage) {
        stage = { name: level.stage, levels: [] };
        stages.push(stage);
      }
      stage.levels.push(level);
    }

    const stageDescriptions = {
      '入门': '6×6 · 先和辣辣熟悉一下',
      '进阶': '7×7 · 眼力开始热身',
      '熟练': '8×8 · 猫步要轻盈',
      '大师': '9×9 · 给最会占座的辣辣'
    };

    let html = `
      <div class="level-summary">
        <span>全部关卡都已开放，随时挑一个舒服的位置。</span>
        <b>${done} / ${LEVELS.length}</b>
      </div>
    `;

    for (const stage of stages) {
      html += `
        <section class="level-section">
          <div class="level-section-head">
            <h3>${stage.name}</h3>
            <span>${stageDescriptions[stage.name] || ''}</span>
          </div>
          <div class="level-grid${stage.levels.length < 6 ? ' is-centered' : ''}">
      `;
      for (const level of stage.levels) {
        const classes = ['level-btn'];
        if (hasCompleted(level.id)) classes.push('is-complete');
        if (Number(level.id) === currentId && !hasCompleted(level.id)) classes.push('is-current');
        const status = hasCompleted(level.id) ? '已通关' : '可挑战';
        html += `
          <button class="${classes.join(' ')}" type="button" data-level-id="${level.id}" aria-label="第 ${level.id} 关，${level.size}乘${level.size}，${status}">
            <b>${level.id}</b>
            <small>${level.size}×${level.size}</small>
          </button>
        `;
      }
      html += `
          </div>
        </section>
      `;
    }

    const special = LEVELS.find((level) => level.special);
    if (special) {
      const preview = special.regions
        .map((region) => `<span class="preview-cell" style="--tile-color: var(--tile-${region})"></span>`)
        .join('');
      html += `
        <button class="special-level" type="button" data-level-id="${special.id}" aria-label="原版第 67 关，截图同款，9乘9">
          <span class="special-preview" aria-hidden="true">${preview}</span>
          <span class="special-level-copy">
            <span class="special-tag">截图同款</span>
            <b>原版第 67 关</b>
            <small>还原 IMG_4500 的 9×9 色块。<br>每行、每列、每色一只辣辣。</small>
            <em>${hasCompleted(special.id) ? '✓ 已通关 · 再玩一次' : '去挑战 →'}</em>
          </span>
        </button>
      `;
    }

    dom.levelsBody.innerHTML = html;
  }

  function handleLevelSelect(event) {
    const button = event.target.closest('[data-level-id]');
    if (!button || !dom.levelsBody.contains(button)) return;
    const id = Number(button.dataset.levelId);
    closeDialog(dom.levelsDialog);
    startLevel(id);
  }

  function openConfirm(config) {
    pendingConfirm = config.onConfirm || null;
    dom.confirmTitle.textContent = config.title || '确定吗？';
    dom.confirmText.textContent = config.text || '';
    dom.confirmOk.textContent = config.okLabel || '确定';
    dom.confirmCancel.textContent = config.cancelLabel || '先不要';
    openDialog(dom.confirmDialog);
  }

  function askRestart() {
    if (state.screen !== 'game' || !state.level) return;
    const hasProgress = state.cats.size > 0 || state.showLeft < DEFAULT_SHOW || state.hintLeft < DEFAULT_HINT;
    const restart = () => startLevel(state.level.id);

    if (!hasProgress) {
      restart();
      return;
    }

    openConfirm({
      title: '要把这一关重新开始吗？',
      text: '现在摆好的辣辣和本关剩余的显示、提示次数都会重置。',
      okLabel: '重新开始',
      cancelLabel: '继续这局',
      onConfirm: restart
    });
  }

  function resetProgress() {
    openConfirm({
      title: '要清空通关记录吗？',
      text: `${LEVELS.length} 个关卡的记录都会消失，辣辣会重新等你来占座。`,
      okLabel: '清空记录',
      cancelLabel: '先不要',
      onConfirm: () => {
        save.completed = {};
        save.lastLevel = null;
        persist();
        updateHome();
        closeAllDialogs();
        toast('通关记录已清空，辣辣重新等你来占座');
        sfx('tap');
      }
    });
  }

  // ------------------------------------------------------------
  // 设置
  // ------------------------------------------------------------

  function updateSettingsUI() {
    dom.soundToggle.setAttribute('aria-checked', String(save.settings.sound));
    dom.colorblindToggle.setAttribute('aria-checked', String(save.settings.colorblind));
    dom.coordsToggle.setAttribute('aria-checked', String(save.settings.coords));
    dom.coordsBtn.setAttribute('aria-pressed', String(save.settings.coords));
    dom.boardWrap.classList.toggle('show-coords', save.settings.coords);
    document.body.classList.toggle('colorblind', save.settings.colorblind);

    dom.eyeBtn.setAttribute('aria-pressed', String(save.settings.colorblind));
    dom.eyeBtn.setAttribute(
      'aria-label',
      save.settings.colorblind ? '关闭色弱模式' : '开启色弱模式'
    );
    const eyeUse = dom.eyeBtn.querySelector('use');
    if (eyeUse) eyeUse.setAttribute('href', save.settings.colorblind ? '#i-eye-off' : '#i-eye');

    dom.settingsRestartBtn.hidden = state.screen !== 'game';
  }

  function toggleSetting(key) {
    save.settings[key] = !save.settings[key];

    if (key === 'sound' && save.settings.sound) {
      ensureAudio();
      sfx('tap');
    }

    if (key === 'colorblind') {
      toast(
        save.settings.colorblind
          ? '色弱模式已开启：颜色都加上了编号和纹理'
          : '色弱模式已关闭'
      );
      sfx('tap');
    }

    if (key === 'coords') {
      toast(save.settings.coords ? '行列坐标已打开' : '行列坐标已关闭');
      sfx('tap');
    }

    if (key === 'sound') {
      toast(save.settings.sound ? '喵喵音效已开启' : '喵喵音效已关闭');
    }

    persist();
    updateSettingsUI();
  }

  // ------------------------------------------------------------
  // 音效：Web Audio 合成，不加载任何音频文件
  // ------------------------------------------------------------

  function ensureAudio() {
    if (!save.settings.sound) return null;
    try {
      if (!audioCtx) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return null;
        audioCtx = new AudioContextClass();
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }
      return audioCtx;
    } catch (error) {
      return null;
    }
  }

  function playTone(context, startAt, frequency, duration, volume, type, endFrequency) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type || 'sine';
    oscillator.frequency.setValueAtTime(frequency, startAt);
    if (endFrequency) {
      oscillator.frequency.exponentialRampToValueAtTime(endFrequency, startAt + duration);
    }
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(startAt);
    oscillator.stop(startAt + duration + 0.025);
  }

  function sfx(name) {
    if (!save.settings.sound) return;
    const context = ensureAudio();
    if (!context) return;

    try {
      const now = context.currentTime + 0.008;
      if (name === 'place') {
        playTone(context, now, 660, 0.08, 0.035, 'sine');
        playTone(context, now + 0.055, 880, 0.12, 0.03, 'sine');
        playTone(context, now + 0.14, 990, 0.08, 0.016, 'sine');
      } else if (name === 'remove') {
        playTone(context, now, 520, 0.12, 0.026, 'sine', 330);
      } else if (name === 'mark') {
        playTone(context, now, 430, 0.055, 0.022, 'triangle');
        playTone(context, now + 0.045, 350, 0.06, 0.013, 'triangle');
      } else if (name === 'error') {
        playTone(context, now, 195, 0.11, 0.03, 'triangle');
        playTone(context, now + 0.125, 155, 0.14, 0.025, 'triangle');
      } else if (name === 'hint') {
        playTone(context, now, 880, 0.1, 0.03, 'sine');
        playTone(context, now + 0.1, 1320, 0.18, 0.025, 'sine');
      } else if (name === 'win') {
        const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
        notes.forEach((frequency, index) => {
          playTone(context, now + index * 0.09, frequency, 0.35, 0.032, 'triangle');
        });
        playTone(context, now + 0.5, 1567.98, 0.4, 0.018, 'sine');
      } else {
        playTone(context, now, 590, 0.07, 0.02, 'sine');
      }
    } catch (error) {
      // 音效失败不影响游戏。
    }
  }

  // ------------------------------------------------------------
  // 提示条
  // ------------------------------------------------------------

  function setStatus(text) {
    dom.statusText.textContent = text;
  }

  function toast(message, duration = 1900) {
    if (toastTimer) window.clearTimeout(toastTimer);
    dom.toast.textContent = message;
    dom.toast.classList.add('show');
    toastTimer = window.setTimeout(() => {
      dom.toast.classList.remove('show');
      toastTimer = 0;
    }, duration);
  }

  // ------------------------------------------------------------
  // 事件绑定与初始化
  // ------------------------------------------------------------

  function bindEvents() {
    dom.homeGalleryBtn.addEventListener('click', openGallery);
    dom.homeGalleryBtn2.addEventListener('click', openGallery);
    dom.homeLevelsBtn.addEventListener('click', openLevels);
    dom.howBtn.addEventListener('click', openRules);
    dom.helpBtn.addEventListener('click', openRules);
    dom.backBtn.addEventListener('click', () => showHome());
    dom.gameSettingsBtn.addEventListener('click', openSettings);
    dom.gameGalleryBtn.addEventListener('click', openGallery);
    dom.specialBtn.addEventListener('click', () => startLevel(67));

    dom.startBtn.addEventListener('click', () => {
      const id = Number(dom.startBtn.dataset.levelId) || getSuggestedLevel()?.id;
      if (id) startLevel(id);
    });

    dom.eyeBtn.addEventListener('click', () => toggleSetting('colorblind'));
    dom.coordsBtn.addEventListener('click', () => toggleSetting('coords'));
    dom.soundToggle.addEventListener('click', () => toggleSetting('sound'));
    dom.colorblindToggle.addEventListener('click', () => toggleSetting('colorblind'));
    dom.coordsToggle.addEventListener('click', () => toggleSetting('coords'));

    dom.clearBtn.addEventListener('click', handleClear);
    dom.showBtn.addEventListener('click', handleShow);
    dom.hintBtn.addEventListener('click', handleHint);
    dom.restartBtn.addEventListener('click', askRestart);

    dom.board.addEventListener('click', handleBoardClick);
    dom.board.addEventListener('keydown', handleBoardKeydown);
    dom.board.addEventListener('focusin', handleBoardFocus);

    dom.levelsBody.addEventListener('click', handleLevelSelect);

    dom.settingsRestartBtn.addEventListener('click', askRestart);
    dom.resetProgressBtn.addEventListener('click', resetProgress);

    dom.winReplayBtn.addEventListener('click', handleWinReplay);
    dom.nextLevelBtn.addEventListener('click', handleWinNext);
    dom.winHomeBtn.addEventListener('click', () => {
      closeDialog(dom.winDialog);
      showHome();
    });
    dom.winGalleryBtn.addEventListener('click', openGallery);

    dom.confirmOk.addEventListener('click', () => {
      const action = pendingConfirm;
      pendingConfirm = null;
      closeDialog(dom.confirmDialog);
      if (typeof action === 'function') action();
    });
    dom.confirmCancel.addEventListener('click', () => {
      pendingConfirm = null;
      closeDialog(dom.confirmDialog);
    });

    $$('[data-close]').forEach((button) => {
      button.addEventListener('click', () => {
        const dialog = document.getElementById(button.dataset.close);
        closeDialog(dialog);
      });
    });

    const dismissOnBackdrop = [
      dom.rulesDialog,
      dom.galleryDialog,
      dom.levelsDialog,
      dom.settingsDialog,
      dom.confirmDialog
    ];
    dismissOnBackdrop.forEach((dialog) => setupDialogDismiss(dialog, true));
    setupDialogDismiss(dom.winDialog, false);

    $$('dialog').forEach((dialog) => {
      dialog.addEventListener('close', () => handleDialogClose(dialog));
      dialog.addEventListener('cancel', () => {
        if (dialog === dom.confirmDialog) pendingConfirm = null;
      });
    });

    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener(
      'click',
      (event) => {
        const target = event.target;
        if (!(target instanceof Element) || !target.closest('.cell')) {
          resetTapTracking();
        }
      },
      true
    );
    document.addEventListener(
      'pointerdown',
      () => {
        if (save.settings.sound) ensureAudio();
      },
      { once: true, capture: true }
    );
  }

  function init() {
    buildMiniGrids();
    renderHomeWall();
    renderRoster();
    renderWinStrip();
    renderGallery();
    bindEvents();
    updateSettingsUI();
    updateHome();
    showHome({ initial: true });

    if (!LEVELS.length) {
      dom.homeProgress.textContent = '关卡数据没有加载成功，请刷新页面重试。';
    }
  }

  init();
})();
