import type { GameManifest } from "@experiential/simulation-kit";

// ============================================================================
// Types
// ============================================================================

export type GamePhase = "setup" | "onboarding" | "playing" | "debrief";
export type OnboardingStep = 0 | 1 | 2 | 3 | 4;

export interface Clue {
  id: string;
  content: string;
  requiresGlossaryTerm?: string;
}

export interface Player {
  name: string;
}

export interface GlossaryEntry {
  term: string;
  definition: string;
  unlocked: boolean;
}

export interface GlossaryLookup {
  term: string;
  playerName: string;
  startedAt: number;
  completesAt: number;
}

export interface WalkExchange {
  playerAName: string;
  playerBName: string;
  startedAt: number;
  expiresAt: number;
}

export interface TalkMessage {
  playerName: string;
  content: string;
  postedAt: number;
}

export interface Patch {
  playerName: string;
  lineNumber: number;
  oldContent: string;
  newContent: string;
  appliedAt: number;
  isCorrect: boolean;
}

export interface ActivityLogEntry {
  type: "game_start" | "glossary_lookup" | "walk_start" | "walk_complete" | "talk_post" | "patch_apply" | "patch_wrong";
  timestamp: number;
  playerName?: string;
  details: string;
}

export interface PatchRoomState {
  phase: GamePhase;
  onboardingStep: OnboardingStep;
  
  startedAt: number;
  gameDurationMs: number;
  
  players: Player[];
  clueDistribution: Record<string, string[]>; // playerName -> clueIds
  
  // Current viewer (for hiding sealed clues)
  currentPlayerName: string | null;
  
  glossary: Record<string, GlossaryEntry>;
  activeGlossaryLookup: GlossaryLookup | null;
  
  activeWalkExchange: WalkExchange | null;
  walkExchangeClues: { playerA: string | null; playerB: string | null };
  walkCooldownUntil: number;
  
  talkMessages: TalkMessage[];
  talkCooldowns: Record<string, number>;
  
  currentBriefing: string[];
  patches: Patch[];
  
  activityLog: ActivityLogEntry[];
  
  briefingRestored: boolean;
  completedAt: number | null;
}

export type PatchRoomAction =
  | { type: "setup.addPlayer"; playerName: string }
  | { type: "setup.removePlayer"; playerName: string }
  | { type: "setup.start" }
  | { type: "onboarding.next" }
  | { type: "onboarding.skip" }
  | { type: "view.switchPlayer"; playerName: string }
  | { type: "glossary.lookup"; term: string; playerName: string }
  | { type: "walk.start"; playerAName: string; playerBName: string }
  | { type: "walk.selectClue"; playerName: string; clueId: string }
  | { type: "walk.complete" }
  | { type: "talk.post"; playerName: string; message: string }
  | { type: "patch.apply"; playerName: string; lineNumber: number; newContent: string }
  | { type: "game.tick" }
  | { type: "game.restart" };

// ============================================================================
// Scenario Data
// ============================================================================

export const GLOSSARY_DATA: Record<string, Omit<GlossaryEntry, "unlocked">> = {
  "롤백": { term: "롤백", definition: "이전 버전으로 되돌리는 작업" },
  "배포": { term: "배포", definition: "새 버전을 서버에 적용하는 과정" },
  "헬스체크": { term: "헬스체크", definition: "서버 상태를 확인하는 자동 점검" },
  "캐시": { term: "캐시", definition: "자주 쓰는 데이터를 빠르게 꺼내기 위한 임시 저장소" },
};

export const SCENARIO_CLUES: Clue[] = [
  { id: "c1", content: "14:23 배포 시작" },
  { id: "c2", content: "14:25 #헬스체크 실패 감지", requiresGlossaryTerm: "헬스체크" },
  { id: "c3", content: "14:26 사용자 로그인 불가 신고" },
  { id: "c4", content: "14:30 #캐시 서버 재시작", requiresGlossaryTerm: "캐시" },
  { id: "c5", content: "14:32 #롤백 실행", requiresGlossaryTerm: "롤백" },
  { id: "c6", content: "14:35 서비스 복구 확인" },
  { id: "c7", content: "원인: 새 버전의 DB 쿼리 타임아웃" },
  { id: "c8", content: "조치: 쿼리 최적화 후 재#배포", requiresGlossaryTerm: "배포" },
];

export const BROKEN_BRIEFING = [
  "프로덕션 장애 보고서",
  "일시: 2024년 8월 29일",
  "",
  "타임라인:",
  "- 배포 준비",
  "- 문제 발생",
  "- 복구 완료",
  "",
  "원인: 미상",
  "조치: 미상",
];

export const CORRECT_BRIEFING = [
  "프로덕션 장애 보고서",
  "일시: 2024년 8월 29일",
  "",
  "타임라인:",
  "- 14:23 배포 시작",
  "- 14:25 헬스체크 실패, 14:26 로그인 불가",
  "- 14:30 캐시 재시작, 14:32 롤백, 14:35 복구",
  "",
  "원인: DB 쿼리 타임아웃",
  "조치: 쿼리 최적화 후 재배포",
];

export const CORRECT_PATCHES = [
  { lineNumber: 4, newContent: "- 14:23 배포 시작" },
  { lineNumber: 5, newContent: "- 14:25 헬스체크 실패, 14:26 로그인 불가" },
  { lineNumber: 6, newContent: "- 14:30 캐시 재시작, 14:32 롤백, 14:35 복구" },
  { lineNumber: 8, newContent: "원인: DB 쿼리 타임아웃" },
  { lineNumber: 9, newContent: "조치: 쿼리 최적화 후 재배포" },
];

const GLOSSARY_LOOKUP_DURATION = 15000; // 15 seconds
const WALK_DURATION = 90000; // 90 seconds
const WALK_COOLDOWN = 60000; // 60 seconds
const TALK_COOLDOWN = 30000; // 30 seconds
const TALK_MAX_LENGTH = 24;

// ============================================================================
// Manifest
// ============================================================================

export const patchRoomManifest = {
  id: "patch-room",
  schemaVersion: 1,
  title: "패치룸",
  summary: "팀원들이 각자 다른 단서를 모아 깨진 브리핑을 복원하는 협업 게임",
  experientialIntent: "제한된 정보와 소통 도구만으로 문제를 해결할 때 어떤 협업 패턴이 나타나는지 체험한다.",
  participantRange: { min: 1, max: 5 },
  expectedMinutes: 20,
  selfGuidedInstructions: [
    "한 기기에서 게임을 엽니다.",
    "참가자 이름을 입력하고 게임을 시작합니다.",
    "각자 단서 카드를 받고 용어사전, Walk, Talk, Patch 도구를 씁니다.",
    "깨진 브리핑을 복원하면 협업 타임라인을 함께 봅니다.",
  ],
  finalePlan: {
    participantCount: 30,
    roomCount: 2,
    topology: "방마다 3~5명씩 한 기기를 공유",
    participantRoles: ["팀마다 참가자 3~5명"],
    setupInstructions: [
      "각 방에서 3~5명씩 팀을 만든다.",
      "팀마다 한 기기에서 게임을 연다.",
      "참가자 이름을 입력하고 단서를 나눠 받는다.",
    ],
    contingency: "기기가 부족하면 종이로 단서를 나눠주고 한 기기로 도구만 쓴다.",
  },
} satisfies GameManifest;

// ============================================================================
// Game Logic
// ============================================================================

export function createPatchRoomState(): PatchRoomState {
  const glossary: Record<string, GlossaryEntry> = {};
  for (const [term, entry] of Object.entries(GLOSSARY_DATA)) {
    glossary[term] = { ...entry, unlocked: false };
  }
  
  return {
    phase: "setup",
    onboardingStep: 0,
    
    startedAt: 0,
    gameDurationMs: 20 * 60 * 1000, // 20 minutes
    
    players: [],
    clueDistribution: {},
    currentPlayerName: null,
    
    glossary,
    activeGlossaryLookup: null,
    
    activeWalkExchange: null,
    walkExchangeClues: { playerA: null, playerB: null },
    walkCooldownUntil: 0,
    
    talkMessages: [],
    talkCooldowns: {},
    
    currentBriefing: [...BROKEN_BRIEFING],
    patches: [],
    
    activityLog: [],
    
    briefingRestored: false,
    completedAt: null,
  };
}

function distributeClues(playerNames: string[]): Record<string, string[]> {
  const distribution: Record<string, string[]> = {};
  playerNames.forEach(name => distribution[name] = []);
  
  const clueIds = SCENARIO_CLUES.map(c => c.id);
  for (let i = 0; i < clueIds.length; i++) {
    const playerName = playerNames[i % playerNames.length];
    distribution[playerName].push(clueIds[i]);
  }
  
  return distribution;
}

export function decidePatchRoom(
  state: PatchRoomState,
  action: PatchRoomAction
): { ok: true } | { ok: false; code: string; message: string } {
  const now = Date.now();
  
  switch (action.type) {
    case "setup.addPlayer": {
      if (state.phase !== "setup") {
        return { ok: false, code: "invalid_phase", message: "설정 단계에서만 참가자를 추가할 수 있습니다." };
      }
      
      if (state.players.some(p => p.name === action.playerName)) {
        return { ok: false, code: "duplicate_name", message: "같은 이름이 이미 있습니다." };
      }
      
      if (state.players.length >= 5) {
        return { ok: false, code: "max_players", message: "최대 5명까지 참가할 수 있습니다." };
      }
      
      if (!action.playerName.trim()) {
        return { ok: false, code: "empty_name", message: "이름을 입력해 주세요." };
      }
      
      return { ok: true };
    }
    
    case "setup.removePlayer": {
      if (state.phase !== "setup") {
        return { ok: false, code: "invalid_phase", message: "설정 단계에서만 참가자를 제거할 수 있습니다." };
      }
      
      if (!state.players.some(p => p.name === action.playerName)) {
        return { ok: false, code: "player_not_found", message: "참가자를 찾을 수 없습니다." };
      }
      
      return { ok: true };
    }
    
    case "setup.start": {
      if (state.phase !== "setup") {
        return { ok: false, code: "invalid_phase", message: "설정 단계에서만 게임을 시작할 수 있습니다." };
      }
      
      if (state.players.length < 1) {
        return { ok: false, code: "no_players", message: "최소 1명 이상 필요합니다." };
      }
      
      return { ok: true };
    }
    
    case "onboarding.next":
    case "onboarding.skip": {
      if (state.phase !== "onboarding") {
        return { ok: false, code: "invalid_phase", message: "온보딩 단계가 아닙니다." };
      }
      
      return { ok: true };
    }
    
    case "view.switchPlayer": {
      if (!state.players.some(p => p.name === action.playerName)) {
        return { ok: false, code: "player_not_found", message: "참가자를 찾을 수 없습니다." };
      }
      
      return { ok: true };
    }
    
    case "glossary.lookup": {
      if (state.phase !== "playing") {
        return { ok: false, code: "invalid_phase", message: "게임 중에만 용어를 찾을 수 있습니다." };
      }
      
      if (state.activeGlossaryLookup) {
        return { ok: false, code: "glossary_busy", message: "용어사전이 사용 중입니다." };
      }
      
      if (!state.glossary[action.term]) {
        return { ok: false, code: "term_not_found", message: "해당 용어를 찾을 수 없습니다." };
      }
      
      return { ok: true };
    }
    
    case "walk.start": {
      if (state.phase !== "playing") {
        return { ok: false, code: "invalid_phase", message: "게임 중에만 Walk를 할 수 있습니다." };
      }
      
      if (state.activeWalkExchange) {
        return { ok: false, code: "walk_in_progress", message: "이미 진행 중인 Walk가 있습니다." };
      }
      
      if (now < state.walkCooldownUntil) {
        return { ok: false, code: "walk_cooldown", message: "Walk 재사용 대기 중입니다." };
      }
      
      if (!state.players.some(p => p.name === action.playerAName)) {
        return { ok: false, code: "player_not_found", message: `${action.playerAName}를 찾을 수 없습니다.` };
      }
      
      if (!state.players.some(p => p.name === action.playerBName)) {
        return { ok: false, code: "player_not_found", message: `${action.playerBName}를 찾을 수 없습니다.` };
      }
      
      if (action.playerAName === action.playerBName) {
        return { ok: false, code: "same_player", message: "같은 사람끼리는 Walk를 할 수 없습니다." };
      }
      
      return { ok: true };
    }
    
    case "walk.selectClue": {
      if (!state.activeWalkExchange) {
        return { ok: false, code: "no_walk", message: "진행 중인 Walk가 없습니다." };
      }
      
      const walk = state.activeWalkExchange;
      if (action.playerName !== walk.playerAName && action.playerName !== walk.playerBName) {
        return { ok: false, code: "not_participant", message: "이 Walk의 참여자가 아닙니다." };
      }
      
      const playerClues = state.clueDistribution[action.playerName] || [];
      if (!playerClues.includes(action.clueId)) {
        return { ok: false, code: "clue_not_owned", message: "이 단서를 가지고 있지 않습니다." };
      }
      
      return { ok: true };
    }
    
    case "walk.complete": {
      if (!state.activeWalkExchange) {
        return { ok: false, code: "no_walk", message: "진행 중인 Walk가 없습니다." };
      }
      
      // Check that both players selected clues
      if (!state.walkExchangeClues.playerA || !state.walkExchangeClues.playerB) {
        return { ok: false, code: "clues_not_selected", message: "두 사람 모두 단서를 선택해야 합니다." };
      }
      
      return { ok: true };
    }
    
    case "talk.post": {
      if (state.phase !== "playing") {
        return { ok: false, code: "invalid_phase", message: "게임 중에만 메시지를 보낼 수 있습니다." };
      }
      
      const cooldownUntil = state.talkCooldowns[action.playerName] || 0;
      if (now < cooldownUntil) {
        const remainingSeconds = Math.ceil((cooldownUntil - now) / 1000);
        return { ok: false, code: "talk_cooldown", message: `${remainingSeconds}초 후에 다시 쓸 수 있습니다.` };
      }
      
      if (action.message.length > TALK_MAX_LENGTH) {
        return { ok: false, code: "message_too_long", message: `메시지는 ${TALK_MAX_LENGTH}자 이내로 작성하세요.` };
      }
      
      if (!action.message.trim()) {
        return { ok: false, code: "empty_message", message: "메시지를 입력해 주세요." };
      }
      
      return { ok: true };
    }
    
    case "patch.apply": {
      if (state.phase !== "playing") {
        return { ok: false, code: "invalid_phase", message: "게임 중에만 패치를 적용할 수 있습니다." };
      }
      
      if (action.lineNumber < 0 || action.lineNumber >= state.currentBriefing.length) {
        return { ok: false, code: "invalid_line", message: "잘못된 줄 번호입니다." };
      }
      
      if (!action.newContent.trim()) {
        return { ok: false, code: "empty_content", message: "내용을 입력해 주세요." };
      }
      
      return { ok: true };
    }
    
    case "game.tick": {
      // Always allowed - this just advances time
      return { ok: true };
    }
    
    case "game.restart": {
      if (state.phase !== "debrief") {
        return { ok: false, code: "invalid_phase", message: "게임이 끝난 후에만 다시 시작할 수 있습니다." };
      }
      
      return { ok: true };
    }
    
    default:
      return { ok: false, code: "unknown_action", message: "알 수 없는 액션입니다." };
  }
}

export function foldPatchRoom(state: PatchRoomState, action: PatchRoomAction): PatchRoomState {
  const next = structuredClone(state);
  const now = Date.now();
  
  switch (action.type) {
    case "setup.addPlayer": {
      next.players.push({ name: action.playerName });
      break;
    }
    
    case "setup.removePlayer": {
      next.players = next.players.filter(p => p.name !== action.playerName);
      break;
    }
    
    case "setup.start": {
      next.phase = "onboarding";
      next.onboardingStep = 1;
      
      // Distribute clues
      const playerNames = next.players.map(p => p.name);
      next.clueDistribution = distributeClues(playerNames);
      break;
    }
    
    case "onboarding.next": {
      if (next.onboardingStep < 4) {
        next.onboardingStep = (next.onboardingStep + 1) as OnboardingStep;
      } else {
        // Start game
        next.phase = "playing";
        next.startedAt = now;
        
        next.activityLog.push({
          type: "game_start",
          timestamp: now,
          details: "게임 시작",
        });
      }
      break;
    }
    
    case "onboarding.skip": {
      next.phase = "playing";
      next.startedAt = now;
      
      next.activityLog.push({
        type: "game_start",
        timestamp: now,
        details: "게임 시작",
      });
      
      // Set first player as current viewer
      if (next.players.length > 0 && !next.currentPlayerName) {
        next.currentPlayerName = next.players[0].name;
      }
      break;
    }
    
    case "view.switchPlayer": {
      next.currentPlayerName = action.playerName;
      break;
    }
    
    case "glossary.lookup": {
      next.activeGlossaryLookup = {
        term: action.term,
        playerName: action.playerName,
        startedAt: now,
        completesAt: now + GLOSSARY_LOOKUP_DURATION,
      };
      
      next.activityLog.push({
        type: "glossary_lookup",
        timestamp: now,
        playerName: action.playerName,
        details: `용어사전: ${action.term}`,
      });
      break;
    }
    
    case "walk.start": {
      next.activeWalkExchange = {
        playerAName: action.playerAName,
        playerBName: action.playerBName,
        startedAt: now,
        expiresAt: now + WALK_DURATION,
      };
      next.walkExchangeClues = { playerA: null, playerB: null };
      
      next.activityLog.push({
        type: "walk_start",
        timestamp: now,
        details: `Walk: ${action.playerAName} ↔ ${action.playerBName}`,
      });
      break;
    }
    
    case "walk.selectClue": {
      if (next.activeWalkExchange) {
        const isPlayerA = action.playerName === next.activeWalkExchange.playerAName;
        if (isPlayerA) {
          next.walkExchangeClues.playerA = action.clueId;
        } else {
          next.walkExchangeClues.playerB = action.clueId;
        }
      }
      break;
    }
    
    case "walk.complete": {
      if (next.activeWalkExchange && next.walkExchangeClues.playerA && next.walkExchangeClues.playerB) {
        const walk = next.activeWalkExchange;
        const clueA = next.walkExchangeClues.playerA;
        const clueB = next.walkExchangeClues.playerB;
        
        // Transfer clues
        const playerAClues = next.clueDistribution[walk.playerAName] || [];
        const playerBClues = next.clueDistribution[walk.playerBName] || [];
        
        // Remove clues from original owners
        next.clueDistribution[walk.playerAName] = playerAClues.filter(id => id !== clueA);
        next.clueDistribution[walk.playerBName] = playerBClues.filter(id => id !== clueB);
        
        // Add clues to new owners
        next.clueDistribution[walk.playerAName].push(clueB);
        next.clueDistribution[walk.playerBName].push(clueA);
      }
      
      next.activeWalkExchange = null;
      next.walkExchangeClues = { playerA: null, playerB: null };
      next.walkCooldownUntil = now + WALK_COOLDOWN;
      
      next.activityLog.push({
        type: "walk_complete",
        timestamp: now,
        details: "Walk 완료",
      });
      break;
    }
    
    case "talk.post": {
      next.talkMessages.push({
        playerName: action.playerName,
        content: action.message,
        postedAt: now,
      });
      
      next.talkCooldowns[action.playerName] = now + TALK_COOLDOWN;
      
      next.activityLog.push({
        type: "talk_post",
        timestamp: now,
        playerName: action.playerName,
        details: `Talk: ${action.message}`,
      });
      break;
    }
    
    case "patch.apply": {
      const oldContent = next.currentBriefing[action.lineNumber];
      next.currentBriefing[action.lineNumber] = action.newContent;
      
      const isCorrect = CORRECT_PATCHES.some(
        p => p.lineNumber === action.lineNumber && p.newContent === action.newContent
      );
      
      next.patches.push({
        playerName: action.playerName,
        lineNumber: action.lineNumber,
        oldContent,
        newContent: action.newContent,
        appliedAt: now,
        isCorrect,
      });
      
      next.activityLog.push({
        type: isCorrect ? "patch_apply" : "patch_wrong",
        timestamp: now,
        playerName: action.playerName,
        details: `Patch: 줄 ${action.lineNumber + 1} ${isCorrect ? "✓" : "✗"}`,
      });
      
      // Check if briefing is restored
      const restored = next.currentBriefing.every((line, idx) => 
        line === CORRECT_BRIEFING[idx]
      );
      
      if (restored) {
        next.briefingRestored = true;
        next.completedAt = now;
        next.phase = "debrief";
      }
      break;
    }
    
    case "game.tick": {
      // This is the only place where time-based state changes happen
      
      // Check if time expired
      if (next.phase === "playing" && !next.completedAt && now >= next.startedAt + next.gameDurationMs) {
        next.completedAt = now;
        next.phase = "debrief";
      }
      
      // Complete glossary lookup
      if (next.activeGlossaryLookup && now >= next.activeGlossaryLookup.completesAt) {
        next.glossary[next.activeGlossaryLookup.term].unlocked = true;
        next.activeGlossaryLookup = null;
      }
      
      // Expire walk
      if (next.activeWalkExchange && now >= next.activeWalkExchange.expiresAt) {
        next.activeWalkExchange = null;
        next.walkExchangeClues = { playerA: null, playerB: null };
        next.walkCooldownUntil = now + WALK_COOLDOWN;
      }
      break;
    }
    
    case "game.restart": {
      return createPatchRoomState();
    }
  }
  
  return next;
}

export function getClueById(id: string): Clue | undefined {
  return SCENARIO_CLUES.find(c => c.id === id);
}

export function formatTime(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
}

export function getElapsedTime(state: PatchRoomState): number {
  if (state.phase !== "playing" || !state.startedAt) return 0;
  const now = state.completedAt || Date.now();
  return Math.max(0, now - state.startedAt);
}

export function getRemainingTime(state: PatchRoomState): number {
  if (state.phase !== "playing") return state.gameDurationMs;
  const elapsed = getElapsedTime(state);
  return Math.max(0, state.gameDurationMs - elapsed);
}

export function getPatchCandidates(lineNumber: number): string[] {
  // For each editable line, provide 3-4 choices including the correct one
  const candidates: Record<number, string[]> = {
    4: [
      "- 배포 준비",
      "- 14:23 배포 시작",
      "- 14:20 배포 계획",
      "- 배포 시작 예정",
    ],
    5: [
      "- 문제 발생",
      "- 14:25 헬스체크 실패, 14:26 로그인 불가",
      "- 14:25 문제 감지",
      "- 장애 발생",
    ],
    6: [
      "- 복구 완료",
      "- 14:30 캐시 재시작, 14:32 롤백, 14:35 복구",
      "- 14:35 복구 시작",
      "- 롤백 및 복구",
    ],
    8: [
      "원인: 미상",
      "원인: DB 쿼리 타임아웃",
      "원인: 서버 과부하",
      "원인: 네트워크 장애",
    ],
    9: [
      "조치: 미상",
      "조치: 쿼리 최적화 후 재배포",
      "조치: 서버 재시작",
      "조치: 롤백 후 대기",
    ],
  };
  
  return candidates[lineNumber] || [BROKEN_BRIEFING[lineNumber]];
}
