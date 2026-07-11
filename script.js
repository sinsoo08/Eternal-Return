// ---------- 설정 ----------
const STORAGE_KEY = 'scoreboard-teams';
const THRESHOLD_KEY = 'scoreboard-threshold';
let MATCH_POINT = loadThreshold();
const ACCENTS = ['#29e0d1', '#d9a441', '#ff6b6b', '#8b7cf6', '#6fe07a', '#ff9a3d'];

let teams = loadTeams();

// ---------- DOM 참조 ----------
const teamGrid = document.getElementById('teamGrid');
const emptyState = document.getElementById('emptyState');
const addTeamBtn = document.getElementById('addTeamBtn');
const resetAllBtn = document.getElementById('resetAllBtn');
const thresholdInput = document.getElementById('thresholdInput');
const modalOverlay = document.getElementById('modalOverlay');
const teamNameInput = document.getElementById('teamNameInput');
const modalConfirm = document.getElementById('modalConfirm');
const modalCancel = document.getElementById('modalCancel');

// ---------- 저장 / 불러오기 ----------
function loadTeams() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    // 저장된 데이터가 손상된 경우 기본값으로 진행
  }
  return createDefaultTeams();
}

function createDefaultTeams() {
  return Array.from({ length: 5 }, (_, i) => ({
    id: 'team-' + (i + 1),
    name: `TEAM ${i + 1}`,
    score: 0,
    color: ACCENTS[i % ACCENTS.length]
  }));
}

function loadThreshold() {
  const raw = localStorage.getItem(THRESHOLD_KEY);
  const value = Number(raw);
  return raw && !Number.isNaN(value) && value > 0 ? value : 50;
}

function saveThreshold() {
  localStorage.setItem(THRESHOLD_KEY, String(MATCH_POINT));
}

function saveTeams() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(teams));
}

// ---------- 렌더링 ----------
function render() {
  teamGrid.innerHTML = '';

  emptyState.style.display = teams.length === 0 ? 'block' : 'none';

  teams.forEach(team => {
    const isMatchPoint = team.score >= MATCH_POINT;

    const card = document.createElement('div');
    card.className = 'team-card' + (isMatchPoint ? ' match-point' : '');
    card.style.setProperty('--accent', team.color);
    card.dataset.id = team.id;

    card.innerHTML = `
      <div class="team-card-top">
        <div class="team-name">${escapeHtml(team.name)}</div>
        <div class="card-actions">
          <button class="card-icon-btn reset-btn" title="점수 초기화" aria-label="점수 초기화">&#8635;</button>
          <button class="card-icon-btn remove-btn" title="팀 삭제" aria-label="팀 삭제">&times;</button>
        </div>
      </div>
      <div class="score-display">${team.score}</div>
      <div class="score-label">점수</div>
      <div class="match-point-badge">매치포인트</div>
      <div class="score-input-row">
        <input type="number" class="score-input" placeholder="점수 입력" inputmode="numeric">
        <button class="add-score-btn">더하기</button>
      </div>
    `;

    // 점수 추가
    const input = card.querySelector('.score-input');
    const addBtn = card.querySelector('.add-score-btn');
    const scoreDisplay = card.querySelector('.score-display');

    function commitScore() {
      const value = Number(input.value);
      if (!value || Number.isNaN(value)) return;

      team.score += value;
      input.value = '';
      saveTeams();

      const nowMatchPoint = team.score >= MATCH_POINT;
      scoreDisplay.textContent = team.score;
      scoreDisplay.classList.remove('bump');
      void scoreDisplay.offsetWidth; // 리플로우 강제 후 애니메이션 재적용
      scoreDisplay.classList.add('bump');
      card.classList.toggle('match-point', nowMatchPoint);

      showFloatingDelta(card, value);
    }

    addBtn.addEventListener('click', commitScore);
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') commitScore();
    });

    // 점수 초기화
    card.querySelector('.reset-btn').addEventListener('click', () => {
      team.score = 0;
      saveTeams();
      render();
    });

    // 팀 삭제
    card.querySelector('.remove-btn').addEventListener('click', () => {
      teams = teams.filter(t => t.id !== team.id);
      saveTeams();
      render();
    });

    teamGrid.appendChild(card);
  });
}

function showFloatingDelta(card, value) {
  const el = document.createElement('div');
  el.className = 'float-delta';
  el.textContent = (value > 0 ? '+' : '') + value;
  card.appendChild(el);
  el.addEventListener('animationend', () => el.remove());
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ---------- 팀 추가 모달 ----------
function openModal() {
  modalOverlay.classList.add('open');
  teamNameInput.value = '';
  teamNameInput.focus();
}

function closeModal() {
  modalOverlay.classList.remove('open');
}

function confirmAddTeam() {
  const name = teamNameInput.value.trim();
  if (!name) {
    teamNameInput.focus();
    return;
  }

  const color = ACCENTS[teams.length % ACCENTS.length];
  teams.push({
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name,
    score: 0,
    color
  });

  saveTeams();
  render();
  closeModal();
}

addTeamBtn.addEventListener('click', openModal);
modalCancel.addEventListener('click', closeModal);
modalConfirm.addEventListener('click', confirmAddTeam);

modalOverlay.addEventListener('click', e => {
  if (e.target === modalOverlay) closeModal();
});

teamNameInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') confirmAddTeam();
  if (e.key === 'Escape') closeModal();
});

// ---------- 전체 점수 초기화 ----------
resetAllBtn.addEventListener('click', () => {
  if (teams.length === 0) return;
  const ok = confirm('모든 팀의 점수를 0으로 초기화할까요?');
  if (!ok) return;
  teams.forEach(t => (t.score = 0));
  saveTeams();
  render();
});

// ---------- 매치포인트 기준 변경 ----------
thresholdInput.value = MATCH_POINT;

function applyThresholdChange() {
  const value = Number(thresholdInput.value);
  if (!value || Number.isNaN(value) || value <= 0) {
    thresholdInput.value = MATCH_POINT;
    return;
  }
  MATCH_POINT = value;
  saveThreshold();
  render();
}

thresholdInput.addEventListener('change', applyThresholdChange);
thresholdInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') thresholdInput.blur();
});

// ---------- 초기 렌더 ----------
saveTeams();
render();