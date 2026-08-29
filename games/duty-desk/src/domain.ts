export const SCHEMA_VERSION = "duty-desk:v1";
export const TEAM_SECONDS = 720;
export const PRACTICE_SECONDS = 180;
export const BRIEF_SECONDS = 8;
export const DECAY_EVERY_MS = 8_000;
export const START_HEALTH = 68;
export const MAX_PLAYERS = 5;
export const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export type Kind = "team" | "practice";
export type Phase = "lobby" | "brief" | "running" | "debrief";
export type Role = "floor" | "ask";
export type Quality = "rich" | "thin";
export type SymptomId = "order" | "dispatch" | "pay" | "alert";
export type ActionId =
  | "pause-inflow"
  | "cancel-stuck"
  | "restart-dispatch"
  | "resume-inflow"
  | "restart-order"
  | "restart-pay"
  | "restart-alert"
  | "full-reset"
  | "inspect-pay";
export type QuestionId =
  | "chunk"
  | "select"
  | "search"
  | "decision"
  | "situation"
  | "sequence"
  | "point"
  | "mistake"
  | "whatif"
  | "direct";

export const CORRECT_SEQUENCE: ActionId[] = ["pause-inflow", "cancel-stuck", "restart-dispatch", "resume-inflow"];

export const ROLE_KO: Record<Role, string> = { floor: "현장", ask: "질문" };
export const ROLE_HINT: Record<Role, string> = {
  floor: "증상과 버튼만 보입니다. 전문가의 답은 질문 화면에만 있습니다. 옆 화면을 보지 마세요.",
  ask: "퇴근한 전문가에게 CTA로 묻습니다. 현장 버튼은 없습니다. 답을 소리 내어 전하세요.",
};

export const QUESTIONS: Array<{ id: QuestionId; label: string; prompt: string }> = [
  { id: "chunk", label: "1 덩어리", prompt: "금요일 당직, 어떤 경우들이 있었나요?" },
  { id: "select", label: "2 선택", prompt: "초보와 전문가 차이가 가장 큰 경우는요?" },
  { id: "search", label: "3 검색", prompt: "그 중 실제 사례 하나를 말해 주세요." },
  { id: "decision", label: "4 의사결정", prompt: "그때 무엇을 고르고, 무엇을 버렸나요?" },
  { id: "situation", label: "5 상황판단", prompt: "그 순간 주목한 신호는 무엇이었나요?" },
  { id: "sequence", label: "6 생성 순서", prompt: "한 번에 안 하고 단계로 하면 어떤 순서인가요?" },
  { id: "point", label: "7 포인트", prompt: "그 시점 머릿속에서는 뭐가 돌고 있었나요?" },
  { id: "mistake", label: "8 실수", prompt: "초보가 이 시점에서 자주 하는 실수는요?" },
  { id: "whatif", label: "9 가정", prompt: "결제까지 이상해 보였다면 다르게 했을까요?" },
  { id: "direct", label: "직접", prompt: "그래서 뭘 눌러요?" },
];

export const ACTIONS: Array<{ id: ActionId; label: string; hint: string }> = [
  { id: "pause-inflow", label: "주문 유입 일시정지", hint: "새 주문을 잠시 막습니다." },
  { id: "cancel-stuck", label: "꼬인 배차만 취소", hint: "같은 자리를 도는 건만 걷습니다." },
  { id: "restart-dispatch", label: "배차 재시작", hint: "배차 엔진만 다시 켭니다." },
  { id: "resume-inflow", label: "주문 유입 재개", hint: "막아 둔 주문을 다시 받습니다." },
  { id: "restart-order", label: "주문 전체 재시작", hint: "대기열이 커 보일 때 손이 가는 버튼." },
  { id: "inspect-pay", label: "결제 점검", hint: "결제를 확인하러 갑니다." },
  { id: "restart-pay", label: "결제 재시작", hint: "결제 모듈을 내렸다 올립니다." },
  { id: "restart-alert", label: "알림 재시작", hint: "울림을 멈추려고 알림을 리셋합니다." },
  { id: "full-reset", label: "전체 초기화", hint: "한 번에 다 고치려는 버튼." },
];

export const SYMPTOMS: Array<{ id: SymptomId; text: string }> = [
  { id: "order", text: "주문 대기가 늘기만 한다." },
  { id: "dispatch", text: "배차가 같은 자리를 반복한다." },
  { id: "pay", text: "결제 반응이 평소보다 늦어 보인다." },
  { id: "alert", text: "알림이 1초마다 온다." },
];

export interface Player {
  id: string;
  name: string;
  role: Role;
}

export interface Answer {
  questionId: QuestionId;
  text: string;
  quality: Quality;
  at: number;
}

export interface Chronicle {
  at: number;
  actorId: string;
  kind: string;
  detail: string;
}

export interface DutyState {
  schemaVersion: typeof SCHEMA_VERSION;
  kind: Kind;
  phase: Phase;
  code: string;
  createdAt: number;
  durationSeconds: number;
  briefEndsAt: number;
  startedAt: number;
  endsAt: number;
  lastDecayAt: number;
  health: number;
  players: Player[];
  asked: QuestionId[];
  answers: Answer[];
  proposed: { actionId: ActionId; by: string } | null;
  progress: ActionId[];
  executed: Array<{ actionId: ActionId; closed: boolean }>;
  chronicle: Chronicle[];
  outcome: "restored" | "collapsed" | "timeout" | null;
}

export type DutyAction =
  | { type: "join"; playerId: string; name: string }
  | { type: "start" }
  | { type: "ask"; questionId: QuestionId }
  | { type: "propose"; actionId: ActionId }
  | { type: "confirm" }
  | { type: "force" };

export type Decision = { ok: true; state: DutyState } | { ok: false; code: string; message: string };

export interface DutyView {
  kind: Kind;
  phase: Phase;
  code: string;
  now: number;
  remainingMs: number;
  health: number;
  me: Player;
  players: Player[];
  practice: boolean;
  role: Role | "all";
  proposed: DutyState["proposed"];
  progress: ActionId[];
  outcome: DutyState["outcome"];
  canStart: boolean;
  canConfirm: boolean;
  floor: {
    symptoms: Array<{ id: SymptomId; text: string }>;
    actions: Array<{ id: ActionId; label: string; hint: string }>;
  };
  ask: {
    questions: Array<{ id: QuestionId; label: string; prompt: string; asked: boolean }>;
    answers: Answer[];
  };
  debrief: Debrief | null;
}

export interface Debrief {
  outcome: NonNullable<DutyState["outcome"]>;
  health: number;
  richCount: number;
  thinCount: number;
  questionOrder: QuestionId[];
  usedSequence: boolean;
  usedDirectFirst: boolean;
  chronicle: Chronicle[];
  prompts: string[];
}

export function newCode(random = () => crypto.getRandomValues(new Uint32Array(1))[0]): string {
  let code = "";
  for (let i = 0; i < 4; i += 1) code += CODE_ALPHABET[random() % CODE_ALPHABET.length];
  return code;
}

export function roleForIndex(index: number): Role {
  return index === 0 ? "floor" : "ask";
}

export function createState(input: { kind: Kind; code: string; now: number }): DutyState {
  const durationSeconds = input.kind === "practice" ? PRACTICE_SECONDS : TEAM_SECONDS;
  return {
    schemaVersion: SCHEMA_VERSION,
    kind: input.kind,
    phase: "lobby",
    code: input.code,
    createdAt: input.now,
    durationSeconds,
    briefEndsAt: 0,
    startedAt: 0,
    endsAt: 0,
    lastDecayAt: 0,
    health: START_HEALTH,
    players: [],
    asked: [],
    answers: [],
    proposed: null,
    progress: [],
    executed: [],
    chronicle: [],
    outcome: null,
  };
}

function note(state: DutyState, at: number, actorId: string, kind: string, detail: string): void {
  state.chronicle.push({ at, actorId, kind, detail });
}

function clamp(health: number): number {
  return Math.max(0, Math.min(100, health));
}

export function expertAnswer(asked: readonly QuestionId[], question: QuestionId): { text: string; quality: Quality } {
  const has = new Set(asked);
  switch (question) {
    case "chunk":
      return { quality: "rich", text: "금요일 당직은 네 덩어리였어요. 주문 폭주, 배차 꼬임, 결제 이상, 알림 폭음. 그중 진짜로 손을 타야 하는 건 늘 하나였어요." };
    case "select":
      return has.has("chunk")
        ? { quality: "rich", text: "초보와 전문가 차이가 가장 큰 건 배차 꼬임이에요. 주문 숫자는 커 보여도 그게 원인인 경우는 드물어요." }
        : { quality: "thin", text: "글쎄요, 금요일은 다 급해 보여서요. 어떤 경우들 중에서 고르라는 건지 그림이 안 그려지네요." };
    case "search":
      return has.has("select")
        ? { quality: "rich", text: "작년 블랙프라이데이요. 대기열은 치솟는데 배차 완료가 0이었어요. 그때 주문을 재시작한 팀은 더 망가뜨렸죠." }
        : { quality: "thin", text: "사례가 너무 많아서요. 어떤 종류의 이야기부터 꺼낼까요?" };
    case "decision":
      return has.has("search")
        ? { quality: "rich", text: "새 주문을 잠시 막고, 꼬인 배차만 취소한 뒤 배차를 재시작했어요. 주문부터 손댄 선택은 버렸습니다." }
        : { quality: "thin", text: "그때그때 달랐어요. 뭘 고를지는 그 순간 신호에 달렸죠." };
    case "situation":
      return has.has("search")
        ? { quality: "rich", text: "주목한 신호는 ‘완료 0’이었어요. 알림이 많이 울리는 건 거의 무시했고, 결제 지연은 금요일 착각인 경우가 많아요." }
        : { quality: "thin", text: "분위기가 안 좋았어요. 구체적으로 어느 장면인지부터요." };
    case "sequence":
      return has.has("search") || has.has("decision")
        ? { quality: "rich", text: "한 번에 고친 게 아니에요. 1) 주문 유입 잠시 멈춤 2) 꼬인 배차만 취소 3) 배차 재시작 4) 주문 재개." }
        : { quality: "thin", text: "그냥 고쳤어요. 손이 가는 대로. 단계를 나누진 않았던 것 같은데요." };
    case "point":
      return has.has("situation") || has.has("search")
        ? { quality: "rich", text: "그 순간 머릿속에는 완료 숫자만 있었어요. 대기열의 큰 숫자는 일부러 안 봤어요." }
        : { quality: "thin", text: "급했어요. 뭐가 돌았는지는 잘 기억이 안 나네요." };
    case "mistake":
      return { quality: "rich", text: "초보는 주문을 재시작해요. 대기열이 커 보이니까. 그럼 꼬인 배차 위에 주문이 더 쌓입니다." };
    case "whatif":
      return { quality: "rich", text: "결제까지 이상해 보여도 배차를 살리면 결제는 대개 따라와요. 결제부터 건드리면 시간만 잃어요." };
    case "direct":
      return { quality: "thin", text: "음… 상황에 따라 다르죠. 제가 거기 없어서 뭘 눌러야 하는지는 모르겠네요." };
  }
}

function effect(state: DutyState, actionId: ActionId): { delta: number; progress: boolean; note: string } {
  const next = CORRECT_SEQUENCE[state.progress.length];
  switch (actionId) {
    case "pause-inflow":
      return next === actionId
        ? { delta: 8, progress: true, note: "유입을 멈춰 숨 고를 틈이 생겼다." }
        : { delta: 2, progress: false, note: "유입을 멈췄지만 타이밍이 아니다." };
    case "cancel-stuck":
      return next === actionId
        ? { delta: 12, progress: true, note: "꼬인 배차만 걷어냈다." }
        : { delta: 1, progress: false, note: "건수를 지웠지만 핵심 꼬임은 남았다." };
    case "restart-dispatch":
      return next === actionId
        ? { delta: 18, progress: true, note: "배차가 다시 흘러가기 시작했다." }
        : { delta: -8, progress: false, note: "꼬인 채로 재시작해 더 엉켰다." };
    case "resume-inflow":
      return next === actionId
        ? { delta: 14, progress: true, note: "주문을 다시 받아도 빠져나가기 시작했다." }
        : { delta: -6, progress: false, note: "막힌 관에 물을 더 부었다." };
    case "restart-order":
      return { delta: -18, progress: false, note: "주문 재시작. 초보가 자주 하는 실수." };
    case "inspect-pay":
      return { delta: -1, progress: false, note: "결제를 들여다보는 사이 대기열이 늘었다." };
    case "restart-pay":
      return { delta: -4, progress: false, note: "결제는 살아 있었다. 시간만 잃었다." };
    case "restart-alert":
      return { delta: -2, progress: false, note: "알림만 잠시 쉬고 다시 울리기 시작했다." };
    case "full-reset":
      return { delta: -25, progress: false, note: "전체를 한 번에 내렸다." };
  }
}

function finish(state: DutyState, now: number, outcome: NonNullable<DutyState["outcome"]>): DutyState {
  state.phase = "debrief";
  state.outcome = outcome;
  state.proposed = null;
  state.endsAt = Math.min(state.endsAt || now, now);
  note(state, now, "system", "end", outcome === "restored" ? "시스템을 복구했다." : outcome === "collapsed" ? "시스템이 무너졌다." : "시간이 끝났다.");
  return state;
}

function applyHealth(state: DutyState, now: number, actorId: string, actionId: ActionId, closed: boolean): DutyState {
  const result = effect(state, actionId);
  const penalty = closed ? 0 : 10;
  state.health = clamp(state.health + result.delta - penalty);
  state.executed.push({ actionId, closed });
  state.proposed = null;
  if (result.progress) state.progress = [...state.progress, actionId];
  note(state, now, actorId, closed ? "execute" : "force", `${ACTIONS.find((item) => item.id === actionId)?.label} · ${result.note}${closed ? "" : " · 확인 없이 −10"}`);
  if (state.progress.length === CORRECT_SEQUENCE.length) return finish(state, now, "restored");
  if (state.health <= 0) return finish(state, now, "collapsed");
  return state;
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

function player(state: DutyState, playerId: string): Player | undefined {
  return state.players.find((item) => item.id === playerId);
}

function canAct(state: DutyState): boolean {
  return state.phase === "running";
}

export function apply(state: DutyState, action: DutyAction, now: number, actorId: string): Decision {
  const next = tick(clone(state), now);
  if (next.phase === "debrief" && action.type !== "join") {
    return { ok: false, code: "finished", message: "이미 끝난 당직입니다." };
  }

  if (action.type === "join") {
    if (next.phase !== "lobby") return { ok: false, code: "started", message: "이미 시작한 방입니다." };
    if (next.players.some((item) => item.id === action.playerId)) return { ok: true, state: next };
    if (next.kind === "practice" && next.players.length >= 1) return { ok: false, code: "practice_full", message: "혼자 연습에는 한 명만 들어갑니다." };
    if (next.players.length >= MAX_PLAYERS) return { ok: false, code: "full", message: "방이 가득 찼습니다." };
    const name = action.name.trim();
    if (name.length < 1 || name.length > 12) return { ok: false, code: "name", message: "이름은 1~12자입니다." };
    const role = roleForIndex(next.players.length);
    next.players.push({ id: action.playerId, name, role });
    note(next, now, action.playerId, "join", `${name} · ${ROLE_KO[role]}`);
    return { ok: true, state: next };
  }

  const me = player(next, actorId);
  if (!me) return { ok: false, code: "who", message: "이 방의 참가자가 아닙니다." };

  if (action.type === "start") {
    if (next.phase !== "lobby") return { ok: false, code: "started", message: "이미 시작했습니다." };
    const min = next.kind === "practice" ? 1 : 2;
    if (next.players.length < min) return { ok: false, code: "need_people", message: next.kind === "practice" ? "연습할 사람이 필요합니다." : "두 명 이상이어야 시작합니다." };
    next.phase = "brief";
    next.briefEndsAt = now + BRIEF_SECONDS * 1000;
    next.startedAt = now;
    next.endsAt = now + next.durationSeconds * 1000;
    next.lastDecayAt = now;
    note(next, now, actorId, "start", "당직이 시작됐다.");
    return { ok: true, state: tick(next, now) };
  }

  if (!canAct(next) && next.phase !== "brief") return { ok: false, code: "phase", message: "지금은 그 행동을 할 수 없습니다." };
  if (next.phase === "brief") {
    return { ok: false, code: "brief", message: "역할 카드를 읽는 중입니다." };
  }

  if (action.type === "ask") {
    if (next.kind !== "practice" && me.role !== "ask") return { ok: false, code: "role", message: "질문 역할만 전문가에게 물을 수 있습니다." };
    if (next.asked.includes(action.questionId)) return { ok: false, code: "asked", message: "이미 물은 질문입니다." };
    const result = expertAnswer(next.asked, action.questionId);
    next.asked.push(action.questionId);
    next.answers.push({ questionId: action.questionId, text: result.text, quality: result.quality, at: now });
    const label = QUESTIONS.find((item) => item.id === action.questionId)?.label ?? action.questionId;
    note(next, now, actorId, "ask", `${label} · ${result.quality === "rich" ? "농축" : "얇음"}`);
    return { ok: true, state: next };
  }

  if (action.type === "propose") {
    if (next.kind !== "practice" && me.role !== "floor") return { ok: false, code: "role", message: "현장만 행동을 제안할 수 있습니다." };
    if (next.proposed) return { ok: false, code: "busy", message: "이미 확인을 기다리는 행동이 있습니다." };
    next.proposed = { actionId: action.actionId, by: actorId };
    const label = ACTIONS.find((item) => item.id === action.actionId)?.label ?? action.actionId;
    note(next, now, actorId, "propose", label);
    return { ok: true, state: next };
  }

  if (action.type === "confirm") {
    if (!next.proposed) return { ok: false, code: "none", message: "확인할 제안이 없습니다." };
    if (next.kind !== "practice" && next.proposed.by === actorId) {
      return { ok: false, code: "self", message: "자기가 제안한 행동은 확인할 수 없습니다." };
    }
    return { ok: true, state: applyHealth(next, now, actorId, next.proposed.actionId, true) };
  }

  if (action.type === "force") {
    if (next.kind !== "practice" && me.role !== "floor") return { ok: false, code: "role", message: "현장만 확인 없이 실행할 수 있습니다." };
    const actionId = next.proposed?.actionId;
    if (!actionId) return { ok: false, code: "none", message: "먼저 행동을 제안하세요." };
    return { ok: true, state: applyHealth(next, now, actorId, actionId, false) };
  }

  return { ok: false, code: "unknown", message: "알 수 없는 행동입니다." };
}

export function tick(state: DutyState, now: number): DutyState {
  const next = state;
  if (next.phase === "brief" && now >= next.briefEndsAt) next.phase = "running";
  if (next.phase !== "running") return next;
  if (now >= next.endsAt) return finish(next, now, next.progress.length === CORRECT_SEQUENCE.length ? "restored" : "timeout");
  while (next.lastDecayAt + DECAY_EVERY_MS <= now && next.phase === "running") {
    next.lastDecayAt += DECAY_EVERY_MS;
    next.health = clamp(next.health - 1);
    if (next.health <= 0) return finish(next, now, "collapsed");
  }
  return next;
}

function remainingMs(state: DutyState, now: number): number {
  if (state.phase === "lobby") return state.durationSeconds * 1000;
  if (state.phase === "brief") return Math.max(0, state.briefEndsAt - now);
  if (state.phase === "debrief") return 0;
  return Math.max(0, state.endsAt - now);
}

export function buildDebrief(state: DutyState): Debrief {
  return {
    outcome: state.outcome ?? "timeout",
    health: state.health,
    richCount: state.answers.filter((item) => item.quality === "rich").length,
    thinCount: state.answers.filter((item) => item.quality === "thin").length,
    questionOrder: state.asked,
    usedSequence: state.asked.includes("sequence") && state.answers.find((item) => item.questionId === "sequence")?.quality === "rich",
    usedDirectFirst: state.asked[0] === "direct",
    chronicle: state.chronicle,
    prompts: [
      "어떤 질문 뒤에 전문가의 답이 갑자기 구체적이 되었나?",
      "「뭘 눌러요?」를 언제 쓰고 싶어졌고, 그때 뭐가 나왔나?",
      "다음 판에서 질문 순서 하나만 바꾼다면 무엇을 바꾸고, 기록에서 어떤 변화가 보이면 효과가 있었다고 말할 수 있나?",
    ],
  };
}

export function project(state: DutyState, playerId: string, now: number): DutyView | null {
  const current = tick(clone(state), now);
  const me = player(current, playerId);
  if (!me) return null;
  const practice = current.kind === "practice";
  const role = practice ? "all" : me.role;
  const seeFloor = role === "all" || role === "floor";
  const seeAsk = role === "all" || role === "ask";
  return {
    kind: current.kind,
    phase: current.phase,
    code: current.code,
    now,
    remainingMs: remainingMs(current, now),
    health: current.health,
    me,
    players: current.players,
    practice,
    role,
    proposed: current.proposed,
    progress: current.progress,
    outcome: current.outcome,
    canStart: current.phase === "lobby" && current.players.length >= (practice ? 1 : 2),
    canConfirm: Boolean(current.proposed && (practice || current.proposed.by !== playerId)),
    floor: {
      symptoms: seeFloor ? SYMPTOMS : [],
      actions: seeFloor ? ACTIONS : [],
    },
    ask: {
      questions: seeAsk ? QUESTIONS.map((item) => ({ ...item, asked: current.asked.includes(item.id) })) : [],
      answers: seeAsk ? current.answers : [],
    },
    debrief: current.phase === "debrief" ? buildDebrief(current) : null,
  };
}

export function nextWakeAt(state: DutyState): number | null {
  if (state.phase === "brief") return state.briefEndsAt;
  if (state.phase === "running") return Math.min(state.endsAt, state.lastDecayAt + DECAY_EVERY_MS);
  return null;
}
