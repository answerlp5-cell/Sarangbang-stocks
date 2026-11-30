# 사랑방 종목 기록장

네이버 카페 **멤버십라운지**(clubId `30005705`) 사랑방 게시글 댓글에 오른 종목과 그 시각의 주가를 날짜별로 남기는 개인용 모바일 웹앱(PWA)입니다.

- 앱: `index.html` (아이폰 사파리 · 홈 화면 추가 지원)
- 데이터: `data.json` (정기 감시 작업이 새 기록을 추가해 push하면 자동 반영)
- 오프라인: `sw.js` (`sarangbang-stocks-v2`, 네트워크 우선 · `data.json`은 항상 `no-store`)
- 아이콘: `icon.svg`, `icon-180.png`, `icon-192.png`, `icon-512.png`
- 검색 엔진 노출 차단: `<meta name="robots" content="noindex, nofollow">`
- 미리보기: `preview.png`, `preview-opportunity.png` (390×844 모바일 화면)

## 추가매수 기회 탭

- `전체 기록` / `추가매수 기회` 두 탭으로 나누어 봅니다.
- 추가매수 기회 = `(latestPrice - priceAtComment) / priceAtComment * 100 <= -5`인 기록.
- 같은 종목코드에 `네상지`·`ㄴㅅㅈ`·`전량매도`가 적힌 **마지막** 기록 시각을 청산 기준점으로 보고, 그 시각 이전(포함) 기록은 기회에서 제외합니다. `전체 기록` 탭에서는 계속 보이며 `네상지·전량매도` 배지로 구분합니다.
- 정렬은 `하락률순`(기본) / `최신순` 전환.

## 로컬 미리보기

```bash
cd sarangbang-stocks
python3 -m http.server 8080
# http://localhost:8080
```

## data.json 스키마

```json
{
  "version": 1,
  "source": { "cafeId": "30005705", "cafeName": "멤버십라운지", "board": "사랑방" },
  "updatedAt": "2026-11-30T14:33:00+09:00",
  "records": [
    {
      "date": "2026-11-30",
      "time": "13:06",
      "articleId": 6838,
      "name": "영광와이케이엠씨",
      "code": "345290",
      "market": "KOSDAQ",
      "comment": "바쁜 직장인은 영광와이케이엠씨 조금씩 모아가기",
      "priceAtComment": 6970,
      "latestPrice": 7110,
      "latestCheckedAt": "14:31",
      "priceBasis": ""
    }
  ]
}
```

| 필드 | 필수 | 설명 |
| --- | --- | --- |
| `date` | O | 댓글 작성일 `YYYY-MM-DD` (한국 시간) |
| `time` | O | 댓글 작성 시각 `HH:MM` (한국 시간) |
| `articleId` | O | 사랑방 게시글 번호 → 원문 링크 `https://m.cafe.naver.com/ca-fe/web/cafes/30005705/articles/{articleId}` |
| `name` | O | 종목명 (줄임말은 정식 명칭으로) |
| `code` | O | 종목코드 6자리 → 네이버 증권 링크 `https://m.stock.naver.com/domestic/stock/{code}/total` |
| `market` | O | `KOSPI` 또는 `KOSDAQ` |
| `comment` | O | 댓글 원문 (줄임말 그대로) |
| `priceAtComment` | O | 댓글 시각의 1분봉 체결가(숫자, 원) |
| `latestPrice` | O | 확인 시점 현재가(숫자, 원) |
| `latestCheckedAt` | – | 현재가를 확인한 시각 `HH:MM` |
| `priceBasis` | – | 분봉에 없는 시각 등 기준을 밝혀야 할 때 (예: `장 마감 후 · 전일 종가 기준`) |

### 새 기록 추가 규칙

1. `records` 배열 **끝에** 새 객체를 추가합니다. 앱이 날짜·시각 기준 최신순으로 정렬해 보여줍니다.
2. `updatedAt`을 현재 한국 시간(ISO 8601, `+09:00`)으로 갱신합니다.
3. 같은 댓글을 두 번 넣지 않도록 `date + time + name`으로 중복을 확인합니다.
4. JSON은 UTF-8, 2칸 들여쓰기. 추가 후 `python3 -m json.tool data.json`으로 유효성을 확인합니다.
5. `index.html`·`sw.js`를 고쳐 새로 배포할 때는 `sw.js`의 `CACHE_NAME` 버전을 올립니다(`-v2` …).

## GitHub Pages

저장소 `answerlp5-cell/Sarangbang-stocks`의 `main` 브랜치 루트를 그대로 배포합니다. 모든 경로가 상대경로라 `https://answerlp5-cell.github.io/Sarangbang-stocks/` 하위 경로에서 동작합니다.

> 이 기록장은 개인 메모입니다. 최근 확인가는 기록 시점의 시세이며 실시간 시세가 아니고, 투자 권유가 아닙니다.
