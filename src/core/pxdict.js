// Which pixel picture (an emoji of img/px/emoji.png) a THING gets, worked out from its name in code (never a model call).
// Pure: no DOM. Same reading rules as src/core/icondict.js (longest word wins, a one-letter Korean word only as the whole
// word or its end, particles stripped). Only things you can hold: places keep their line drawings.
// Rows: [emoji, 'words …'] — Korean and English. A name no row fits gets '' (the line drawing is used instead).
import { finder } from './icondict.js';

export const PX_ROWS = [
    // bread · sweets
    ['🍞', '빵 식빵 모닝빵 bread loaf'], ['🥐', '크루아상 크로와상 croissant'], ['🥖', '바게트 baguette'], ['🥨', '프레첼 pretzel'], ['🥯', '베이글 bagel'],
    ['🥞', '팬케이크 핫케이크 pancake'], ['🧇', '와플 waffle'], ['🍩', '도넛 도너츠 donut doughnut'], ['🍪', '쿠키 비스킷 과자 크래커 cookie biscuit cracker snack'],
    ['🍰', '케이크 케익 조각케이크 cake'], ['🎂', '생일케이크 birthday cake'], ['🧁', '컵케이크 머핀 cupcake muffin'], ['🥧', '파이 타르트 pie tart'],
    ['🍫', '초콜릿 초콜렛 초코 chocolate'], ['🍬', '사탕 캔디 젤리 캐러멜 카라멜 candy jelly caramel'], ['🍭', '막대사탕 롤리팝 lollipop'], ['🍮', '푸딩 디저트 후식 pudding dessert flan'],
    ['🍯', '꿀 꿀단지 honey'], ['🍦', '소프트아이스크림 아이스크림 ice cream'], ['🍧', '빙수 셔벗 shaved ice'], ['🍨', '젤라또 gelato'], ['🍡', '경단 떡꼬치 당고 dango'],
    ['🍥', '어묵 fish cake'], ['🥮', '월병 mooncake'], ['🍘', '쌀과자 센베 rice cracker'], ['🥠', '포춘쿠키 fortune cookie'], ['🍿', '팝콘 popcorn'],
    // meals
    ['🍙', '주먹밥 삼각김밥 오니기리 riceball onigiri'], ['🍚', '밥 공깃밥 쌀밥 rice'], ['🍛', '카레 curry'], ['🍜', '라면 국수 우동 라멘 짬뽕 짜장면 쌀국수 ramen noodle noodles udon'],
    ['🍝', '파스타 스파게티 pasta spaghetti'], ['🍲', '찌개 전골 스튜 국 탕 국밥 stew soup hotpot'], ['🥣', '죽 시리얼 수프 스프 porridge cereal'], ['🍱', '도시락 bento lunchbox'],
    ['🍣', '초밥 스시 sushi'], ['🍤', '튀김 새우튀김 tempura'], ['🥟', '만두 교자 dumpling'], ['🥡', '포장음식 테이크아웃 takeout'], ['🍢', '꼬치 오뎅 skewer oden'],
    ['🍔', '햄버거 버거 hamburger burger'], ['🍟', '감자튀김 프렌치프라이 fries'], ['🍕', '피자 pizza'], ['🌭', '핫도그 hotdog'], ['🥪', '샌드위치 토스트 sandwich toast'],
    ['🌮', '타코 taco'], ['🌯', '부리또 브리또 burrito wrap'], ['🥗', '샐러드 나물 salad'], ['🥘', '빠에야 냄비요리 paella'], ['🫕', '퐁듀 fondue'], ['🍳', '계란후라이 달걀프라이 프라이팬 fried egg frying pan'],
    ['🥚', '달걀 계란 알 egg'], ['🧀', '치즈 cheese'], ['🥓', '베이컨 bacon'], ['🥩', '고기 스테이크 소고기 돼지고기 삼겹살 육포 meat steak beef pork jerky'], ['🍗', '치킨 닭다리 통닭 닭고기 chicken drumstick'],
    ['🍖', '갈비 뼈고기 고기뼈 ham rib'], ['🧈', '버터 butter'], ['🧂', '소금 양념 salt seasoning'], ['🥫', '통조림 캔 깡통 can canned'], ['🫙', '병조림 유리병 단지 항아리 jar'],
    // fruit · veg · grain
    ['🍎', '사과 apple'], ['🍏', '풋사과 green apple'], ['🍐', '배 pear'], ['🍊', '귤 오렌지 감귤 orange tangerine'], ['🍋', '레몬 유자 lemon citron'], ['🍌', '바나나 banana'],
    ['🍉', '수박 watermelon'], ['🍇', '포도 grape grapes'], ['🍓', '딸기 strawberry'], ['🫐', '블루베리 베리 열매 산딸기 blueberry berry berries fruit'], ['🍈', '멜론 참외 melon'], ['🍒', '체리 앵두 cherry'],
    ['🍑', '복숭아 peach'], ['🥭', '망고 mango'], ['🍍', '파인애플 pineapple'], ['🥥', '코코넛 야자열매 coconut'], ['🥝', '키위 kiwi'], ['🍅', '토마토 tomato'], ['🍆', '가지 eggplant'],
    ['🥑', '아보카도 avocado'], ['🥦', '브로콜리 채소 야채 broccoli vegetable'], ['🥬', '배추 상추 양배추 잎채소 cabbage lettuce'], ['🥒', '오이 cucumber'], ['🌶', '고추 chili pepper'],
    ['🫑', '피망 파프리카 bell pepper'], ['🌽', '옥수수 corn'], ['🥕', '당근 carrot'], ['🫒', '올리브 olive'], ['🧄', '마늘 garlic'], ['🧅', '양파 onion'], ['🥔', '감자 potato'],
    ['🍠', '고구마 군고구마 sweet potato'], ['🫚', '생강 ginger'], ['🥜', '땅콩 견과 호두 아몬드 peanut nut nuts'], ['🌰', '밤 도토리 chestnut acorn'], ['🫘', '콩 원두 bean beans'],
    ['🌾', '밀 벼 보리 곡식 밀가루 쌀가마 wheat grain flour'], ['🍄', '버섯 mushroom'], ['🫛', '완두콩 pea'],
    // drinks
    ['☕', '커피 라테 라떼 아메리카노 코코아 핫초코 머그 coffee latte cocoa mug'], ['🍵', '차 녹차 홍차 찻잔 tea'], ['🫖', '찻주전자 티포트 teapot'], ['🧋', '버블티 밀크티 boba bubble tea'],
    ['🥤', '음료 음료수 주스 콜라 사이다 탄산 soda juice drink'], ['🧃', '팩주스 주스팩 juice box'], ['🥛', '우유 두유 물컵 컵 milk glass'], ['💧', '물 생수 water'], ['🍼', '젖병 분유 baby bottle'],
    ['🍺', '맥주 beer ale'], ['🍻', '건배 맥주잔 cheers'], ['🍷', '와인 포도주 wine'], ['🍾', '샴페인 술병 champagne'], ['🍶', '소주 사케 청주 막걸리 술 sake liquor'], ['🥃', '위스키 whiskey'],
    ['🍸', '칵테일 마티니 cocktail martini'], ['🍹', '트로피컬 tropical drink'], ['🧉', '마테 mate'], ['🧊', '얼음 ice'],
    // kitchen
    ['🥢', '젓가락 chopsticks'], ['🍴', '수저 포크 식기 숟가락 cutlery fork spoon'], ['🔪', '부엌칼 식칼 칼 나이프 주머니칼 knife'], ['🥄', '스푼 국자 ladle'], ['🍽', '접시 그릇 plate dish'],
    ['🥡', '배달 delivery'], ['🫗', '따르기 pouring'],
    // clothes
    ['👕', '티셔츠 셔츠 상의 옷 반팔 t-shirt shirt tshirt clothes'], ['👔', '넥타이 와이셔츠 tie dress shirt'], ['👗', '원피스 드레스 dress gown'], ['👘', '기모노 한복 유카타 kimono hanbok'],
    ['🥻', '사리 sari'], ['👚', '블라우스 blouse'], ['👖', '청바지 바지 jeans pants trousers'], ['🩳', '반바지 shorts'], ['🧥', '코트 외투 재킷 자켓 점퍼 패딩 겉옷 coat jacket'],
    ['🥼', '가운 실험복 의사가운 lab coat'], ['🦺', '조끼 안전조끼 vest'], ['👙', '비키니 수영복 swimsuit bikini'], ['🩱', '원피스수영복 one-piece swimsuit'], ['🩲', '속옷 팬티 underwear'],
    ['🧦', '양말 스타킹 socks stockings'], ['🧤', '장갑 gloves'], ['🧣', '목도리 스카프 머플러 scarf muffler'], ['🎽', '운동복 유니폼 체육복 jersey uniform'], ['🥋', '도복 무술복 gi'],
    ['🩴', '슬리퍼 쪼리 flip-flops slippers'], ['👟', '운동화 스니커즈 신발 sneakers shoes'], ['👞', '구두 로퍼 dress shoes loafers'], ['👠', '하이힐 구두굽 high heels'], ['👡', '샌들 sandals'],
    ['👢', '부츠 장화 boots'], ['🥾', '등산화 워커 hiking boots'], ['🩰', '토슈즈 발레슈즈 ballet shoes'],
    ['🎩', '중절모 실크햇 모자 top hat hat'], ['🧢', '야구모자 캡 cap'], ['👒', '밀짚모자 sun hat straw hat'], ['🎓', '학사모 졸업모 graduation cap'], ['⛑', '헬멧 안전모 helmet'],
    ['👑', '왕관 티아라 crown tiara'], ['🪖', '군모 철모 military helmet'], ['🎀', '리본 머리끈 머리띠 ribbon bow'],
    // accessories · beauty
    ['👓', '안경 glasses'], ['🕶', '선글라스 sunglasses'], ['🥽', '고글 goggles'], ['💍', '반지 약혼반지 결혼반지 ring'], ['💎', '보석 다이아 다이아몬드 루비 사파이어 에메랄드 원석 gem jewel diamond'],
    ['📿', '염주 묵주 목걸이 펜던트 necklace beads rosary pendant'], ['👜', '핸드백 손가방 handbag'], ['👛', '지갑 동전지갑 파우치 purse wallet pouch'], ['👝', '클러치 clutch'],
    ['🎒', '가방 배낭 책가방 백팩 backpack bag'], ['💼', '서류가방 briefcase'], ['🧳', '캐리어 여행가방 짐 luggage suitcase'], ['🌂', '접는우산 closed umbrella'], ['☂', '우산 양산 umbrella parasol'],
    ['💄', '립스틱 화장품 립밤 lipstick makeup'], ['💅', '매니큐어 nail polish'], ['🪞', '거울 손거울 mirror'], ['🪮', '빗 머리빗 comb'], ['🧴', '로션 향수 크림 선크림 샴푸 lotion perfume cream shampoo'],
    ['🧼', '비누 soap'], ['🪥', '칫솔 toothbrush'], ['🧽', '스펀지 수세미 sponge'], ['🧻', '휴지 화장지 두루마리휴지 toilet paper tissue'], ['🪒', '면도기 razor'], ['🧺', '바구니 빨래바구니 basket'],
    ['🪭', '부채 접부채 fan'], ['🧸', '곰인형 인형 봉제인형 테디베어 teddy bear plush doll'], ['🪆', '마트료시카 nesting doll'], ['🪀', '요요 yoyo'], ['🪁', '연 kite'], ['🎈', '풍선 balloon'],
    // documents · stationery
    ['✉', '편지 봉투 letter envelope'], ['💌', '러브레터 연애편지 love letter'], ['📨', '초대장 소포 invitation'], ['📜', '두루마리 양피지 계약서 족보 마법주문서 scroll parchment contract'],
    ['📄', '서류 문서 종이 보고서 진단서 이력서 증명서 허가증 document paper report'], ['📃', '쪽 페이지 page'], ['📋', '클립보드 명단 체크리스트 clipboard'], ['🗒', '메모장 쪽지 메모 메모지 notepad memo note'],
    ['📓', '공책 노트 일기 일기장 다이어리 notebook diary journal'], ['📔', '수첩 장부 ledger'], ['📒', '공책 ledger'], ['📕', '책 소설 교과서 book novel textbook'], ['📗', '녹색책 green book'],
    ['📘', '파란책 blue book'], ['📙', '주황책 orange book'], ['📚', '책들 책더미 books'], ['📖', '마법서 성경 펼친책 grimoire bible open book'], ['🗞', '신문 newspaper'], ['📰', '잡지 전단지 전단 magazine flyer'],
    ['🗺', '지도 보물지도 map'], ['🧭', '나침반 compass'], ['🎫', '표 티켓 입장권 승차권 쿠폰 복권 ticket coupon'], ['🎟', '입장표 admission ticket'], ['🧾', '영수증 계산서 receipt bill'],
    ['🪪', '신분증 학생증 사원증 면허증 여권 id card license passport'], ['📇', '명함 카드파일 business card'], ['💳', '카드 신용카드 체크카드 교통카드 card credit card'], ['🏷', '이름표 꼬리표 가격표 tag label'],
    ['✏', '연필 샤프 색연필 pencil'], ['🖊', '펜 볼펜 pen'], ['🖋', '만년필 깃펜 fountain pen quill'], ['🖌', '붓 물감 brush paintbrush paint'], ['🖍', '크레용 crayon'], ['🎨', '팔레트 palette'],
    ['📏', '자 ruler'], ['📐', '삼각자 set square'], ['✂', '가위 scissors'], ['📎', '클립 paperclip'], ['📌', '압정 핀 pushpin'], ['📍', '위치핀 pin'], ['🖇', '집게 binder clip'],
    ['📁', '폴더 서류철 folder file'], ['🗃', '상자철 card box'], ['🗂', '분류철 dividers'], ['📦', '상자 박스 택배 소포 짐 box package parcel crate'], ['🎁', '선물 선물상자 gift present'],
    ['🖼', '사진 그림 액자 초상화 photo picture portrait frame'], ['📷', '카메라 사진기 camera'], ['📸', '즉석카메라 폴라로이드 polaroid'], ['🎥', '캠코더 영화카메라 camcorder'], ['📹', '비디오카메라 video camera'],
    ['📮', '우체통 도장 인장 우표 stamp postbox seal'], ['🔖', '책갈피 bookmark'],
    // keys · tech
    ['🗝', '열쇠 키 낡은열쇠 옛열쇠 key old key skeleton key'], ['🔑', '차키 자동차키 현관키 car key'], ['🔒', '자물쇠 lock padlock'], ['🔐', '금고 잠금 safe'], ['📱', '핸드폰 휴대폰 폰 스마트폰 전화기 phone smartphone'],
    ['☎', '유선전화 집전화 telephone'], ['📟', '삐삐 pager'], ['💻', '노트북 랩탑 laptop'], ['🖥', '컴퓨터 모니터 computer monitor'], ['⌨', '키보드 keyboard'], ['🖱', '마우스 mouse'],
    ['💾', '플로피 usb 메모리 저장장치 floppy disk'], ['💿', 'cd 시디 음반 disc'], ['📀', 'dvd'], ['📼', '비디오테이프 카세트테이프 카세트 cassette videotape'], ['🧻', '청테이프 덕트테이프 박스테이프 절연테이프 테이프 휴지 두루마리 duct tape toilet paper'], ['😷', '마스크 방진마스크 방독면 mask gas mask'], ['🎧', '헤드폰 이어폰 headphones earphones'],
    ['🎤', '마이크 microphone mic'], ['📻', '라디오 radio'], ['📺', '텔레비전 티비 tv television'], ['🎮', '게임기 게임패드 컨트롤러 game console controller'], ['🕹', '조이스틱 joystick'],
    ['🔋', '배터리 건전지 battery'], ['🪫', '방전배터리 low battery'], ['🔌', '충전기 플러그 케이블 charger plug cable'], ['💡', '전구 램프 bulb lamp'], ['🔦', '손전등 랜턴 flashlight lantern'],
    ['🕯', '양초 초 candle'], ['🪔', '등잔 oil lamp'], ['🏮', '등롱 초롱 등불 등잔 호롱불 랜턴 paper lantern lantern'], ['⌚', '손목시계 시계 watch'], ['⏰', '알람시계 자명종 alarm clock'], ['⏳', '모래시계 hourglass'],
    ['🕰', '탁상시계 벽시계 회중시계 clock'], ['📡', '안테나 위성접시 antenna satellite dish'], ['🔭', '망원경 쌍안경 telescope binoculars'], ['🔬', '현미경 microscope'], ['🧲', '자석 magnet'],
    ['🧮', '주판 abacus'], ['🧯', '소화기 fire extinguisher'], ['📢', '확성기 메가폰 megaphone'], ['🔔', '종 방울 벨 bell'],
    // tools
    ['🔨', '망치 hammer'], ['🪓', '도끼 axe hatchet'], ['⛏', '곡괭이 pickaxe pick'], ['⚒', '대장장이도구 hammer and pick'], ['🛠', '공구 연장 tools'], ['🪚', '톱 saw'], ['🔧', '렌치 스패너 쇠지레 쇠지렛대 지렛대 빠루 wrench spanner crowbar'],
    ['🪛', '드라이버 screwdriver'], ['🔩', '나사 볼트 너트 bolt screw nut'], ['⚙', '톱니 부품 기어 gear cog'], ['🗜', '죔쇠 clamp'], ['⛓', '사슬 쇠사슬 chain chains'], ['🪝', '갈고리 hook'],
    ['🧰', '공구함 구급상자 연장통 toolbox kit'], ['🪜', '사다리 ladder'], ['🧱', '벽돌 brick bricks'], ['🪨', '돌 바위 돌멩이 석재 rock stone stones'], ['🪵', '나무 장작 통나무 목재 나뭇가지 잔가지 막대기 wood log logs lumber firewood stick twig branch'],
    ['🪤', '덫 쥐덫 trap mousetrap'], ['🧹', '빗자루 broom'], ['🪣', '양동이 들통 bucket pail'], ['🪠', '뚫어뻥 plunger'], ['🧵', '실 바늘 반짇고리 thread needle'], ['🧶', '털실 뜨개실 yarn wool'],
    ['🪡', '바느질 sewing needle'], ['🪢', '밧줄 로프 끈 매듭 rope cord knot'], ['🧷', '안전핀 옷핀 safety pin'], ['🧪', '물약 포션 시약 시험관 potion vial test tube'],
    ['⚗', '증류기 연금술 alembic'], ['🧫', '배양접시 petri dish'], ['🧬', 'dna 유전자 gene'], ['⚖', '저울 천칭 scale balance'], ['🧭', '방위계 compass'],
    // weapons · armor
    ['🗡', '검 칼날 단검 장검 대검 sword dagger blade'], ['⚔', '쌍검 swords'], ['🏹', '활 화살 활과화살 bow arrow arrows'], ['🛡', '방패 shield'], ['🪃', '부메랑 boomerang'],
    ['🔫', '총 권총 물총 gun pistol'], ['💣', '폭탄 bomb'], ['🧨', '다이너마이트 폭죽 dynamite firecracker'], ['🪄', '지팡이 마법봉 완드 wand staff'], ['🔮', '수정구 구슬 crystal ball orb'],
    ['🪬', '부적 호부 amulet charm talisman'], ['🧿', '나자르 evil eye'], ['📯', '나팔 뿔피리 horn'], ['🪖', '투구 철모 helm'],
    // medicine
    ['💊', '약 알약 진통제 해열제 감기약 pill medicine tablet'], ['💉', '주사 주사기 syringe injection'], ['🩹', '반창고 밴드 붕대 bandage band-aid'], ['🩺', '청진기 stethoscope'],
    ['🌡', '체온계 온도계 thermometer'], ['🩼', '목발 crutch'], ['🦯', '지팡이 cane'], ['🩸', '피 혈액 blood'], ['🦷', '이빨 tooth'], ['🦴', '뼈 bone'],
    // money · treasure
    ['🪙', '동전 금화 은화 동화 코인 coin coins gold'], ['💰', '돈주머니 돈자루 money bag'], ['💵', '지폐 달러 현금 돈 bill cash money'], ['💴', '엔화 yen'], ['💶', '유로 euro'], ['💷', '파운드 pound'],
    ['💸', '날아간돈 money flying'], ['🏆', '트로피 우승컵 trophy cup'], ['🥇', '금메달 메달 gold medal medal'], ['🥈', '은메달 silver medal'], ['🥉', '동메달 bronze medal'], ['🏅', '훈장 배지 badge'],
    ['🎖', '무공훈장 military medal'], ['💠', '결정 crystal'], ['🔶', '호박석 amber'], ['🪩', '미러볼 disco ball'],
    // play · music · sport
    ['🎲', '주사위 dice die'], ['🃏', '카드 트럼프 조커 타로 tarot playing cards joker'], ['🎴', '화투 hanafuda'], ['🀄', '마작 mahjong'], ['♟', '체스 장기 바둑 chess'], ['🧩', '퍼즐 조각 puzzle'],
    ['🎯', '다트 과녁 dart target'], ['🎱', '당구공 billiards'], ['🪅', '피냐타 pinata'], ['🎉', '폭죽 파티 크래커 party popper'], ['🎊', '색종이 confetti'], ['🎏', '잉어깃발 carp streamer'],
    ['🎸', '기타 guitar'], ['🎻', '바이올린 첼로 violin cello'], ['🎹', '피아노 키보드악기 piano'], ['🥁', '북 드럼 drum'], ['🪘', '장구 long drum'], ['🎺', '트럼펫 trumpet'], ['🎷', '색소폰 saxophone'],
    ['🪗', '아코디언 accordion'], ['🪕', '밴조 banjo'], ['🪈', '피리 플루트 단소 flute'], ['🎼', '악보 sheet music'], ['🔔', '종 bell'],
    ['⚽', '축구공 공 soccer ball'], ['🏀', '농구공 basketball'], ['🏐', '배구공 volleyball'], ['⚾', '야구공 baseball'], ['🎾', '테니스공 tennis'], ['🏸', '배드민턴 셔틀콕 badminton'],
    ['🏓', '탁구 ping pong'], ['🏏', '크리켓 cricket'], ['⛳', '골프 golf'], ['🎣', '낚싯대 낚시대 fishing rod'], ['🤿', '스노클 다이빙마스크 snorkel'], ['🛹', '스케이트보드 skateboard'],
    ['⛸', '스케이트 skate'], ['🎿', '스키 ski'], ['🛷', '썰매 sled'], ['🥊', '권투장갑 글러브 boxing glove'], ['🏋', '아령 덤벨 역기 dumbbell'], ['🪀', '팽이 spinning top'],
    // nature
    ['🌸', '꽃 벚꽃 flower blossom'], ['🌹', '장미 rose'], ['🌷', '튤립 tulip'], ['🌻', '해바라기 sunflower'], ['🌼', '데이지 국화 daisy'], ['🌺', '히비스커스 무궁화 hibiscus'], ['💐', '꽃다발 부케 bouquet'],
    ['🥀', '시든꽃 wilted flower'], ['🪷', '연꽃 lotus'], ['🪻', '라벤더 히아신스 lavender hyacinth'], ['🌱', '새싹 묘목 씨앗 씨 sprout seed seeds seedling sapling'], ['🌿', '약초 허브 풀 잎 덩굴 넝쿨 칡 이끼 herb herbs leaf vine vines moss'],
    ['☘', '세잎클로버 shamrock'], ['🍀', '네잎클로버 클로버 clover'], ['🍁', '단풍잎 단풍 maple leaf'], ['🍂', '낙엽 fallen leaves'], ['🍃', '나뭇잎 leaves'], ['🪴', '화분 화초 potted plant'],
    ['🌵', '선인장 cactus'], ['🌲', '전나무 소나무 침엽수 pine fir'], ['🌳', '나무 tree'], ['🌴', '야자수 palm tree'], ['🎋', '대나무 bamboo'], ['🪹', '둥지 nest'], ['🪺', '새알 nest with eggs'],
    ['🐚', '조개 소라 조개껍데기 shell seashell'], ['🪸', '산호 coral'], ['🪶', '깃털 깃 feather'], ['🍄', '독버섯 toadstool'], ['❄', '눈송이 snowflake'], ['🔥', '불 불씨 횃불 fire flame torch'],
    ['⭐', '별 star'], ['🌙', '달 moon'], ['☀', '해 태양 sun'], ['⚡', '번개 전기 lightning electricity'], ['🌈', '무지개 rainbow'], ['🫧', '거품 비눗방울 bubbles'],
    // animals
    ['🐱', '고양이 냥이 cat kitten'], ['🐶', '강아지 개 멍멍이 dog puppy'], ['🐰', '토끼 rabbit bunny'], ['🐹', '햄스터 hamster'], ['🐭', '생쥐 쥐 mouse'], ['🐀', '들쥐 쥐새끼 rat'],
    ['🦊', '여우 fox'], ['🐻', '곰 bear'], ['🐼', '판다 panda'], ['🐨', '코알라 koala'], ['🐯', '호랑이 tiger'], ['🦁', '사자 lion'], ['🐮', '소 젖소 cow'], ['🐷', '돼지 pig'], ['🐸', '개구리 frog'],
    ['🐵', '원숭이 monkey'], ['🐔', '닭 암탉 hen chicken'], ['🐤', '병아리 chick'], ['🐦', '새 bird'], ['🦆', '오리 duck'], ['🦢', '백조 swan'], ['🦉', '부엉이 올빼미 owl'], ['🦅', '독수리 매 eagle hawk'],
    ['🐧', '펭귄 penguin'], ['🐴', '말 망아지 horse pony'], ['🦄', '유니콘 unicorn'], ['🐑', '양 sheep lamb'], ['🐐', '염소 goat'], ['🦌', '사슴 deer'], ['🐺', '늑대 wolf'], ['🐗', '멧돼지 boar'],
    ['🐍', '뱀 snake'], ['🐢', '거북 거북이 turtle'], ['🦎', '도마뱀 lizard'], ['🐉', '용 드래곤 dragon'], ['🐟', '물고기 생선 fish'], ['🐠', '열대어 tropical fish'], ['🐡', '복어 blowfish'],
    ['🦈', '상어 shark'], ['🐙', '문어 octopus'], ['🦑', '오징어 squid'], ['🦐', '새우 shrimp'], ['🦀', '게 crab'], ['🦞', '랍스터 가재 lobster'], ['🐳', '고래 whale'], ['🐬', '돌고래 dolphin'],
    ['🐝', '벌 꿀벌 bee'], ['🦋', '나비 butterfly'], ['🐛', '애벌레 벌레 caterpillar bug worm'], ['🐌', '달팽이 snail'], ['🐞', '무당벌레 ladybug'], ['🕷', '거미 spider'], ['🦂', '전갈 scorpion'],
    ['🦇', '박쥐 bat'], ['🐿', '다람쥐 squirrel'], ['🦔', '고슴도치 hedgehog'], ['🦦', '수달 otter'], ['🦥', '나무늘보 sloth'], ['🐊', '악어 crocodile'], ['🐘', '코끼리 elephant'], ['🦒', '기린 giraffe'],
    ['🐾', '발자국 발바닥 paw print'], ['🥚', '알 egg'],
    // fantasy · spooky
    ['👻', '유령 귀신 ghost'], ['💀', '해골 두개골 skull'], ['☠', '해적 해골깃발 jolly roger'], ['🎃', '호박 잭오랜턴 pumpkin jack-o-lantern'], ['🧟', '좀비 zombie'], ['🧛', '뱀파이어 흡혈귀 vampire'],
    ['🧙', '마법사 마녀 wizard witch'], ['🧚', '요정 fairy'], ['🧜', '인어 mermaid'], ['👹', '도깨비 오니 ogre'], ['👽', '외계인 alien'], ['🤖', '로봇 robot'], ['👾', '몬스터 monster'],
    ['🕸', '거미줄 cobweb'], ['⚰', '관 coffin'], ['🪦', '묘비 비석 headstone'], ['🏺', '항아리 도자기 암포라 amphora vase'], ['⚱', '유골함 urn'], ['🗿', '석상 moai statue'], ['🪅', '장식품 ornament'],
    // home · furniture
    ['🛏', '침대 bed'], ['🛋', '소파 sofa couch'], ['🪑', '의자 chair'], ['🚪', '문 door'], ['🪟', '창문 window'], ['🚽', '변기 toilet'], ['🛁', '욕조 bathtub'], ['🚿', '샤워기 shower'],
    ['🧯', '소화전 extinguisher'], ['🪤', '함정 trap'], ['🛒', '장바구니 카트 shopping cart'], ['🛍', '쇼핑백 종이가방 shopping bag'], ['🎐', '풍경 wind chime'], ['🧧', '세뱃돈봉투 red envelope'],
    ['🪙', '토큰 token'], ['🧸', '장난감 toy'], ['🪀', '놀잇감 plaything'],
    // vehicles (things you might hold or own)
    ['🚲', '자전거 bicycle bike'], ['🛴', '킥보드 scooter'], ['🛵', '스쿠터 오토바이 motor scooter'], ['🚗', '자동차 승용차 car'], ['⛵', '돛단배 보트 sailboat boat'], ['🛶', '카누 canoe'],
    ['🚀', '로켓 rocket'], ['🛸', '비행접시 ufo'], ['⚓', '닻 anchor'], ['🛟', '구명튜브 튜브 life ring'],
    // feelings · symbols that are things in a story
    ['❤', '하트 마음 heart'], ['💖', '반짝하트 sparkling heart'], ['💔', '깨진하트 broken heart'], ['✨', '반짝이 가루 sparkle sparkles glitter dust'], ['🔱', '삼지창 trident'], ['⚜', '문장 fleur-de-lis'],
];

const find = finder(PX_ROWS);
// a thing's pixel emoji ('' when no row fits)
export const emojiFor = (name) => find(name);
export const ROW_COUNT = PX_ROWS.length;
