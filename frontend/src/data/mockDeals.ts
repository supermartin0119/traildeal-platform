export interface DealItem {
  id: string;
  /** DB external_id (구매대행 신청에 함께 기록) */
  externalId?: string;
  styCode: string;
  /** DB의 model_name_kr. MODEL_FIT_DB에 없는 모델의 표시 이름으로 사용 */
  modelNameKr?: string;
  title: string;
  condition: "NEW" | "USED";
  platform: string;
  originCountry: "US" | "OTHER" | "KR";
  priceForeign?: number;
  localShipping?: number;
  priceKrwDirect?: number;
  size: string;
  color: string;
  postedAt: string;
  url: string;
  imageUrl: string | null;
  tag?: string;
  /** eBay 판매자 긍정 평가 % / 평가 수 (없으면 미표시) */
  sellerFeedbackPct?: number;
  sellerFeedbackScore?: number;
}

export const INITIAL_DEALS: DealItem[] = [
  {
    id: "deal-1",
    styCode: "23056",
    title: "Men's Classic Retro-X Fleece Jacket - Natural / Forge Grey",
    condition: "NEW",
    platform: "Backcountry (US)",
    originCountry: "US",
    priceForeign: 179.00,
    localShipping: 0,
    size: "M",
    color: "내추럴 (Natural)",
    postedAt: "12분 전",
    url: "https://www.backcountry.com",
    imageUrl: "https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?auto=format&fit=crop&w=800&q=80",
    tag: "시즌오프 30% 세일"
  },
  {
    id: "deal-2",
    styCode: "85240",
    title: "Men's Torrentshell 3L Rain Jacket - Black",
    condition: "NEW",
    platform: "REI Co-op (US)",
    originCountry: "US",
    priceForeign: 124.93,
    localShipping: 0,
    size: "L",
    color: "블랙 (Black)",
    postedAt: "28분 전",
    url: "https://www.rei.com",
    imageUrl: "https://images.unsplash.com/photo-1544923246-77307dd654cb?auto=format&fit=crop&w=800&q=80",
    tag: "관부가세 면제 핫딜"
  },
  {
    id: "deal-3",
    styCode: "23056",
    title: "파타고니아 클래식 레트로X 자켓 펠리칸 S급 (실착 3회)",
    condition: "USED",
    platform: "번개장터",
    originCountry: "KR",
    priceKrwDirect: 165000,
    size: "S",
    color: "펠리칸 (Pelican)",
    postedAt: "41분 전",
    url: "https://m.bunjang.co.kr",
    imageUrl: "https://images.unsplash.com/photo-1611312449408-fcece27cdbb7?auto=format&fit=crop&w=800&q=80",
    tag: "국내 시세 대비 -25%"
  },
  {
    id: "deal-4",
    styCode: "84674",
    title: "Men's Down Sweater Jacket - Obsidian Plum",
    condition: "NEW",
    platform: "END. Clothing (UK)",
    originCountry: "OTHER",
    priceForeign: 215.00,
    localShipping: 15.00,
    size: "M",
    color: "옵시디언 플럼",
    postedAt: "1시간 전",
    url: "https://www.endclothing.com",
    imageUrl: "https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=800&q=80",
    tag: "영국 편집샵 단독가"
  },
  {
    id: "deal-5",
    styCode: "25450",
    title: "パタゴニア シンチラ スナップT プルオーバー 오트밀 헤더 M",
    condition: "USED",
    platform: "일본 메루카리 (대행)",
    originCountry: "OTHER",
    priceForeign: 78.00,
    localShipping: 0,
    size: "M",
    color: "오트밀 헤더",
    postedAt: "1시간 전",
    url: "https://jp.mercari.com",
    imageUrl: null,
    tag: "일본 빈티지 S급"
  },
  {
    id: "deal-6",
    styCode: "25450",
    title: "Men's Lightweight Synchilla Snap-T Fleece Pullover - Nickel",
    condition: "NEW",
    platform: "evo (US)",
    originCountry: "US",
    priceForeign: 96.99,
    localShipping: 0,
    size: "S",
    color: "니켈 그레이",
    postedAt: "2시간 전",
    url: "https://www.evo.com",
    imageUrl: "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=800&q=80",
    tag: "역대 최저가 갱신"
  }
];
