#!/usr/bin/env python3
"""검색 화면 성별 칩(All/Women/Men) 깜빡임 수정 — bv_gender.js(또는 그 원본 템플릿)에 적용한다.

증상(2026-12-12 태진 영상, 20fps 대조): 검색 화면에서 Men 을 누르면 Men 이 켜졌다가 약 0.2초 뒤 All 이 켜지고,
  0.6초쯤 뒤 다시 Men 으로 돌아온다. 이미 켜진 칩을 다시 눌러도 같은 깜빡임이 난다.

원인: 스킨 맨 끝의 BV-GENDERTAB v1 블록은 cate_no 가 없으면 24(New)로 보고(+qp("cate_no")||24) New 경로를 탄다.
  검색 화면에선 bv_gender.js 칩이 먼저 서 있어 v1 은 클릭 처리기를 못 붙이지만, 문서 전체 MutationObserver 는 남는다.
  칩을 눌러 목록·건수가 바뀌면(DOM 변화) 120ms 뒤 v1 이 진입 때 기억한 g=(보통 all)로 칩 className 을 되칠하고,
  bv_gender.js 의 자가 복구(700ms 주기 setInterval)가 돌려놓을 때까지 All 이 보인다.
  New 화면은 2026-09-10 부터 head 의 가짜 menuCategory 로 v1 을 물러나게 하는데, 검색 화면에는 그 문이 빠져 있었다.

수정: 가짜 menuCategory 를 검색 화면(/product/search)에도 둔다 → v1 은 첫 분기에서 return(감시자도 안 붙는다).
  검색 화면 칩·거르기·건수는 원래부터 bv_gender.js 가 맡고 있어 v1 이 하던 일은 없다(되칠하기와 옛 기억 건수 덮어쓰기뿐).
  bv_gender.js 가 못 뜨면 가짜도 안 생기므로 v1 은 예전처럼 돈다(폴백 유지).

사용: python3 apply_fix.py <bv_gender.js 또는 칩 코드가 든 원본 파일>
기준본: 2026-12-08 라이브 bv_gender.js (153행 가짜 menuCategory 블록). 기준 문자열이 없으면 멈춘다.
"""
import sys

p = sys.argv[1] if len(sys.argv) > 1 else "bv_gender.js"
s = open(p, encoding="utf-8").read()

if "var __srch = /\\/product\\/search/" in s:
    sys.exit("이미 적용됨: " + p)

old = """      if(__cate === 24 && !document.querySelector("ul.menuCategory[data-bv]")){
"""
new = """      /* 검색 화면도 같은 문을 닫는다(2026-12-12 태진 영상 "성별 칩 이동 시 깜빡임"). v1 은 cate_no 가 없으면 24 로 보고 New 경로를 탄다 —
         우리 칩이 먼저 서 있어 클릭은 못 받지만, 문서 전체 감시자로 DOM 이 바뀔 때마다(목록 거르기·건수) 진입 때 기억한 g= 로 칩을 되칠했다.
         아래 자가 복구(0.7초 주기)가 돌려놓기 전까지 누른 칩 → All → 누른 칩으로 0.2~0.7초 깜빡였다. */
      var __srch = /\\/product\\/search/.test(location.pathname);
      if((__cate === 24 || __srch) && !document.querySelector("ul.menuCategory[data-bv]")){
"""

n = s.count(old)
if n != 1:
    sys.exit("기준 문자열 %d곳 (1곳이어야 함) — 기준본과 달라졌다:\n%s" % (n, old))
s = s.replace(old, new)

open(p, "w", encoding="utf-8").write(s)
print("적용:", p)
