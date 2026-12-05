# 칩 B3 · 오렌지 실

목록 화면의 탭 줄(All · Women · Men · Filter)과 필터 패널 칩을 한 결로 맞춘다. 켜짐은 오렌지 실(#C2551A) 하나로만 표시한다.

- 탭 아래 기준선이 오렌지 실이 된다. 켜진 탭은 그 실을 끊고 서류철 탭처럼 열리고, 테두리와 글자가 오렌지가 된다.
- Filter의 검정 상자를 없애고 다른 탭과 같은 실선 상자로 바꾼다. 패널이 열렸거나 조건이 걸리면 테두리만 오렌지가 되고, 건수 숫자도 오렌지다.
- 필터 칩은 각진 실선 상자가 된다. 켜지면 테두리와 글자, 건수가 오렌지다.
- 미끄러지는 회색 면(`.bv-gt-ind`)은 색만 지운다. 요소와 움직임 코드는 그대로 둔다.
- PC의 꺼진 탭 글자를 모바일과 같은 #6F675C로 맞춘다. 기존 #8B877E는 10.5px에서 대비가 3.6:1이었다.

시안 비교 페이지: https://claude.ai/artifact/XS3oqVFzQtAgGPEmUgUVYF

## 넣는 곳

지금 검정 Filter와 회색 채움은 `bv_gender.js`가 칠하는 색이 아니다. 카페24 스킨의 **사용자 CSS**(모노톤 층, 2026-11)가 그 위에 덮어쓴 색이다. 그래서 고칠 곳도 거기다.

두 스킨 모두 **`css/bv_loader.css`**(밑줄 있음)에 들어 있다. 2026-12-05에 실사이트 파일을 받아 확인했다.

| 스킨 | 파일 | 바꿀 줄 | 완성본 |
| --- | --- | --- | --- |
| PC (skin4) | `css/bv_loader.css` | 136~146 | `skin/pc/bv_loader.css` |
| 모바일 (mobile6) | `css/bv_loader.css` | 124~134 | `skin/mobile/bv_loader.css` |

1. 카페24 관리자 → 디자인 → **PC 스킨(skin4)** 편집 → `css/bv_loader.css`를 연다.
2. 주석 `/* 성별 칩·필터·검색 트레이(bv_gender.js 번들, …) */` 바로 아래 11줄이 바꿀 블록이다. `html .bv-ft{border-bottom-color:#E6E6E3}`부터 `html.bv-gt-page body .bv-gt a[data-ft].act{…}`까지이고, 정확한 11줄은 `chip_b3.css` 머리 주석의 "바꾸기 전"에 있다.
3. 그 11줄을 `chip_b3.css`의 규칙으로 바꾼다. 머리 주석은 빼도 된다. 완성본(`skin/pc/bv_loader.css`)을 파일 전체에 붙여 넣어도 결과는 같다.
4. **모바일 스킨(mobile6)**의 `css/bv_loader.css`도 똑같이 한다. 완성본은 `skin/mobile/bv_loader.css`이다.

블록은 `@supports selector(:has(*)){ … }` 안에 있다. 그 자리에서 줄만 바꾸면 감싸는 규칙 안에 그대로 남는다.

**파일 전체를 바꾸기 전에** 그 사이 누가 이 파일을 고쳤는지 확인한다. 아래 두 줄이 아무것도 출력하지 않으면 12-05 원본(`skin/*/bv_loader.before.css`)과 같으니 전체를 바꿔도 된다. 다르면 전체 교체는 그 수정을 지우므로 11줄만 바꾼다.

```bash
curl -s https://www.bonovista.com/css/bv_loader.css | cmp - skin/pc/bv_loader.before.css
```

```bash
curl -s https://m.bonovista.com/css/bv_loader.css | cmp - skin/mobile/bv_loader.before.css
```

새 블록은 `BV-CHIPB3 START` / `BV-CHIPB3 END` 주석으로 감싸 두어 나중에 찾기 쉽다. 선택자 강도(`html.bv-gt-page body …`)가 예전 줄과 같아서, `bv_gender.js`가 넣는 `bv-gt-fix`·`bv-ft-style`보다 순서와 상관없이 이긴다. 검색 트레이(`.bv-sqt`)의 칩도 같은 모양을 따라간다.

## 확인

```bash
node test_chip_b3.js [저장 폴더]
```

카페24에 붙여 넣은 뒤에는 `--live`를 붙여 실제 사이트를 그대로 확인한다. 바꿔 끼우지 않으므로, 아직 반영 전이면 FAIL이 나온다.

```bash
node test_chip_b3.js --live
```

실사이트를 열고, 사용자 CSS 응답에서 "바꾸기 전" 블록을 `chip_b3.css`로 바꿔 끼운 다음 모바일과 PC에서 각각 20개 항목을 확인한다. 카페24에 올렸을 때와 같은 순서와 선택자 강도로 재현된다. 필터 패널은 실제로 열어서 Size 세 번째(M)와 Material 첫 번째(울)를 눌러 둔다. 색인 서버를 못 받는 환경이면 같은 마크업의 패널을 붙인다. `before-*.png`·`after-*.png` 스크린샷을 남긴다(기본 `./shots`).

2026-12-04 실행 결과: 모바일 20/20, PC 20/20 통과.

2026-12-05 실사이트 반영: PC 10:56, 모바일 10:57(KST)에 두 스킨의 `css/bv_loader.css`를 완성본으로 저장했다. 저장 직후 두 파일이 완성본과 똑같은 것을 확인했고, `--live` 확인에서 모바일 19/19, PC 19/19 통과했다. 모바일 목록 페이지는 카페24 페이지 캐시(5분) 때문에 저장 뒤 몇 분 동안 옛 묶음 CSS를 불러왔다. 다음에 고칠 때도 저장하고 5분쯤 지나서 확인한다.

## 색 바꾸기 · 되돌리기

- 실 색을 바꾸려면 `chip_b3.css`의 `#C2551A`를 모두 바꾼다. 흰 바탕에서 글자로도 쓰이므로 대비 4.5:1 이상인 색을 고른다. 예: 번트 오렌지 #B84E16은 5.1:1이다.
- 되돌리려면 `BV-CHIPB3 START`~`END` 사이를 `chip_b3.css` 머리 주석의 "바꾸기 전" 11줄로 다시 바꾸면 된다. 파일을 통째로 되돌릴 때는 `skin/*/bv_loader.before.css`를 쓴다.

## 남는 것

`bv_gender.js`(`filter_ui.dev.js`) 안의 옛 색은 그대로 남는다. 올리브 Filter #56614E와 세이지 #D9DDD0이다. 화면에는 이 블록이 이겨서 보이지 않지만, 나중에 원본을 정리할 때 맞추면 덮어쓰기 층이 하나 준다.
