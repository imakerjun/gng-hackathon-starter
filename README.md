# 패치룸 (Patch Room) - GNG Walk & Talk 해커톤

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/imakerjun/gng-hackathon-starter)

> **패치룸**은 3~5명이 각자 다른 밀봉 단서를 모아 깨진 브리핑을 복원하는 협업 게임입니다.
> Walk & Talk 도구(용어사전, Walk, Talk, Patch)를 전략적으로 사용해 20분 안에 브리핑을 복원하세요.

## 게임 방법

### 준비
1. 한 기기에서 `/`를 엽니다 (모바일 권장)
2. 참가자 이름을 입력합니다 (1~5명)
3. 게임을 시작하면 단서가 자동으로 분배됩니다

### 게임 진행
- **제한 시간**: 20분
- **목표**: 깨진 브리핑의 모든 줄을 정확하게 복원
- **규칙**: 자기 단서는 다른 사람에게 보여주지 마세요

### 사용 가능한 도구

#### 📚 용어사전
- 전문 용어의 뜻을 찾아봅니다
- 소요 시간: 15초
- 일부 단서는 용어를 찾아야 읽을 수 있습니다

#### 🚶 Walk
- 두 사람이 단서 카드를 하나씩 교환합니다
- 시간: 90초
- 쿨다운: 60초
- 직접 만나서 카드를 교환하세요

#### 💬 Talk
- 짧은 메시지를 공개 게시판에 씁니다
- 최대 길이: 24자
- 쿨다운: 30초

#### 🔧 Patch
- 브리핑의 한 줄을 수정합니다
- 잘못된 패치도 기록되지만 게임은 계속됩니다
- 모든 줄이 정확해지면 승리!

## 왜 이 게임인가?

이 게임은 해커톤 심사 기준 5가지를 충족하도록 설계되었습니다:

1. **도구 숙련도 (5점)**: Walk, Talk, 용어사전, Patch를 실제로 사용해야만 해결 가능
2. **자연스러운 병목 (5점)**: 시간과 쿨다운 제약으로 역할 분담이 자연스럽게 발생
3. **협업 패턴 분석 (5점)**: 게임 후 타임라인으로 도구 사용 패턴과 병목 지점 확인 가능
4. **쉬운 온보딩 (5점)**: 4단계 가이드로 5분 안에 게임 이해 가능
5. **병렬 플레이 (5점)**: 방마다 독립 세션, 정보 유출 불가능

## 해커톤 운영 계획 (30명, 2개 방)

### 방별 설정
- 각 방에서 3~5명씩 팀 구성
- 팀마다 한 기기에서 게임 진행
- 방 1: 3팀 (5명, 5명, 5명)
- 방 2: 3팀 (5명, 5명, 5명)

### 비상 대응
- 기기 부족 시: 종이로 단서 카드를 나눠주고 한 기기로 도구만 사용
- 네트워크 문제 시: 로컬 실행 (빌드 불필요)

## 내 저장소 만들기

1. GitHub 저장소 상단의 **Use this template → Create a new repository**를 누른다.
2. 저장소 이름과 공개 범위를 선택해 생성한다.
3. 새로 만든 자기 저장소를 clone한다.

starter 자체에 변경을 제안하려는 경우에만 fork한다.

## 배포 및 실행

### 로컬 실행 (권장)

Node.js 22+, pnpm 11+가 필요합니다.

```bash
# 저장소 복제
git clone https://github.com/<내-계정>/<내-저장소>.git
cd <내-저장소>

# 의존성 설치
pnpm install --frozen-lockfile

# 개발 서버 실행
pnpm dev
```

브라우저에서 `http://localhost:5173`을 열면 게임을 바로 시작할 수 있습니다.

### Cloudflare 배포 (선택)

무료 Cloudflare 계정이 필요합니다.

```bash
# 타입체크 및 빌드
pnpm check

# Cloudflare 로그인
pnpm exec wrangler login

# 배포
pnpm deploy

# 배포 확인
pnpm smoke -- https://내-배포-주소.workers.dev
```

### 모바일에서 테스트

로컬 네트워크에서 모바일 테스트:

```bash
pnpm dev
# 같은 WiFi의 모바일에서 http://<내-PC-IP>:5173 접속
```

## 게임 구조

```text
games/patch-room/         패치룸 게임
  src/
    domain.ts            게임 로직과 상태 관리
    PatchRoom.tsx        React UI 컴포넌트
    styles.css           모바일 최적화 스타일
    
packages/simulation-kit  게임 manifest 인터페이스
packages/ui-foundation   공통 CSS 토큰과 컴포넌트
```

## 개발 가이드

### 게임 규칙 수정

`games/patch-room/src/domain.ts`에서:
- `GLOSSARY_DATA`: 용어사전 내용
- `SCENARIO_CLUES`: 단서 카드
- `BROKEN_BRIEFING`: 초기 깨진 브리핑
- `CORRECT_BRIEFING`: 정답 브리핑
- `CORRECT_PATCHES`: 정답 패치 목록

### UI 수정

`games/patch-room/src/PatchRoom.tsx`에서:
- 온보딩 단계 내용
- 도구 UI
- 디브리프 질문

### 스타일 수정

`games/patch-room/src/styles.css`에서:
- 모바일 최적화 레이아웃
- 터치 타겟 크기
- 색상 및 간격

### 시간 조정

`domain.ts`의 상수:
- `GLOSSARY_LOOKUP_DURATION`: 용어사전 조회 시간 (기본 15초)
- `WALK_DURATION`: Walk 교환 시간 (기본 90초)
- `WALK_COOLDOWN`: Walk 재사용 대기 (기본 60초)
- `TALK_COOLDOWN`: Talk 재사용 대기 (기본 30초)
- `TALK_MAX_LENGTH`: Talk 최대 글자 수 (기본 24자)
- `gameDurationMs`: 게임 제한 시간 (기본 20분)

## 테스트

```bash
# 타입 체크
pnpm typecheck

# 전체 검사
pnpm check

# 브라우저 테스트
pnpm exec playwright install chromium
pnpm test:browser
```

## 라이선스

코드는 [MIT License](./LICENSE)로 제공됩니다.
