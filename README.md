# 살아있는 네모

크리스토퍼 알렉산더의 7칸 띠 실험입니다. 검은 칸 3개짜리 띠 두 장을 보고, 어느 쪽이 더 살아있게 느껴지는지 고릅니다. 정답은 띠 안에 숨은 국소 대칭의 개수입니다.

한 판 12번. 끝나면 35개 띠를 국소 대칭이 많은 순으로 볼 수 있습니다.

## 바로 플레이

배포된 Worker 주소를 열면 곧바로 시작합니다. 로컬은 아래와 같습니다.

```bash
pnpm install --frozen-lockfile
pnpm dev
```

## 개발과 배포

Node.js 22+, pnpm 11+, 무료 Cloudflare 계정이 필요합니다.

```bash
pnpm check
pnpm exec wrangler login
pnpm deploy
```

코드는 [MIT License](./LICENSE)입니다. 띠 실험의 출처는 Christopher Alexander, *The Nature of Order, Book One: The Phenomenon of Life*입니다.
