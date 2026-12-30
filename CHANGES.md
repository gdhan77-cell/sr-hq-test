# 변경 내역 — 시낭송대회 AI 지휘본부 v0.4 (2026-12-30) 동점 처리 규정

평균이 같은 참가자를 어떻게 놓을지 대회마다 고를 수 있어요. 지금 규정은 **기본안(편집 가능)이고, 정인성 회장 최종 확정 전**이에요. 이 단계에서는 GitHub push·배포를 하지 않았어요.

| 규정 (`tieRule`) | 평균이 같을 때 | 그래도 같을 때 |
|---|---|---|
| `"high"` 최고점 우선 — **기본안** | 최고점이 높은 순 | 동점 재심사·심사위원장 결정 대기 |
| `"trim"` 제외 평균 우선 | 최고·최저를 뺀 평균이 높은 순(위원 3인 이하는 전체 평균과 같음) | 동점 재심사·심사위원장 결정 대기 |
| `"none"` 자동 구분 없음 | 가르지 않음 | 곧바로 동점 재심사·심사위원장 결정 대기 |

- **참가번호로 자동 판정하던 기준을 없앴어요.** 끝까지 같은 사람은 참가번호 순으로 나열만 하고 `위원장 결정 대기`로 표시해요. 공동 순위는 그대로예요.
- **저장 필드**: `contests[id].tieRule`. 이 칸이 없는 옛 저장본은 손상 안내 없이 `"high"`로 채우고, 이상한 값은 `"high"`로 고친 뒤 `동점 규정`으로 알려요. 새 회차도 `"high"`로 시작해요. 저장 키 `sr.b1.v1`과 형식 버전 3은 그대로예요.
- **집계 탭**: 규정 버튼 3개와 설명, 확정 전 안내. 순위 목록·표·수상자 미리보기에 결정 대기 표시. 등급 경계에 걸리면 수상 밖으로 나열된 동점자 이름도 함께 보여요.
- **문서함·인쇄물**: 문서함에 규정 안내 카드, 집계표 하단과 순서지 심사 기준에 현재 규정과 확정 전 안내.
- **CSV**: 두 파일 모두 규정에 따른 순서. 결과표의 `동점` 칸에 `동점 3명 · 위원장 결정 대기`처럼 적어요.
- **SRCore**: `TIE_RULES tieRuleLabel tieRuleNote tieRuleShort` 추가, `rankRows(rows, awards, tieRule)`. 행에 `pos tiePending tieGroup gradePending`이 붙어요.
- **제외한 것**: 기획서의 핵심 배점(감정·표현) 우선 비교. 앱은 위원별 합계 점수만 저장하고 항목별 점수가 없어서 계산할 수 없어요.
- 아래 v0.3 기록 5-4의 ‘최고점 → 참가번호 순’은 이 규정으로 바뀌었어요.

---

# 변경 내역 — 시낭송대회 AI 지휘본부 v0.3 (2026-12-27)

이 문서는 감사·수정 단계의 기록이에요(이 단계에서는 GitHub push·배포를 하지 않았어요). 이어서 검토에서 3명 이하 집계 규칙을 기획서대로 고치고, 자동 시험을 다시 돌려 커밋·배포까지 마쳤어요. 정관·73개 업무·담당·시상 인원·예시 명단은 원본과 코드로 비교해 똑같은 것을 확인했어요.

> **검토 반영(2026-12-27)** — 심사위원이 **3명 이하**일 때는 최고·최저를 빼지 않고 전원 평균으로 계산하도록 고쳤어요(기획서 §10.2 · 원래 앱 규칙). 4명부터 최고·최저 각 1개를 빼요. `calcScore`, 순서지 집계 안내, 집계표 주석, 집계 탭 안내 문구, 테스트(`04-score`)를 함께 맞췄고 자동 시험 117/117 통과를 다시 확인했어요.

## 1. 찾은 문제와 고친 내용 (심각한 순)

### 심각 — 결과가 틀리거나 기록을 잃는 문제
| 문제 | 고친 내용 |
|---|---|
| 점수가 참가번호에 묶여, 명단에서 한 명을 지우거나 순서를 바꾸면 점수가 다른 사람에게 붙음 | 점수가 사람을 따라가고, 위원을 지우면 그 위원의 점수만 빠져요 |
| 저장 데이터가 깨지면 흰 화면이 되거나 말없이 초기화됨 | 이상한 칸만 고쳐서 열고, 원본을 보관한 뒤 안내해요 |
| 저장 공간이 부족해도 알리지 않음 | 화면 위에 안내와 백업 버튼이 나와요 |
| 참가자가 많으면 순서지·채점표·집계표가 한 쪽에서 잘림 | 쪽을 자동으로 나누고 쪽마다 머리글과 쪽 번호를 넣어요 |
| 예시 점수를 한 칸만 고쳐도 예시 표시가 사라져, 가짜 점수가 진짜처럼 보임 | 모두 지우기 전까지 예시 표시가 남아요 |

### 높음 — 잘못된 안내나 인쇄
- 끝난 대회의 준비 업무가 모두 ‘지남’으로 쏟아졌어요. 이제 정산·보관 업무만 ‘지남’으로 세고, 대회 전 미완료는 따로 모아요.
- 참가자만 실제로 바꾸면 심사위원·내빈 예시 이름이 경고 없이 인쇄됐어요. 이제 문서함에서 알려 줘요.
- 다른 장소에서 열어도 경기상상캠퍼스 교통 안내가 인쇄되던 것을 막았어요.
- 엑셀에서 붙여넣을 때 빈 칸이 있으면 열이 밀리던 것을 고쳤어요.
- 앱을 켜 둔 채 날이 바뀌면 D-day가 그대로이던 것을 고쳤어요.
- 직인·정관 첨부에 그림·문서가 아닌 값이 들어오면 버려요. 화면에 넣는 이름은 모두 안전하게 바꿔요.

### 보통
- 집계표의 열 너비가 한 칸 어긋나던 것, 인쇄 쪽 나눔 규칙, 조사 오류(“대회은”), 링크 복사 실패, 설정 입력 직후 버튼이 눌리지 않던 것, 날짜를 넣어도 ‘날짜 결정’이 끝나지 않던 것을 고쳤어요.
- 창을 닫으면 누르던 버튼으로 초점이 돌아와요. 글을 쓰던 창은 바깥이나 Esc로 닫히지 않아요.

## 2. 새 기능

- **새 회차 만들기**: 제16회·제6회·빈 틀을 본떠 만들고 시상 인원 3종 중에서 골라요. 새로 만든 대회만 지울 수 있어요.
- **심사집계 탭**: 빠른 입력과 표, 최고·최저 제외와 전체 평균, 만점 바꾸기, 미입력·동점·등급 경계 안내, 수상자 미리보기, CSV 2종.
- **명단 붙여넣기**: 미리보기, 중복·잘못된 줄 알림, 한 번 되돌리기.
- **초안 5종**: 키 없이 작동해요. 무료 키가 있으면 AI로 다듬을 수 있어요.
- **백업·복원, 글자 크게, 도움말·인수인계.**

## 3. SRCore API

`window.SRCore`는 화면과 저장소 없이 도는 계산 모음이에요. 코드의 `/* SRCORE:START */`와 `/* SRCORE:END */` 사이에 있어요.

| 묶음 | 이름 |
|---|---|
| 데이터 | `VERSION LS_KEY TASKS PHASES AIS AI_ORDER PEOPLE CONTESTS GRADE_ORDER GRADE_SHORT TABS ST CYCLE ROSTER_SEED CHARTER CHARTER_SUMMARY AWARD_TEMPLATES DRAFTS` |
| 공통 | `defaults clone own escHtml josa pad toNum safeFileName safeSeal safeCharterData` |
| 날짜 | `startOfDay parseDateISO isoDate addDays daysBetween ddayOf dueDateOf fmtDateKo timeAdd timeKo` |
| 저장 상태 | `normalizeState normalizeReport loadStateText exportBackup validateBackup` |
| 대회 | `contestMeta allContests currentContestId createContest deleteContest checkNameRound shortName` |
| 집계 | `parseScore calcScore buildScoreRows rankRows tieText renumberWithScores dropJudgeColumn hasScores` |
| CSV·명단 | `csvCell scoresCSV awardsCSV parseRosterText exampleGroups` |
| 문서·초안 | `programSchedule draftTemplate draftPrompt maskPeople unmaskPeople` |
| AI | `AI_MODELS AI_RETIRED AI_UPGRADE AI_POOL_KEY AI_NAMES migrateModel parseAIPool buildAIRequest parseAIReply extractTextOf classifyAIError redactKey createAIClient aiBadge` |

## 4. 저장 형식 v2 → v3

저장 키 `sr.b1.v1`과 `sr.b1.onboarded`는 그대로예요. 예전 체크·명단·점수·설정은 그대로 남고, 아래 칸만 기본값으로 채워져요.

| 새 칸 | 기본값 |
|---|---|
| `contests[id].scoreMode` / `scoreMax` | `"trim"` / `100` |
| `contests[id].meta` | 새로 만든 대회에만 있음 |
| `ui.fontScale` / `scoreView` / `scoreJudge` | `"normal"` / `"quick"` / `0` |

추가 저장 키는 `sr.b1.v1.broken`(손상 원본), `sr.b1.v1.broken.at`(보관 시각), `sr.b1.prev`(되돌리기용)예요.

## 5. 요청과 다르게 했거나 직접 정한 것

1. **OpenRouter `X-Title`**: HTTP 헤더에 한글을 그대로 넣으면 브라우저가 요청을 막아요. 그래서 주소 표기(`%EC…`)로 바꿔 보내요.
2. **`claude-sonnet-5-5`**: 저장된 값은 5-6으로 올려 부르고, 5-6이 없을 때만 5-5를 써요.
3. **Claude는 유료**라서 ‘무료만’으로 설정한 사람에게는 부르지 않아요.
4. **동점 처리**: 기획서(PRD)는 감정·표현 점수가 먼저지만, 이번 지시대로 최고점 → 참가번호 순으로 했어요.
5. **위원이 3명 이하**이면 최고·최저를 빼지 않고 전원 평균으로 계산해요(기획서 §10.2 · 원래 앱과 같은 규칙). 4명부터 최고·최저를 하나씩 빼요.
6. 집계표에 심사위원장 서명란을 넣었어요.

## 6. 남은 제약과 확인할 것

- 실제 API 키로는 AI를 불러 보지 못했어요. 가짜 응답으로만 확인했어요.
- 실제 아이폰·안드로이드 기기와 실제 프린터로는 확인하지 못했어요. 데스크톱용 크롬의 화면 크기를 바꾸고 PDF로 인쇄해 확인했어요.
- 담당자 연락처와 회신 상태는 모든 대회가 함께 써요. 새 회차를 시작하면 회신 상태를 다시 확인해 주세요.
- 기기끼리 자동으로 맞춰지지 않아요. 두 대에서 따로 입력하면 합칠 수 없으니 집계는 한 대에서 해 주세요.
- 긴 작품명이 많으면 인쇄 쪽 수가 넉넉하게 잡혀 아래쪽이 비어 보일 수 있어요. 잘리지는 않아요.
