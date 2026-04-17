export type PhraseCategory =
  | 'basic'
  | 'cafe'
  | 'restaurant'
  | 'transport'
  | 'shopping'
  | 'hotel'
  | 'emergency';

export interface Phrase {
  jp: string;
  ro: string;
  ko: string;
  category: PhraseCategory;
}

export interface CategoryMeta {
  id: PhraseCategory;
  label: string;
}

export const CATEGORY_ORDER: CategoryMeta[] = [
  { id: 'basic', label: '기본 인사' },
  { id: 'cafe', label: '카페·커피' },
  { id: 'restaurant', label: '음식점' },
  { id: 'transport', label: '교통' },
  { id: 'shopping', label: '쇼핑' },
  { id: 'hotel', label: '숙박' },
  { id: 'emergency', label: '긴급·부탁' },
];

export const PHRASES: Phrase[] = [
  // 기본 인사 (9)
  { jp: 'おはようございます', ro: 'Ohayō gozaimasu', ko: '안녕하세요 (아침)', category: 'basic' },
  { jp: 'こんにちは', ro: 'Konnichiwa', ko: '안녕하세요 (낮)', category: 'basic' },
  { jp: 'こんばんは', ro: 'Konbanwa', ko: '안녕하세요 (저녁)', category: 'basic' },
  { jp: 'ありがとうございます', ro: 'Arigatō gozaimasu', ko: '감사합니다', category: 'basic' },
  { jp: 'すみません', ro: 'Sumimasen', ko: '죄송합니다 / 실례합니다', category: 'basic' },
  { jp: 'はじめまして', ro: 'Hajimemashite', ko: '처음 뵙겠습니다', category: 'basic' },
  { jp: 'よろしくお願いします', ro: 'Yoroshiku onegaishimasu', ko: '잘 부탁드립니다', category: 'basic' },
  { jp: 'さようなら', ro: 'Sayōnara', ko: '안녕히 가세요', category: 'basic' },
  { jp: 'はい / いいえ', ro: 'Hai / Iie', ko: '네 / 아니요', category: 'basic' },

  // 카페·커피 (9)
  { jp: 'ホットでお願いします', ro: 'Hotto de onegaishimasu', ko: '뜨겁게 주세요', category: 'cafe' },
  { jp: 'アイスでお願いします', ro: 'Aisu de onegaishimasu', ko: '차갑게 주세요', category: 'cafe' },
  { jp: '豆を挽いてもらえますか', ro: 'Mame o hiite moraemasu ka', ko: '원두를 갈아 주실 수 있나요?', category: 'cafe' },
  { jp: 'このコーヒーの産地はどこですか', ro: 'Kono kōhī no sanchi wa doko desu ka', ko: '이 커피의 산지는 어디인가요?', category: 'cafe' },
  { jp: '浅煎りはありますか', ro: 'Asa-iri wa arimasu ka', ko: '약배전 있나요?', category: 'cafe' },
  { jp: '深煎りはありますか', ro: 'Fuka-iri wa arimasu ka', ko: '강배전 있나요?', category: 'cafe' },
  { jp: 'おすすめの豆を教えてください', ro: 'Osusume no mame o oshiete kudasai', ko: '추천 원두를 알려주세요', category: 'cafe' },
  { jp: 'ハンドドリップでお願いします', ro: 'Hando dorippu de onegaishimasu', ko: '핸드드립으로 부탁드립니다', category: 'cafe' },
  { jp: 'テイクアウトでお願いします', ro: 'Teikuauto de onegaishimasu', ko: '포장해 주세요', category: 'cafe' },

  // 음식점 (9)
  { jp: 'メニューをお願いします', ro: 'Menyū o onegaishimasu', ko: '메뉴 주세요', category: 'restaurant' },
  { jp: 'これをください', ro: 'Kore o kudasai', ko: '이걸로 주세요', category: 'restaurant' },
  { jp: 'おすすめは何ですか', ro: 'Osusume wa nan desu ka', ko: '추천은 무엇인가요?', category: 'restaurant' },
  { jp: 'お会計お願いします', ro: 'Okaikei onegaishimasu', ko: '계산해 주세요', category: 'restaurant' },
  { jp: '美味しいです', ro: 'Oishii desu', ko: '맛있어요', category: 'restaurant' },
  { jp: '辛くしないでください', ro: 'Karaku shinai de kudasai', ko: '맵지 않게 해주세요', category: 'restaurant' },
  { jp: 'アレルギーがあります', ro: 'Arerugī ga arimasu', ko: '알레르기가 있어요', category: 'restaurant' },
  { jp: '水をください', ro: 'Mizu o kudasai', ko: '물 주세요', category: 'restaurant' },
  { jp: '席はありますか', ro: 'Seki wa arimasu ka', ko: '자리 있나요?', category: 'restaurant' },

  // 교통 (8)
  { jp: '駅はどこですか', ro: 'Eki wa doko desu ka', ko: '역은 어디인가요?', category: 'transport' },
  { jp: '切符売り場はどこですか', ro: 'Kippu uriba wa doko desu ka', ko: '매표소는 어디인가요?', category: 'transport' },
  { jp: 'タクシーを呼んでください', ro: 'Takushī o yonde kudasai', ko: '택시를 불러 주세요', category: 'transport' },
  { jp: 'ここまでお願いします', ro: 'Koko made onegaishimasu', ko: '여기까지 가주세요', category: 'transport' },
  { jp: '新宿駅までいくらですか', ro: 'Shinjuku-eki made ikura desu ka', ko: '신주쿠역까지 얼마인가요?', category: 'transport' },
  { jp: '次の電車は何時ですか', ro: 'Tsugi no densha wa nanji desu ka', ko: '다음 전철은 몇 시인가요?', category: 'transport' },
  { jp: '乗り換えはどこですか', ro: 'Norikae wa doko desu ka', ko: '환승은 어디서 하나요?', category: 'transport' },
  { jp: '地図を見せてもいいですか', ro: 'Chizu o misete mo ii desu ka', ko: '지도 보여드려도 될까요?', category: 'transport' },

  // 쇼핑 (8)
  { jp: 'いくらですか', ro: 'Ikura desu ka', ko: '얼마인가요?', category: 'shopping' },
  { jp: 'カードで払えますか', ro: 'Kādo de haraemasu ka', ko: '카드로 결제 가능한가요?', category: 'shopping' },
  { jp: '免税できますか', ro: 'Menzei dekimasu ka', ko: '면세 가능한가요?', category: 'shopping' },
  { jp: '試着してもいいですか', ro: 'Shichaku shite mo ii desu ka', ko: '입어봐도 되나요?', category: 'shopping' },
  { jp: 'もう少し安くなりますか', ro: 'Mō sukoshi yasuku narimasu ka', ko: '조금 더 싸게 되나요?', category: 'shopping' },
  { jp: '袋をください', ro: 'Fukuro o kudasai', ko: '봉투 주세요', category: 'shopping' },
  { jp: 'これはありますか', ro: 'Kore wa arimasu ka', ko: '이거 있나요?', category: 'shopping' },
  { jp: '別のサイズはありますか', ro: 'Betsu no saizu wa arimasu ka', ko: '다른 사이즈 있나요?', category: 'shopping' },

  // 숙박 (7)
  { jp: 'チェックインお願いします', ro: 'Chekku-in onegaishimasu', ko: '체크인 부탁드립니다', category: 'hotel' },
  { jp: 'チェックアウトお願いします', ro: 'Chekku-auto onegaishimasu', ko: '체크아웃 부탁드립니다', category: 'hotel' },
  { jp: 'Wi-Fiのパスワードを教えてください', ro: 'Wi-Fi no pasuwādo o oshiete kudasai', ko: 'Wi-Fi 비밀번호 알려주세요', category: 'hotel' },
  { jp: '荷物を預かってもらえますか', ro: 'Nimotsu o azukatte moraemasu ka', ko: '짐 맡겨도 될까요?', category: 'hotel' },
  { jp: 'タオルをもう一枚ください', ro: 'Taoru o mō ichimai kudasai', ko: '수건 한 장 더 주세요', category: 'hotel' },
  { jp: 'エアコンが効きません', ro: 'Eakon ga kikimasen', ko: '에어컨이 작동하지 않아요', category: 'hotel' },
  { jp: '朝食は何時からですか', ro: 'Chōshoku wa nanji kara desu ka', ko: '조식은 몇 시부터인가요?', category: 'hotel' },

  // 긴급·부탁 (9)
  { jp: '日本語がわかりません', ro: 'Nihongo ga wakarimasen', ko: '일본어를 모릅니다', category: 'emergency' },
  { jp: '英語を話せますか', ro: 'Eigo o hanasemasu ka', ko: '영어 하실 수 있나요?', category: 'emergency' },
  { jp: 'もう一度お願いします', ro: 'Mō ichido onegaishimasu', ko: '다시 한 번 부탁드립니다', category: 'emergency' },
  { jp: 'ゆっくり話してください', ro: 'Yukkuri hanashite kudasai', ko: '천천히 말씀해 주세요', category: 'emergency' },
  { jp: '助けてください', ro: 'Tasukete kudasai', ko: '도와주세요', category: 'emergency' },
  { jp: '病院はどこですか', ro: 'Byōin wa doko desu ka', ko: '병원은 어디인가요?', category: 'emergency' },
  { jp: '警察を呼んでください', ro: 'Keisatsu o yonde kudasai', ko: '경찰을 불러 주세요', category: 'emergency' },
  { jp: 'パスポートをなくしました', ro: 'Pasupōto o nakushimashita', ko: '여권을 잃어버렸어요', category: 'emergency' },
  { jp: 'トイレはどこですか', ro: 'Toire wa doko desu ka', ko: '화장실은 어디인가요?', category: 'emergency' },
];
