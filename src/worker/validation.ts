export function cleanDisplayName(value: unknown): string {
  if (typeof value !== "string") throw new Error("이름이 필요합니다.");
  const name = value.trim();
  if (name.length < 1 || name.length > 12) throw new Error("이름은 1자에서 12자 사이입니다.");
  return name;
}

export function parseKind(value: unknown): "team" | "practice" {
  return value === "practice" ? "practice" : "team";
}

export function parseCode(value: unknown): string {
  if (typeof value !== "string") throw new Error("방 코드가 필요합니다.");
  const code = value.trim().toUpperCase();
  if (!/^[A-HJ-NP-Z2-9]{4}$/.test(code)) throw new Error("방 코드는 네 자리입니다.");
  return code;
}
