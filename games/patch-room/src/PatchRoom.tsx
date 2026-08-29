import { useState, useEffect } from "react";
import {
  createPatchRoomState,
  decidePatchRoom,
  foldPatchRoom,
  getClueById,
  formatTime,
  getElapsedTime,
  getRemainingTime,
  getPatchCandidates,
  GLOSSARY_DATA,
  SCENARIO_CLUES,
  type PatchRoomState,
  type PatchRoomAction,
} from "./domain";

export function PatchRoom() {
  const [state, setState] = useState(createPatchRoomState);
  const [error, setError] = useState<string | null>(null);

  const act = (action: PatchRoomAction) => {
    const decision = decidePatchRoom(state, action);
    if (!decision.ok) {
      setError(decision.message);
      setTimeout(() => setError(null), 3000);
      return;
    }
    const next = foldPatchRoom(state, action);
    setState(next);
    setError(null);
  };

  // Auto-refresh for timers
  useEffect(() => {
    if (state.phase === "playing" || state.activeGlossaryLookup || state.activeWalkExchange) {
      const interval = setInterval(() => {
        setState(prev => foldPatchRoom(prev, { type: "game.tick" }));
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [state.phase, state.activeGlossaryLookup, state.activeWalkExchange]);

  return (
    <main className="patch-room">
      {error && (
        <div className="patch-room__error" role="alert">
          {error}
        </div>
      )}
      
      {state.phase === "setup" && <SetupScreen state={state} act={act} />}
      {state.phase === "onboarding" && <OnboardingScreen state={state} act={act} />}
      {state.phase === "playing" && <PlayingScreen state={state} act={act} />}
      {state.phase === "debrief" && <DebriefScreen state={state} act={act} />}
    </main>
  );
}

// ============================================================================
// Setup Screen
// ============================================================================

function SetupScreen({ state, act }: { state: PatchRoomState; act: (action: PatchRoomAction) => void }) {
  const [playerName, setPlayerName] = useState("");

  const handleAddPlayer = () => {
    if (playerName.trim()) {
      act({ type: "setup.addPlayer", playerName: playerName.trim() });
      setPlayerName("");
    }
  };

  return (
    <div className="patch-room__setup">
      <header>
        <h1>패치룸</h1>
        <p className="lead">팀원들이 각자 다른 단서를 모아 깨진 브리핑을 복원하는 협업 게임</p>
      </header>

      <section className="patch-room__players">
        <h2>참가자 ({state.players.length}/5)</h2>
        
        <div className="patch-room__player-input">
          <input
            type="text"
            className="fl-input"
            placeholder="참가자 이름"
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAddPlayer()}
            maxLength={20}
          />
          <button
            className="fl-btn fl-btn--primary"
            onClick={handleAddPlayer}
            disabled={!playerName.trim() || state.players.length >= 5}
          >
            추가
          </button>
        </div>

        {state.players.length > 0 && (
          <ul className="patch-room__player-list">
            {state.players.map((player) => (
              <li key={player.name}>
                <span>{player.name}</span>
                <button
                  className="fl-btn fl-btn--secondary fl-btn--sm"
                  onClick={() => act({ type: "setup.removePlayer", playerName: player.name })}
                >
                  제거
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="patch-room__start">
        <button
          className="fl-btn fl-btn--primary fl-btn--lg"
          onClick={() => act({ type: "setup.start" })}
          disabled={state.players.length < 1}
        >
          게임 시작하기
        </button>
        <p className="patch-room__hint">최소 1명, 권장 3~5명</p>
      </section>
    </div>
  );
}

// ============================================================================
// Onboarding Screen
// ============================================================================

function OnboardingScreen({ state, act }: { state: PatchRoomState; act: (action: PatchRoomAction) => void }) {
  const steps = [
    {
      title: "게임 방법",
      content: (
        <>
          <p>팀원들은 각자 다른 <strong>밀봉 단서</strong>를 받았습니다.</p>
          <p>단서를 모아 깨진 브리핑을 복원하면 승리합니다.</p>
          <p><strong>제한 시간: 20분</strong></p>
        </>
      ),
    },
    {
      title: "사용 가능한 도구",
      content: (
        <ul className="patch-room__tool-list">
          <li>
            <strong>용어사전</strong>: 전문 용어를 찾아봅니다 (15초 소요)
          </li>
          <li>
            <strong>Walk</strong>: 두 사람이 단서 하나씩을 교환합니다 (90초, 쿨다운 60초)
          </li>
          <li>
            <strong>Talk</strong>: 짧은 메시지를 공개 게시판에 씁니다 (24자, 쿨다운 30초)
          </li>
          <li>
            <strong>Patch</strong>: 브리핑의 한 줄을 수정합니다
          </li>
        </ul>
      ),
    },
    {
      title: "승리 조건",
      content: (
        <>
          <p>브리핑의 모든 줄을 정확하게 복원하면 게임이 끝납니다.</p>
          <p>잘못된 패치는 점수에 기록되지만 게임은 계속됩니다.</p>
          <p className="patch-room__warning">
            ⚠️ 모든 단서를 한꺼번에 공개하면 게임이 너무 쉬워집니다.<br/>
            도구를 전략적으로 사용하세요!
          </p>
        </>
      ),
    },
    {
      title: "단서 분배",
      content: (
        <>
          <p>이제 각자 단서 카드를 받습니다:</p>
          <div className="patch-room__clue-distribution">
            {state.players.map((player) => (
              <div key={player.name} className="fl-card">
                <h3>{player.name}</h3>
                <p className="patch-room__clue-count">
                  {state.clueDistribution[player.name]?.length || 0}개 단서
                </p>
                <ul className="patch-room__clue-ids">
                  {state.clueDistribution[player.name]?.map((clueId) => (
                    <li key={clueId}>{clueId.toUpperCase()}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className="patch-room__instruction">
            <strong>중요:</strong> 자기 단서는 다른 사람에게 보여주지 마세요.<br/>
            Walk 도구로만 교환할 수 있습니다.
          </p>
        </>
      ),
    },
  ];

  const currentStep = steps[state.onboardingStep - 1];
  const isLastStep = state.onboardingStep === 4;

  return (
    <div className="patch-room__onboarding">
      <div className="patch-room__onboarding-content">
        <p className="patch-room__step-indicator">{state.onboardingStep}/4</p>
        <h2>{currentStep.title}</h2>
        <div className="patch-room__step-content">{currentStep.content}</div>
      </div>

      <div className="patch-room__onboarding-actions">
        <button
          className="fl-btn fl-btn--secondary"
          onClick={() => act({ type: "onboarding.skip" })}
        >
          건너뛰기
        </button>
        <button
          className="fl-btn fl-btn--primary fl-btn--lg"
          onClick={() => act({ type: "onboarding.next" })}
        >
          {isLastStep ? "게임 시작" : "다음"}
        </button>
      </div>
    </div>
  );
}

// ============================================================================
// Playing Screen
// ============================================================================

function PlayingScreen({ state, act }: { state: PatchRoomState; act: (action: PatchRoomAction) => void }) {
  const [activeTab, setActiveTab] = useState<"clues" | "briefing" | "tools">("tools");
  
  const elapsed = getElapsedTime(state);
  const remaining = getRemainingTime(state);
  
  const currentPlayer = state.currentPlayerName || state.players[0]?.name || "";

  return (
    <div className="patch-room__playing">
      <header className="patch-room__game-header">
        <div className="patch-room__header-left">
          <h1>패치룸</h1>
          <div className="patch-room__player-switcher">
            <label htmlFor="current-player">지금 이 폰의 주인공:</label>
            <select
              id="current-player"
              className="fl-input"
              value={currentPlayer}
              onChange={(e) => act({ type: "view.switchPlayer", playerName: e.target.value })}
            >
              {state.players.map((p) => (
                <option key={p.name} value={p.name}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="patch-room__timer">
          <span className="patch-room__timer-label">남은 시간:</span>
          <span className="patch-room__timer-value">{formatTime(remaining)}</span>
        </div>
      </header>

      <nav className="patch-room__tabs">
        <button
          className={activeTab === "tools" ? "active" : ""}
          onClick={() => setActiveTab("tools")}
        >
          도구
        </button>
        <button
          className={activeTab === "briefing" ? "active" : ""}
          onClick={() => setActiveTab("briefing")}
        >
          브리핑
        </button>
        <button
          className={activeTab === "clues" ? "active" : ""}
          onClick={() => setActiveTab("clues")}
        >
          단서
        </button>
      </nav>

      <div className="patch-room__content">
        {activeTab === "tools" && <ToolsPanel state={state} act={act} />}
        {activeTab === "briefing" && <BriefingPanel state={state} act={act} />}
        {activeTab === "clues" && <CluesPanel state={state} />}
      </div>
    </div>
  );
}

function ToolsPanel({ state, act }: { state: PatchRoomState; act: (action: PatchRoomAction) => void }) {
  return (
    <div className="patch-room__tools">
      <GlossaryTool state={state} act={act} />
      <WalkTool state={state} act={act} />
      <TalkTool state={state} act={act} />
    </div>
  );
}

function GlossaryTool({ state, act }: { state: PatchRoomState; act: (action: PatchRoomAction) => void }) {
  const [selectedTerm, setSelectedTerm] = useState("");
  const [selectedPlayer, setSelectedPlayer] = useState("");

  const handleLookup = () => {
    if (selectedTerm && selectedPlayer) {
      act({ type: "glossary.lookup", term: selectedTerm, playerName: selectedPlayer });
      setSelectedTerm("");
      setSelectedPlayer("");
    }
  };

  const isActive = state.activeGlossaryLookup !== null;
  const remaining = isActive
    ? Math.max(0, Math.ceil((state.activeGlossaryLookup!.completesAt - Date.now()) / 1000))
    : 0;

  return (
    <section className="patch-room__tool fl-card">
      <h3>📚 용어사전</h3>
      <p>전문 용어의 뜻을 찾아봅니다. (소요: 15초)</p>

      {isActive ? (
        <div className="patch-room__tool-active">
          <p>
            <strong>{state.activeGlossaryLookup!.playerName}</strong>님이{" "}
            <strong>{state.activeGlossaryLookup!.term}</strong>을(를) 찾는 중...
          </p>
          <div className="patch-room__countdown">{remaining}초</div>
          {remaining === 0 && state.glossary[state.activeGlossaryLookup!.term].unlocked && (
            <div className="patch-room__glossary-result fl-callout">
              <p>
                <strong>{state.activeGlossaryLookup!.term}:</strong>{" "}
                {state.glossary[state.activeGlossaryLookup!.term].definition}
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="patch-room__tool-form">
          <select
            className="fl-input"
            value={selectedTerm}
            onChange={(e) => setSelectedTerm(e.target.value)}
          >
            <option value="">용어 선택</option>
            {Object.keys(state.glossary).map((term) => (
              <option key={term} value={term} disabled={state.glossary[term].unlocked}>
                {term} {state.glossary[term].unlocked && "✓"}
              </option>
            ))}
          </select>

          <select
            className="fl-input"
            value={selectedPlayer}
            onChange={(e) => setSelectedPlayer(e.target.value)}
          >
            <option value="">누가 찾나요?</option>
            {state.players.map((p) => (
              <option key={p.name} value={p.name}>
                {p.name}
              </option>
            ))}
          </select>

          <button
            className="fl-btn fl-btn--primary"
            onClick={handleLookup}
            disabled={!selectedTerm || !selectedPlayer}
          >
            찾기
          </button>
        </div>
      )}

      <div className="patch-room__glossary-unlocked">
        <h4>찾은 용어:</h4>
        {Object.values(state.glossary)
          .filter((e) => e.unlocked)
          .map((entry) => (
            <p key={entry.term}>
              <strong>{entry.term}:</strong> {entry.definition}
            </p>
          ))}
        {Object.values(state.glossary).every((e) => !e.unlocked) && (
          <p className="patch-room__hint">아직 찾은 용어가 없습니다.</p>
        )}
      </div>
    </section>
  );
}

function WalkTool({ state, act }: { state: PatchRoomState; act: (action: PatchRoomAction) => void }) {
  const [playerA, setPlayerA] = useState("");
  const [playerB, setPlayerB] = useState("");

  const handleStart = () => {
    if (playerA && playerB) {
      act({ type: "walk.start", playerAName: playerA, playerBName: playerB });
      setPlayerA("");
      setPlayerB("");
    }
  };

  const isActive = state.activeWalkExchange !== null;
  const isCooldown = !isActive && Date.now() < state.walkCooldownUntil;
  const remaining = isActive
    ? Math.max(0, Math.ceil((state.activeWalkExchange!.expiresAt - Date.now()) / 1000))
    : isCooldown
    ? Math.max(0, Math.ceil((state.walkCooldownUntil - Date.now()) / 1000))
    : 0;

  return (
    <section className="patch-room__tool fl-card">
      <h3>🚶 Walk</h3>
      <p>두 사람이 단서를 하나씩 교환합니다. (시간: 90초, 쿨다운: 60초)</p>

      {isActive ? (
        <div className="patch-room__tool-active">
          <p>
            <strong>{state.activeWalkExchange!.playerAName}</strong> ↔{" "}
            <strong>{state.activeWalkExchange!.playerBName}</strong>
          </p>
          <div className="patch-room__countdown">{remaining}초</div>
          
          <div className="patch-room__walk-exchange">
            <div className="patch-room__walk-player">
              <h4>{state.activeWalkExchange!.playerAName}의 단서 선택</h4>
              {state.walkExchangeClues.playerA ? (
                <p className="patch-room__selected-clue">✓ {state.walkExchangeClues.playerA.toUpperCase()} 선택됨</p>
              ) : (
                <select
                  className="fl-input"
                  onChange={(e) => {
                    if (e.target.value) {
                      act({
                        type: "walk.selectClue",
                        playerName: state.activeWalkExchange!.playerAName,
                        clueId: e.target.value,
                      });
                    }
                  }}
                  value=""
                >
                  <option value="">단서 선택...</option>
                  {(state.clueDistribution[state.activeWalkExchange!.playerAName] || []).map((clueId) => (
                    <option key={clueId} value={clueId}>
                      {clueId.toUpperCase()}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="patch-room__walk-player">
              <h4>{state.activeWalkExchange!.playerBName}의 단서 선택</h4>
              {state.walkExchangeClues.playerB ? (
                <p className="patch-room__selected-clue">✓ {state.walkExchangeClues.playerB.toUpperCase()} 선택됨</p>
              ) : (
                <select
                  className="fl-input"
                  onChange={(e) => {
                    if (e.target.value) {
                      act({
                        type: "walk.selectClue",
                        playerName: state.activeWalkExchange!.playerBName,
                        clueId: e.target.value,
                      });
                    }
                  }}
                  value=""
                >
                  <option value="">단서 선택...</option>
                  {(state.clueDistribution[state.activeWalkExchange!.playerBName] || []).map((clueId) => (
                    <option key={clueId} value={clueId}>
                      {clueId.toUpperCase()}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          <button
            className="fl-btn fl-btn--primary fl-btn--lg"
            onClick={() => act({ type: "walk.complete" })}
            disabled={!state.walkExchangeClues.playerA || !state.walkExchangeClues.playerB}
          >
            교환 완료
          </button>
        </div>
      ) : isCooldown ? (
        <div className="patch-room__tool-cooldown">
          <p>Walk 재사용 대기 중...</p>
          <div className="patch-room__countdown">{remaining}초</div>
        </div>
      ) : (
        <div className="patch-room__tool-form">
          <select
            className="fl-input"
            value={playerA}
            onChange={(e) => setPlayerA(e.target.value)}
          >
            <option value="">첫 번째 사람</option>
            {state.players.map((p) => (
              <option key={p.name} value={p.name}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            className="fl-input"
            value={playerB}
            onChange={(e) => setPlayerB(e.target.value)}
          >
            <option value="">두 번째 사람</option>
            {state.players.map((p) => (
              <option key={p.name} value={p.name} disabled={p.name === playerA}>
                {p.name}
              </option>
            ))}
          </select>

          <button
            className="fl-btn fl-btn--primary"
            onClick={handleStart}
            disabled={!playerA || !playerB || playerA === playerB}
          >
            Walk 시작
          </button>
        </div>
      )}
    </section>
  );
}

function TalkTool({ state, act }: { state: PatchRoomState; act: (action: PatchRoomAction) => void }) {
  const [selectedPlayer, setSelectedPlayer] = useState("");
  const [message, setMessage] = useState("");

  const handlePost = () => {
    if (selectedPlayer && message.trim()) {
      act({ type: "talk.post", playerName: selectedPlayer, message: message.trim() });
      setMessage("");
      setSelectedPlayer("");
    }
  };

  return (
    <section className="patch-room__tool fl-card">
      <h3>💬 Talk</h3>
      <p>짧은 메시지를 공개 게시판에 씁니다. (24자, 쿨다운: 30초)</p>

      <div className="patch-room__tool-form">
        <select
          className="fl-input"
          value={selectedPlayer}
          onChange={(e) => setSelectedPlayer(e.target.value)}
        >
          <option value="">누가 쓰나요?</option>
          {state.players.map((p) => {
            const cooldown = state.talkCooldowns[p.name] || 0;
            const remaining = Math.max(0, Math.ceil((cooldown - Date.now()) / 1000));
            const canPost = remaining === 0;
            return (
              <option key={p.name} value={p.name} disabled={!canPost}>
                {p.name} {!canPost && `(${remaining}초)`}
              </option>
            );
          })}
        </select>

        <input
          type="text"
          className="fl-input"
          placeholder="메시지 (최대 24자)"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handlePost()}
          maxLength={24}
        />

        <button
          className="fl-btn fl-btn--primary"
          onClick={handlePost}
          disabled={!selectedPlayer || !message.trim()}
        >
          게시
        </button>

        <small>{message.length}/24자</small>
      </div>

      <div className="patch-room__talk-board">
        <h4>게시판:</h4>
        {state.talkMessages.length === 0 ? (
          <p className="patch-room__hint">아직 메시지가 없습니다.</p>
        ) : (
          <ul>
            {state.talkMessages.map((msg, idx) => (
              <li key={idx}>
                <strong>{msg.playerName}:</strong> {msg.content}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function BriefingPanel({ state, act }: { state: PatchRoomState; act: (action: PatchRoomAction) => void }) {
  const [editingLine, setEditingLine] = useState<number | null>(null);
  const [newContent, setNewContent] = useState("");
  const [selectedPlayer, setSelectedPlayer] = useState("");

  const handleStartEdit = (lineNumber: number) => {
    setEditingLine(lineNumber);
    setNewContent(state.currentBriefing[lineNumber]);
  };

  const handleApplyPatch = () => {
    if (editingLine !== null && selectedPlayer && newContent.trim()) {
      act({
        type: "patch.apply",
        playerName: selectedPlayer,
        lineNumber: editingLine,
        newContent: newContent.trim(),
      });
      setEditingLine(null);
      setNewContent("");
      setSelectedPlayer("");
    }
  };

  return (
    <div className="patch-room__briefing">
      <h2>브리핑 복원</h2>
      <p>잘못된 줄을 클릭해서 수정하세요.</p>

      <div className="patch-room__briefing-content fl-card">
        {state.currentBriefing.map((line, idx) => (
          <div
            key={idx}
            className={`patch-room__briefing-line ${editingLine === idx ? "editing" : ""}`}
            onClick={() => handleStartEdit(idx)}
          >
            <span className="patch-room__line-number">{idx + 1}</span>
            <span className="patch-room__line-content">{line || "(빈 줄)"}</span>
          </div>
        ))}
      </div>

      {editingLine !== null && (
        <div className="patch-room__patch-form fl-card">
          <h3>Patch 적용</h3>
          <p>줄 {editingLine + 1}을(를) 수정합니다.</p>

          <select
            className="fl-input"
            value={selectedPlayer}
            onChange={(e) => setSelectedPlayer(e.target.value)}
          >
            <option value="">누가 수정하나요?</option>
            {state.players.map((p) => (
              <option key={p.name} value={p.name}>
                {p.name}
              </option>
            ))}
          </select>

          <div className="patch-room__patch-candidates">
            <p><strong>새 내용 선택:</strong></p>
            {getPatchCandidates(editingLine).map((candidate) => (
              <label key={candidate} className="patch-room__patch-option">
                <input
                  type="radio"
                  name="patch-candidate"
                  value={candidate}
                  checked={newContent === candidate}
                  onChange={(e) => setNewContent(e.target.value)}
                />
                <span>{candidate}</span>
              </label>
            ))}
          </div>

          <div className="patch-room__form-actions">
            <button
              className="fl-btn fl-btn--secondary"
              onClick={() => {
                setEditingLine(null);
                setNewContent("");
                setSelectedPlayer("");
              }}
            >
              취소
            </button>
            <button
              className="fl-btn fl-btn--primary"
              onClick={handleApplyPatch}
              disabled={!selectedPlayer || !newContent.trim()}
            >
              적용
            </button>
          </div>
        </div>
      )}

      <div className="patch-room__patch-history">
        <h3>적용된 Patch:</h3>
        {state.patches.length === 0 ? (
          <p className="patch-room__hint">아직 패치가 없습니다.</p>
        ) : (
          <ul>
            {state.patches.map((patch, idx) => (
              <li key={idx} className={patch.isCorrect ? "correct" : "wrong"}>
                <strong>{patch.playerName}</strong>: 줄 {patch.lineNumber + 1} {patch.isCorrect ? "✓" : "✗"}
                <br />
                <small>
                  "{patch.oldContent}" → "{patch.newContent}"
                </small>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function CluesPanel({ state }: { state: PatchRoomState }) {
  const currentPlayer = state.currentPlayerName || state.players[0]?.name || "";
  
  return (
    <div className="patch-room__clues">
      <h2>단서 카드</h2>
      <p><strong>{currentPlayer}</strong>의 단서만 표시됩니다. Walk로만 교환할 수 있습니다.</p>

      {state.players.map((player) => {
        const clueIds = state.clueDistribution[player.name] || [];
        const isCurrentPlayer = player.name === currentPlayer;
        
        return (
          <div key={player.name} className={`patch-room__player-clues fl-card ${isCurrentPlayer ? "current" : "sealed"}`}>
            <h3>{player.name}의 단서 {isCurrentPlayer ? "(나)" : "(밀봉)"}</h3>
            {clueIds.length === 0 ? (
              <p>단서가 없습니다.</p>
            ) : isCurrentPlayer ? (
              <ul>
                {clueIds.map((clueId) => {
                  const clue = getClueById(clueId);
                  if (!clue) return null;
                  
                  const needsGlossary = clue.requiresGlossaryTerm;
                  const glossaryUnlocked = needsGlossary ? state.glossary[needsGlossary]?.unlocked : true;

                  return (
                    <li key={clueId} className={!glossaryUnlocked ? "locked" : ""}>
                      <strong>{clueId.toUpperCase()}:</strong>{" "}
                      {glossaryUnlocked ? (
                        clue.content
                      ) : (
                        <span className="patch-room__locked-clue">
                          {clue.content.replace(/#\w+/g, "###")}
                          <br />
                          <small>용어사전에서 "{needsGlossary}"을(를) 찾으세요.</small>
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="patch-room__sealed-clues">
                <p className="patch-room__sealed-hint">이 플레이어의 단서는 밀봉되어 있습니다.</p>
                <p className="patch-room__sealed-ids">
                  단서 ID: {clueIds.map(id => id.toUpperCase()).join(", ")}
                </p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ============================================================================
// Debrief Screen
// ============================================================================

function DebriefScreen({ state, act }: { state: PatchRoomState; act: (action: PatchRoomAction) => void }) {
  const elapsed = state.completedAt ? state.completedAt - state.startedAt : 0;
  const won = state.briefingRestored;
  
  const correctPatches = state.patches.filter(p => p.isCorrect).length;
  const totalPatches = state.patches.length;
  
  const glossaryLookups = state.activityLog.filter(e => e.type === "glossary_lookup").length;
  const walks = state.activityLog.filter(e => e.type === "walk_complete").length;
  const talks = state.activityLog.filter(e => e.type === "talk_post").length;

  return (
    <div className="patch-room__debrief">
      <header>
        <h1>{won ? "🎉 브리핑 복원 완료!" : "⏰ 시간 종료"}</h1>
        <p className="patch-room__result-summary">
          {won ? (
            <>걸린 시간: {formatTime(elapsed)}</>
          ) : (
            <>시간이 다 되었습니다. 브리핑을 복원하지 못했습니다.</>
          )}
        </p>
      </header>

      <section className="patch-room__stats fl-card">
        <h2>게임 통계</h2>
        <dl>
          <dt>적용된 Patch:</dt>
          <dd>{correctPatches}/{totalPatches} (정답률: {totalPatches > 0 ? Math.round((correctPatches / totalPatches) * 100) : 0}%)</dd>
          
          <dt>용어사전 사용:</dt>
          <dd>{glossaryLookups}회</dd>
          
          <dt>Walk 완료:</dt>
          <dd>{walks}회</dd>
          
          <dt>Talk 게시:</dt>
          <dd>{talks}회</dd>
        </dl>
      </section>

      <section className="patch-room__timeline fl-card">
        <h2>협업 타임라인</h2>
        <ul>
          {state.activityLog.map((entry, idx) => (
            <li key={idx}>
              <span className="patch-room__timeline-time">{formatTime(entry.timestamp - state.startedAt)}</span>
              <span className="patch-room__timeline-details">{entry.details}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="patch-room__reflection fl-card">
        <h2>리플렉션</h2>
        <p>다음 질문에 대해 팀원들과 이야기해 보세요:</p>
        <ol>
          <li>
            <strong>도구 사용 패턴:</strong> Walk, Talk, 용어사전 중 어느 것이 가장 많이 쓰였나요?
            사용하지 않은 도구가 있다면 왜 그랬을까요?
          </li>
          <li>
            <strong>병목 지점:</strong> 어느 순간에 정보가 막혔나요? 
            그때 어떤 도구나 방법이 필요했나요?
          </li>
          <li>
            <strong>다음 번 개선:</strong> 같은 게임을 다시 한다면 무엇을 바꾸고 싶나요?
            규칙이나 역할 분담을 어떻게 하면 좋을까요?
          </li>
        </ol>
      </section>

      <section className="patch-room__actions">
        <button
          className="fl-btn fl-btn--primary fl-btn--lg"
          onClick={() => act({ type: "game.restart" })}
        >
          다시 하기
        </button>
      </section>
    </div>
  );
}
