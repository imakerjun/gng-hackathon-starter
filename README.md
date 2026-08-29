# 당직실

퇴근한 전문가의 머릿속을 CTA 질문 순서로만 열어, 12분 안에 관제 시스템을 복구하는 모바일 팀 시뮬레이션입니다.

3~4명이 각자 휴대전화로 같은 방 코드에 들어갑니다. 현장은 버튼만, 질문은 전문가의 답만 봅니다. 「뭘 눌러요?」는 거의 안 먹히고, 덩어리 → 선택 → 검색 순서가 먹힙니다. 끝나면 질문 순서와 농축·얇은 답이 남습니다.

한 판 20분: 규칙 2분 · 플레이 12분 · 디브리핑 6분.

## 바로 플레이

1. 한 명이 **방 만들기**를 누른다.
2. 네 자리 코드를 크게 보여 준다. 나머지는 **코드로 입장**.
3. 자기 화면만 보고 **당직 시작**.
4. 끝난 뒤 디브리핑 세 질문을 함께 읽는다.

혼자 CTA 순서를 익히려면 **혼자 3분 연습**을 씁니다. 현장·질문을 탭으로 바꿔 가며 같은 퍼즐을 풉니다.

배포 주소 예: 이 저장소의 Cloudflare Worker URL.

## 개발과 배포

Node.js 22+, pnpm 11+, 무료 Cloudflare 계정이 필요합니다.

```bash
pnpm install --frozen-lockfile
pnpm check
pnpm exec wrangler login
pnpm deploy
pnpm smoke -- https://내-배포-주소.workers.dev
```

로컬:

```bash
pnpm dev
```

30명을 저녁에 동시에 돌리려면 방마다 3~4명씩 나눕니다. 조 사이 통신은 없습니다. `pnpm load -- <주소>`는 8개 방을 나란히 만듭니다.

코드는 [MIT License](./LICENSE)입니다. 게임 개념의 CTA는 Walk & Talk / Patch에서 왔습니다. Game concept courtesy of [김창준 (June Kim)](https://x.com/cjunekim).
