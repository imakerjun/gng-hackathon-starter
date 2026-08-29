const base = process.argv.slice(2).find((argument) => argument !== "--");
if (!base) {
  console.error("사용법: pnpm load -- https://배포주소");
  process.exit(2);
}

const started = performance.now();
const rooms = await Promise.all(Array.from({ length: 8 }, async (_, index) => {
  const createdResponse = await fetch(new URL("/api/rooms", base), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ displayName: `호스트-${index + 1}`, kind: "team" }),
  });
  if (!createdResponse.ok) throw new Error(`방 생성 실패: ${createdResponse.status}`);
  const created = await createdResponse.json();
  const guests = await Promise.all(["가", "나", "다"].map(async (name) => {
    const at = performance.now();
    const joined = await fetch(new URL("/api/rooms/join", base), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code: created.code, displayName: `${name}-${index + 1}` }),
    });
    return { ok: joined.ok, ms: performance.now() - at };
  }));
  return { code: created.code, guests };
}));

const joins = rooms.flatMap((room) => room.guests);
const failed = joins.filter((join) => !join.ok);
if (failed.length) throw new Error(`입장 실패 ${failed.length}건`);
const times = joins.map((join) => join.ms).sort((a, b) => a - b);
console.log(`8방 × 4명 · ${Math.round(performance.now() - started)}ms · p95 입장 ${times[Math.floor(times.length * 0.95)] | 0}ms`);
