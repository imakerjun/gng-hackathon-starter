import { useEffect, useMemo, useRef, useState } from "react";
import {
  ACTIONS,
  QUESTIONS,
  ROLE_HINT,
  ROLE_KO,
  type DutyAction,
  type DutyView,
  type Role,
} from "./domain";

const SESSION_KEY = "duty-desk-session";

type Screen = "home" | "play";
type PracticeTab = Role;

interface Session {
  code: string;
  token: string;
  playerId: string;
}

function loadSession(): Session | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) as Session : null;
  } catch {
    return null;
  }
}

function saveSession(session: Session): void {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

function clearSession(): void {
  sessionStorage.removeItem(SESSION_KEY);
}

function formatTime(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = String(total % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function outcomeKo(outcome: DutyView["outcome"]): string {
  if (outcome === "restored") return "복구 성공";
  if (outcome === "collapsed") return "시스템 붕괴";
  if (outcome === "timeout") return "시간 종료";
  return "진행 중";
}

async function api(path: string, body: unknown): Promise<Response> {
  return fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
}

function useRoom(session: Session | null) {
  const [view, setView] = useState<DutyView | null>(null);
  const [error, setError] = useState("");
  const socket = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!session) {
      setView(null);
      return;
    }
    let closed = false;
    const protocol = location.protocol === "https:" ? "wss" : "ws";
    const ws = new WebSocket(`${protocol}://${location.host}/api/rooms/${session.code}/ws`);
    socket.current = ws;
    ws.addEventListener("open", () => ws.send(JSON.stringify({ type: "authenticate", token: session.token })));
    ws.addEventListener("message", (event) => {
      const message = JSON.parse(String(event.data)) as { type: string; view?: DutyView; message?: string };
      if (message.type === "view" && message.view) setView(message.view);
      if (message.type === "rejection") setError(message.message || "요청이 거절되었습니다.");
    });
    ws.addEventListener("close", () => {
      if (!closed) setError("연결이 끊겼습니다. 화면을 새로고침해 보세요.");
    });
    return () => {
      closed = true;
      ws.close();
      socket.current = null;
    };
  }, [session?.code, session?.token]);

  const send = (action: DutyAction) => {
    setError("");
    socket.current?.send(JSON.stringify({ type: "command", id: crypto.randomUUID(), action }));
  };

  return { view, error, send, setError };
}

export function DutyDesk() {
  const prefill = new URLSearchParams(location.search).get("code")?.toUpperCase() ?? "";
  const [screen, setScreen] = useState<Screen>(loadSession() ? "play" : "home");
  const [session, setSession] = useState<Session | null>(loadSession);
  const [name, setName] = useState("");
  const [code, setCode] = useState(prefill);
  const [busy, setBusy] = useState(false);
  const [homeError, setHomeError] = useState("");
  const [glossary, setGlossary] = useState(false);
  const [tab, setTab] = useState<PracticeTab>("floor");
  const { view, error, send } = useRoom(screen === "play" ? session : null);

  const enter = async (kind: "team" | "practice" | "join") => {
    setBusy(true);
    setHomeError("");
    try {
      const response = kind === "join"
        ? await api("/api/rooms/join", { code, displayName: name })
        : await api("/api/rooms", { displayName: name, kind });
      const body = await response.json() as Session & { error?: string; message?: string };
      if (!response.ok) throw new Error(body.message || "방에 들어가지 못했습니다.");
      saveSession(body);
      setSession(body);
      setScreen("play");
    } catch (caught) {
      setHomeError(caught instanceof Error ? caught.message : "실패했습니다.");
    } finally {
      setBusy(false);
    }
  };

  const leave = () => {
    clearSession();
    setSession(null);
    setScreen("home");
  };

  if (screen === "home") {
    return (
      <main className="duty">
        <p className="duty-kicker">CTA 한 가지 · 20분</p>
        <h1>
          <span>당직실</span>
          <span>퇴근한 전문가</span>
        </h1>
        <p className="lead">오늘은 CTA만 씁니다. 전문가는 집에 갔고, 머릿속은 질문 순서로만 열립니다.</p>
        <ol className="duty-rules">
          <li>자기 화면만 본다. 현장은 버튼, 질문은 전문가의 답.</li>
          <li>「뭘 눌러요?」는 거의 안 먹힌다. 덩어리 → 선택 → 검색 순서로 묻는다.</li>
          <li>답을 소리 내어 전한다. 현장은 그 말을 듣고 누른다.</li>
          <li>다른 사람이 확인해야 실행된다.</li>
          <li>12분 뒤, 질문 순서를 함께 읽는다. 그게 오늘 점수다.</li>
        </ol>
        <label>
          이름
          <input value={name} maxLength={12} autoComplete="nickname" onChange={(event) => setName(event.target.value)} />
        </label>
        <label>
          방 코드 (입장할 때만)
          <input value={code} maxLength={4} autoCapitalize="characters" onChange={(event) => setCode(event.target.value.toUpperCase())} />
        </label>
        {homeError && <p className="duty-error" role="alert">{homeError}</p>}
        <div className="duty-actions">
          <button disabled={busy || name.trim().length < 1} onClick={() => void enter("team")}>방 만들기</button>
          <button className="ghost" disabled={busy || name.trim().length < 1 || code.trim().length !== 4} onClick={() => void enter("join")}>코드로 입장</button>
          <button className="ghost" disabled={busy || name.trim().length < 1} onClick={() => void enter("practice")}>혼자 3분 연습</button>
          <button className="ghost" onClick={() => setGlossary(true)}>CTA 한 장</button>
        </div>
        {glossary && <Glossary onClose={() => setGlossary(false)} />}
      </main>
    );
  }

  if (!view) {
    return (
      <main className="duty">
        <p className="lead">{error || "당직실에 연결하는 중…"}</p>
        <button className="ghost" onClick={leave}>처음으로</button>
      </main>
    );
  }

  return (
    <main className="duty">
      <Hud view={view} />
      {error && <p className="duty-error" role="alert">{error}</p>}
      {view.phase === "lobby" && <Lobby view={view} onStart={() => send({ type: "start" })} onLeave={leave} />}
      {view.phase === "brief" && <Brief view={view} />}
      {view.phase === "running" && (
        <Play view={view} tab={tab} setTab={setTab} send={send} />
      )}
      {view.phase === "debrief" && view.debrief && <Debrief view={view} onLeave={leave} />}
      {glossary && <Glossary onClose={() => setGlossary(false)} />}
      {view.phase !== "debrief" && (
        <p className="supporting duty-glossary-link">
          <button className="ghost duty-inline" onClick={() => setGlossary(true)}>CTA 한 장</button>
        </p>
      )}
    </main>
  );
}

function useLiveRemaining(view: DutyView): number {
  const [left, setLeft] = useState(view.remainingMs);
  useEffect(() => {
    setLeft(view.remainingMs);
    const started = Date.now();
    const id = window.setInterval(() => setLeft(Math.max(0, view.remainingMs - (Date.now() - started))), 250);
    return () => window.clearInterval(id);
  }, [view.remainingMs, view.now]);
  return left;
}

function Hud({ view }: { view: DutyView }) {
  const remaining = useLiveRemaining(view);
  const low = view.health < 40;
  const critical = view.health < 20;
  return (
    <header className="duty-top">
      <div className="duty-top-row">
        <p className="duty-kicker">{view.phase === "brief" ? "역할 읽기" : view.me.name} · {view.practice ? "연습" : ROLE_KO[view.me.role]}</p>
        <strong className="duty-timer">{formatTime(remaining)}</strong>
      </div>
      <div className={`duty-health${critical ? " is-critical" : low ? " is-low" : ""}`} aria-label={`시스템 ${view.health}`}>
        <span style={{ width: `${view.health}%` }} />
      </div>
    </header>
  );
}

function Lobby({ view, onStart, onLeave }: { view: DutyView; onStart: () => void; onLeave: () => void }) {
  const link = `${location.origin}/?code=${view.code}`;
  return (
    <section>
      <p className="duty-kicker">방 코드 · 크게 보여 주세요</p>
      <p className="duty-code">{view.code}</p>
      <p className="supporting">같은 Wi‑Fi가 아니어도 됩니다. 링크나 코드로 들어옵니다.</p>
      <ul className="duty-people">
        {view.players.map((player) => (
          <li key={player.id}>
            <span>{player.name}</span>
            <strong>{ROLE_KO[player.role]}</strong>
          </li>
        ))}
      </ul>
      <p className="supporting">{ROLE_HINT[view.me.role]}</p>
      <div className="duty-actions">
        <button disabled={!view.canStart} onClick={onStart}>{view.kind === "practice" ? "연습 시작" : "당직 시작"}</button>
        <button className="ghost" onClick={() => void navigator.clipboard.writeText(link)}>입장 링크 복사</button>
        <button className="ghost" onClick={onLeave}>나가기</button>
      </div>
    </section>
  );
}

function Brief({ view }: { view: DutyView }) {
  return (
    <section className="duty-card">
      <p className="duty-kicker">자기 화면만</p>
      <h2>{view.practice ? "현장과 질문을 오갑니다" : `${ROLE_KO[view.me.role]}입니다`}</h2>
      <p>{view.practice ? "아래 탭으로 현장·질문을 바꿔 가며 CTA 순서를 익히세요." : ROLE_HINT[view.me.role]}</p>
      <p>곧 금요일 밤 관제가 열립니다. 전문가는 퇴근했습니다.</p>
    </section>
  );
}

function Play({ view, tab, setTab, send }: { view: DutyView; tab: PracticeTab; setTab: (tab: PracticeTab) => void; send: (action: DutyAction) => void }) {
  const shown: Role = view.role === "all" ? tab : view.me.role;
  return (
    <section>
      {view.proposed && (
        <p className="duty-banner">
          확인 대기: {ACTIONS.find((item) => item.id === view.proposed?.actionId)?.label}
          {view.canConfirm ? " · 맞으면 확인하세요." : " · 다른 사람의 확인을 기다립니다."}
        </p>
      )}
      {shown === "floor" && <Floor view={view} send={send} />}
      {shown === "ask" && <Ask view={view} send={send} />}
      {view.canConfirm && <button onClick={() => send({ type: "confirm" })}>확인해서 실행</button>}
      {view.role === "all" && (
        <div className="duty-tabs" role="tablist" aria-label="연습 역할">
          {(["floor", "ask"] as const).map((role) => (
            <button key={role} role="tab" aria-pressed={tab === role} onClick={() => setTab(role)}>{ROLE_KO[role]}</button>
          ))}
        </div>
      )}
    </section>
  );
}

function Floor({ view, send }: { view: DutyView; send: (action: DutyAction) => void }) {
  return (
    <>
      <h2>현장</h2>
      <p className="supporting">보이는 것만 팀에 말로 전하세요. 전문가의 답은 질문 화면에만 있습니다.</p>
      <div className="duty-stack">
        {view.floor.symptoms.map((symptom) => (
          <article className="duty-symptom" key={symptom.id}>
            <p>{symptom.text}</p>
          </article>
        ))}
      </div>
      <h3>행동 · 다른 사람이 확인해야 실행</h3>
      <div className="duty-stack">
        {view.floor.actions.map((action) => (
          <button key={action.id} className="ghost" disabled={Boolean(view.proposed)} onClick={() => send({ type: "propose", actionId: action.id })}>
            {action.label}
          </button>
        ))}
      </div>
      {view.proposed && view.proposed.by === view.me.id && (
        <button className="danger" onClick={() => send({ type: "force" })}>확인 없이 실행 (−10)</button>
      )}
    </>
  );
}

function Ask({ view, send }: { view: DutyView; send: (action: DutyAction) => void }) {
  return (
    <>
      <h2>질문 · 퇴근한 전문가</h2>
      <p className="supporting">CTA는 이 순서로 엽니다. 건너뛰면 답이 얇아집니다. 농축된 답만 현장에 전하세요.</p>
      <div className="duty-stack">
        {view.ask.questions.map((question) => (
          <button
            key={question.id}
            className={question.asked ? "ghost duty-asked" : "ghost"}
            disabled={question.asked}
            onClick={() => send({ type: "ask", questionId: question.id })}
          >
            {question.label} · {question.prompt}
          </button>
        ))}
      </div>
      {view.ask.answers.map((answer) => (
        <article className="duty-answer" key={`${answer.questionId}-${answer.at}`}>
          <p className="duty-tool">{answer.quality === "rich" ? "농축된 답" : "얇은 답"} · {QUESTIONS.find((item) => item.id === answer.questionId)?.label}</p>
          <p>{answer.text}</p>
        </article>
      ))}
    </>
  );
}

function Debrief({ view, onLeave }: { view: DutyView; onLeave: () => void }) {
  const debrief = view.debrief!;
  const copy = useMemo(() => {
    return [
      `당직실 ${outcomeKo(debrief.outcome)} · 시스템 ${debrief.health}`,
      `농축 ${debrief.richCount} · 얇은 답 ${debrief.thinCount} · 질문 ${debrief.questionOrder.length}개`,
      `질문 순서: ${debrief.questionOrder.join(" → ") || "없음"}`,
      debrief.usedDirectFirst ? "첫 질문이 「뭘 눌러요?」였다." : debrief.usedSequence ? "생성 순서 질문이 농축된 답을 열었다." : "생성 순서 질문의 답이 얇았거나 묻지 않았다.",
      ...debrief.prompts,
    ].join("\n");
  }, [debrief]);
  return (
    <section>
      <p className={`duty-banner ${debrief.outcome === "restored" ? "is-ok" : "is-danger"}`}>{outcomeKo(debrief.outcome)} · 시스템 {debrief.health}</p>
      <h2>오늘 당직에서 보인 것</h2>
      <div className="duty-stats">
        <p className="duty-stat"><strong>{debrief.richCount}</strong><span>농축된 답</span></p>
        <p className="duty-stat"><strong>{debrief.thinCount}</strong><span>얇은 답</span></p>
        <p className="duty-stat"><strong>{debrief.questionOrder.length}</strong><span>CTA 질문 수</span></p>
        <p className="duty-stat"><strong>{debrief.usedSequence ? "열림" : "안 열림"}</strong><span>생성 순서</span></p>
      </div>
      <p className="supporting">
        {debrief.usedDirectFirst ? "첫 질문이 「뭘 눌러요?」였습니다. 전문가의 답이 얇아진 지점을 기록에서 찾아보세요." : debrief.usedSequence ? "생성 순서 질문이 농축된 답을 열었습니다. 그 앞의 덩어리·선택이 있었는지 보세요." : "생성 순서 질문을 건너뛰거나 너무 일찍 물었습니다."}
      </p>
      <h3>시간순 기록</h3>
      <ol className="duty-chronicle">
        {debrief.chronicle.map((item, index) => (
          <li key={`${item.at}-${index}`}>{item.kind} · {item.detail}</li>
        ))}
      </ol>
      <h3>함께 읽을 질문</h3>
      <ol className="duty-rules">
        {debrief.prompts.map((prompt) => <li key={prompt}>{prompt}</li>)}
      </ol>
      <div className="duty-actions">
        <button onClick={() => void navigator.clipboard.writeText(copy)}>디브리핑 복사</button>
        <button className="ghost" onClick={onLeave}>새 당직</button>
      </div>
    </section>
  );
}

function Glossary({ onClose }: { onClose: () => void }) {
  return (
    <div className="duty-overlay" role="dialog" aria-labelledby="glossary-title">
      <div className="duty-overlay-card">
        <h2 id="glossary-title">오늘 쓰는 질문</h2>
        <article className="duty-card">
          <h3>CTA</h3>
          <p>인지적 작업 분석. 전문가의 머릿속을 과거 질문으로 엽니다. 한 번에 「뭘 눌러요?」를 묻지 않고, 덩어리 → 선택 → 검색 → 생성 순서까지 밟습니다.</p>
        </article>
        {QUESTIONS.filter((item) => item.id !== "direct").map((item) => (
          <article className="duty-card" key={item.id}>
            <h3>{item.label}</h3>
            <p>{item.prompt}</p>
          </article>
        ))}
        <article className="duty-card">
          <h3>직접 · 「뭘 눌러요?」</h3>
          <p>건너뛰고 바로 물으면 답이 얇아집니다. 순서를 밟은 뒤에야 행동이 선명해집니다.</p>
        </article>
        <button onClick={onClose}>닫기</button>
      </div>
    </div>
  );
}
