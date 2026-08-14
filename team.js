// ---------- 설정 ----------
const PLAYERS_KEY = 'team-players';
const MODE_KEY = 'team-mode';

const TIERS = [
  { name: '아이언',     score: 1,  color: '#8b95a5' },
  { name: '브론즈',     score: 2,  color: '#b08968' },
  { name: '실버',       score: 3,  color: '#c9d2dc' },
  { name: '골드',       score: 4,  color: '#e0b464' },
  { name: '플래티넘',   score: 5,  color: '#5cd6cd' },
  { name: '다이아몬드', score: 6,  color: '#7ec8ff' },
  { name: '메테오라이트', score: 7, color: '#ff8a3d' },
  { name: '미스릴',     score: 8,  color: '#b39ddb' },
  { name: '데미갓',     score: 9,  color: '#8f7cff' },
  { name: '이터니티',   score: 10, color: '#ff5f5f' }
];

const ACCENTS = ['#29e0d1', '#e0b464', '#ff6b6b', '#8b7cf6', '#6fe07a', '#ff9a3d', '#5cd6cd', '#ffb3c6'];

let players = loadPlayers();
let teamSize = loadMode();

// ---------- DOM 참조 ----------
const playerList = document.getElementById('playerList');
const playerCount = document.getElementById('playerCount');
const playerEmptyState = document.getElementById('playerEmptyState');
const addPlayerBtn = document.getElementById('addPlayerBtn');
const clearPlayersBtn = document.getElementById('clearPlayersBtn');
const modalOverlay = document.getElementById('modalOverlay');
const nicknameInput = document.getElementById('nicknameInput');
const tierGrid = document.getElementById('tierGrid');
let selectedTier = TIERS[0].name;
const modalConfirm = document.getElementById('modalConfirm');
const modalCancel = document.getElementById('modalCancel');
const modeButtons = document.querySelectorAll('.mode-btn');
const shuffleBtn = document.getElementById('shuffleBtn');
const shuffleHint = document.getElementById('shuffleHint');
const teamResults = document.getElementById('teamResults');

// ---------- 저장 / 불러오기 ----------
function loadPlayers() {
  try {
    const raw = localStorage.getItem(PLAYERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function savePlayers() {
  localStorage.setItem(PLAYERS_KEY, JSON.stringify(players));
}

function loadMode() {
  const raw = Number(localStorage.getItem(MODE_KEY));
  return raw === 3 ? 3 : 2;
}

function saveMode() {
  localStorage.setItem(MODE_KEY, String(teamSize));
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function tierByName(name) {
  return TIERS.find(t => t.name === name) || TIERS[0];
}

// ---------- 티어 선택 그리드 만들기 ----------
TIERS.forEach(t => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'tier-option';
  btn.dataset.tier = t.name;
  btn.style.setProperty('--tier-color', t.color);
  btn.innerHTML = `
    <span class="tier-name"><span class="tier-dot"></span>${t.name}</span>
    <span class="tier-score">${t.score}점</span>
  `;
  btn.addEventListener('click', () => {
    selectedTier = t.name;
    updateTierSelection();
  });
  tierGrid.appendChild(btn);
});

function updateTierSelection() {
  tierGrid.querySelectorAll('.tier-option').forEach(btn => {
    btn.classList.toggle('selected', btn.dataset.tier === selectedTier);
  });
}

updateTierSelection();

// ---------- 플레이어 목록 렌더 ----------
function renderPlayers() {
  playerList.innerHTML = '';
  playerCount.textContent = `${players.length}명`;
  playerEmptyState.style.display = players.length === 0 ? 'block' : 'none';

  players.forEach(p => {
    const tier = tierByName(p.tier);
    const chip = document.createElement('div');
    chip.className = 'player-chip';
    chip.innerHTML = `
      <span class="nickname">${escapeHtml(p.nickname)}</span>
      <span class="tier-badge" style="--tier-color:${tier.color}">${tier.name} · ${tier.score}점</span>
      <button class="remove-btn" title="삭제" aria-label="삭제">&times;</button>
    `;
    chip.querySelector('.remove-btn').addEventListener('click', () => {
      players = players.filter(pl => pl.id !== p.id);
      savePlayers();
      renderPlayers();
      updateShuffleHint();
    });
    playerList.appendChild(chip);
  });

  updateShuffleHint();
}

function updateShuffleHint() {
  const count = players.length;
  if (count === 0) {
    shuffleBtn.disabled = true;
    shuffleHint.textContent = '먼저 팀원을 추가해주세요.';
    return;
  }
  if (count < teamSize) {
    shuffleBtn.disabled = true;
    shuffleHint.textContent = `${teamSize}인 팀을 만들려면 최소 ${teamSize}명이 필요해요. (현재 ${count}명)`;
    return;
  }
  shuffleBtn.disabled = false;
  const teamCountPreview = Math.floor(count / teamSize);
  shuffleHint.textContent = `현재 ${count}명 → 약 ${teamCountPreview}개 팀으로 편성돼요.`;
}

// ---------- 팀원 추가 모달 ----------
function openModal() {
  modalOverlay.classList.add('open');
  nicknameInput.value = '';
  selectedTier = TIERS[0].name;
  updateTierSelection();
  nicknameInput.focus();
}

function closeModal() {
  modalOverlay.classList.remove('open');
}

function confirmAddPlayer() {
  const nickname = nicknameInput.value.trim();
  if (!nickname) {
    nicknameInput.focus();
    return;
  }

  players.push({
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    nickname,
    tier: selectedTier
  });

  savePlayers();
  renderPlayers();
  closeModal();
}

addPlayerBtn.addEventListener('click', openModal);
modalCancel.addEventListener('click', closeModal);
modalConfirm.addEventListener('click', confirmAddPlayer);

modalOverlay.addEventListener('click', e => {
  if (e.target === modalOverlay) closeModal();
});

nicknameInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') confirmAddPlayer();
  if (e.key === 'Escape') closeModal();
});

// ---------- 전체 삭제 ----------
clearPlayersBtn.addEventListener('click', () => {
  if (players.length === 0) return;
  const ok = confirm('등록된 플레이어를 모두 삭제할까요?');
  if (!ok) return;
  players = [];
  savePlayers();
  renderPlayers();
  teamResults.innerHTML = '';
});

// ---------- 팀 인원수 모드 선택 ----------
modeButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    modeButtons.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    teamSize = Number(btn.dataset.size);
    saveMode();
    updateShuffleHint();
  });
});

function applyModeFromStorage() {
  modeButtons.forEach(b => {
    b.classList.toggle('active', Number(b.dataset.size) === teamSize);
  });
}

// ---------- 팀 배정 계산 ----------
function buildTeamCapacities(count, size) {
  if (count === 0) return [];
  let teamCount = Math.floor(count / size);
  if (teamCount === 0) teamCount = 1;

  const capacities = new Array(teamCount).fill(size);
  let remainder = count - teamCount * size;

  // 나머지 인원을 앞쪽 팀부터 한 명씩 추가로 배분 (인원 1명짜리 팀이 생기지 않도록)
  let i = 0;
  while (remainder > 0) {
    capacities[i % teamCount] += 1;
    remainder -= 1;
    i += 1;
  }
  return capacities;
}

function shuffleArray(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function balanceTeams(playersList, size) {
  const capacities = buildTeamCapacities(playersList.length, size);
  const teamCount = capacities.length;

  const teams = Array.from({ length: teamCount }, () => ({ members: [], sum: 0 }));

  // 점수 내림차순 정렬 (동점자는 무작위 순서로 섞어 매번 다른 결과가 나오도록)
  const sorted = shuffleArray(playersList).sort((a, b) => tierByName(b.tier).score - tierByName(a.tier).score);

  sorted.forEach(player => {
    const score = tierByName(player.tier).score;

    // 아직 자리가 남아있는 팀 중 현재 합이 가장 낮은 팀을 찾는다
    let targetIndex = -1;
    let lowestSum = Infinity;
    teams.forEach((team, idx) => {
      if (team.members.length >= capacities[idx]) return;
      if (team.sum < lowestSum) {
        lowestSum = team.sum;
        targetIndex = idx;
      }
    });

    teams[targetIndex].members.push(player);
    teams[targetIndex].sum += score;
  });

  return teams;
}

// ---------- 결과 렌더 ----------
function renderTeamResults(teams) {
  teamResults.innerHTML = '';

  teams.forEach((team, idx) => {
    const card = document.createElement('div');
    card.className = 'team-result-card';
    card.style.setProperty('--accent', ACCENTS[idx % ACCENTS.length]);

    const membersHtml = team.members.map(m => {
      const tier = tierByName(m.tier);
      return `
        <div class="team-member-row">
          <span class="nickname">${escapeHtml(m.nickname)}</span>
          <span class="tier-badge" style="--tier-color:${tier.color}">${tier.name} · ${tier.score}점</span>
        </div>
      `;
    }).join('');

    card.innerHTML = `
      <div class="team-result-top">
        <span class="team-result-name">TEAM ${idx + 1}</span>
        <span class="team-result-score">${team.sum}<span>점</span></span>
      </div>
      ${membersHtml}
    `;

    teamResults.appendChild(card);
  });
}

shuffleBtn.addEventListener('click', () => {
  if (players.length < teamSize) return;
  const teams = balanceTeams(players, teamSize);
  renderTeamResults(teams);
  teamResults.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

// ---------- 초기 렌더 ----------
applyModeFromStorage();
renderPlayers();