import type { GameManifest } from "@experiential/simulation-kit";

export const dutyManifest = {
  id: "duty-desk",
  schemaVersion: 1,
  title: "당직실",
  summary: "퇴근한 전문가의 머릿속을 CTA 질문 순서로만 열어, 12분 안에 관제 시스템을 복구한다.",
  experientialIntent: "질문이 서툴면 전문성이 안 나온다. 「뭘 눌러요?」는 얇은 답을 주고, 덩어리→선택→검색 순서가 농축된 답을 연다. 플레이 후 질문 순서를 기록으로 되돌아본다.",
  participantRange: { min: 1, max: 5 },
  expectedMinutes: 20,
  selfGuidedInstructions: [
    "3~4명이 각자 휴대전화로 같은 방 코드에 들어갑니다. 자기 화면만 봅니다.",
    "현장은 버튼을 누르고, 질문은 퇴근한 전문가에게 CTA로 묻습니다. 3번째부터도 질문입니다.",
    "「뭘 눌러요?」보다 덩어리→선택→검색→생성 순서 질문이 먹힙니다.",
    "답을 소리 내어 전합니다. 행동은 다른 사람이 확인해야 실행됩니다.",
    "12분. 시스템이 0이 되면 실패, 복구 순서를 마치면 성공입니다. 끝나고 질문 순서를 함께 읽습니다.",
  ],
  finalePlan: {
    participantCount: 30,
    roomCount: 2,
    topology: "방마다 독립된 당직 3~5인조를 여러 개 병렬로 둔다. 조 사이 통신은 없다.",
    participantRoles: ["현장", "질문"],
    setupInstructions: [
      "조마다 방 만들기 한 명이 코드를 크게 보여 준다.",
      "나머지 휴대전화로 코드 입장. 첫 사람은 현장, 나머지는 질문이다.",
      "자기 화면만 보라는 한 줄을 읽고 시작한다.",
      "12분이 끝나면 디브리핑 세 질문을 조별로 2분 말한 뒤, 방 전체와 한 가지를 공유한다.",
    ],
    contingency: "휴대전화가 부족하면 혼자 연습으로 현장·질문을 탭으로 바꿔가며 한 기기로 시연하고, 옆 조와 질문 기록을 비교한다.",
  },
} satisfies GameManifest;
