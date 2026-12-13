"""링크 공유 미리보기 이미지(1200x630) 생성 → public/og/<slug>.png, public/og/default.png

브랜드를 추가하면 BRANDS 에 한 줄 넣고 다시 실행:  python scripts/og_images.py
글꼴: Noto Sans KR (SIL OFL). Windows 기본 경로, 없으면 NOTO_KR 환경변수로 지정.
브랜드 로고는 넣지 않는다 (상표). 매물 수·가격처럼 금방 바뀌는 값도 넣지 않는다.
"""
import os
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

FONT = os.getenv("NOTO_KR", "C:/Windows/Fonts/NotoSansKR-VF.ttf")
OUT = Path(__file__).resolve().parent.parent / "public" / "og"
W, H = 1200, 630
BG, FG, SUB, LINE = (28, 25, 23), (250, 250, 249), (168, 162, 158), (68, 64, 60)  # stone-900/50/400/700

# (slug, 한글 이름, 한 줄 설명) — src/data/brands/*.ts 의 nameKr·tabCaption 과 맞춘다
BRANDS = [
    ("patagonia", "파타고니아", "의류 · 새 제품·중고"),
    ("ralph-lauren", "랄프로렌", "의류 · 평판 좋은 판매자만"),
    ("lululemon", "룰루레몬", "의류 · 평판 좋은 판매자만"),
    ("new-balance", "뉴발란스", "운동화 · eBay 정품 보증 새 제품"),
    ("salomon", "살로몬", "운동화 · eBay 정품 보증 새 제품"),
]


def font(size, weight):
    f = ImageFont.truetype(FONT, size)
    try:
        f.set_variation_by_axes([weight])
    except Exception:
        pass
    return f


def card(title, subtitle, caption):
    im = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(im)
    d.text((80, 70), "TrailDeal", font=font(40, 700), fill=FG)
    d.text((80, 200), title, font=font(92, 800), fill=FG)
    d.text((80, 330), subtitle, font=font(46, 500), fill=FG)
    d.line((80, 440, W - 80, 440), fill=LINE, width=2)
    d.text((80, 470), caption, font=font(34, 400), fill=SUB)
    d.text((80, 530), "gotraildeal.com", font=font(30, 500), fill=SUB)
    return im


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for slug, name, cap in BRANDS:
        card(f"{name} 해외직구", "관부가세·배송비 포함 최종가 비교", f"국내 정가보다 싼 매물만 · {cap}").save(OUT / f"{slug}.png", optimize=True)
    card("아웃도어 해외직구", "관부가세·배송비 포함 최종가 비교",
         " · ".join(n for _, n, _ in BRANDS)).save(OUT / "default.png", optimize=True)
    print("저장:", sorted(p.name for p in OUT.glob("*.png")))


if __name__ == "__main__":
    main()
