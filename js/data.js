(function () {
  window.ADV = window.ADV || {};

  // 8 Island Zones matching the hand-drawn map (Expanded 1.45x -> ~2.1x total island area!)
  ADV.WORLD_SCALE = 1.45;
  const S = ADV.WORLD_SCALE;
  ADV.ZONES = {
    beach: {
      id: 'beach',
      name: '해변 (시작)',
      shortName: '해변',
      icon: '🏖️',
      color: '#e9c46a',
      mapColor: '#e9cf86',
      desc: '부서진 나무 배가 있는 출발 지점. 모래와 유목이 널려 있고, 앞바다에서 물고기를 낚을 수 있습니다.',
      center: { x: Math.round(-64 * S), z: Math.round(36 * S) },
    },
    village: {
      id: 'village',
      name: '마을',
      shortName: '마을',
      icon: '🏘️',
      color: '#74c69d',
      mapColor: '#7ec87e',
      desc: '친절한 주민들이 살고 있는 평화로운 마을. 감자 밭, 작업대, 모닥불이 있습니다.',
      center: { x: Math.round(-24 * S), z: Math.round(26 * S) },
    },
    build_zone: {
      id: 'build_zone',
      name: '집 지을 수 있는 곳',
      shortName: '집 지을 수 있는 곳',
      icon: '🏠',
      color: '#95d5b2',
      mapColor: '#a6df8f',
      desc: '드넓고 평평한 초원! 집 깃발을 꽂고 벽·지붕·작업대·의자로 멋진 집을 지어보세요.',
      center: { x: Math.round(24 * S), z: Math.round(24 * S) },
    },
    ruined_village: {
      id: 'ruined_village',
      name: '멸망한 마을',
      shortName: '멸망한 마을',
      icon: '🏚️',
      color: '#8d99ae',
      mapColor: '#8d929e',
      desc: '오래전 버려진 폐허 마을. 괴물이 어슬렁거리지만 숨겨진 보물 상자가 있습니다.',
      center: { x: Math.round(46 * S), z: Math.round(-28 * S) },
    },
    monster_forest: {
      id: 'monster_forest',
      name: '괴물의 숲',
      shortName: '괴물의 숲',
      icon: '🌲',
      color: '#4a3b69',
      mapColor: '#484366',
      desc: '섬 북쪽의 어둡고 거대한 숲. 강한 괴물과 숲의 대왕 괴물이 숨어 있습니다!',
      center: { x: Math.round(-8 * S), z: Math.round(-102 * S) },
    },
    lake: {
      id: 'lake',
      name: '호수',
      shortName: '호수',
      icon: '💧',
      color: '#48cae4',
      mapColor: '#42b8e0',
      desc: '맑고 푸른 민물 호수. 수영을 즐기거나 양동이로 물을 퍼오고 낚시도 할 수 있습니다.',
      center: { x: Math.round(-26 * S), z: Math.round(80 * S) },
    },
    mystic_forest: {
      id: 'mystic_forest',
      name: '신비의 숲',
      shortName: '신비의 숲',
      icon: '✨',
      color: '#56cfe1',
      mapColor: '#3fb5a8',
      desc: '빛나는 나무와 반딧불이, 그리고 전설의 "신비의 사슴"이 거니는 환상적인 숲!',
      center: { x: Math.round(40 * S), z: Math.round(84 * S) },
    },
    ore_zone: {
      id: 'ore_zone',
      name: '광석이 철철',
      shortName: '광석이 철철',
      icon: '⛏️',
      color: '#adb5bd',
      mapColor: '#9b8d7e',
      desc: '섬 남쪽의 거대한 암석 지대! 곡괭이로 캘 수 있는 돌과 철광석이 넘쳐납니다.',
      center: { x: Math.round(-34 * S), z: Math.round(138 * S) },
    },
  };

  // Materials that can be directly placed as 1m 3D blocks in the world & sculpted in the 3D Maker!
  ADV.BLOCK_MATERIALS = {
    wood:    { color: 0x9c6644, name: '나무', icon: '🪵' },
    stone:   { color: 0x8d99ae, name: '돌', icon: '🪨' },
    dirt:    { color: 0x7f5539, name: '흙', icon: '🟫' },
    sand:    { color: 0xe9c46a, name: '모래', icon: '🏖️' },
    glass:   { color: 0x90e0ef, name: '유리', icon: '🪟', transparent: true, opacity: 0.52 },
    ore:     { color: 0x8f99a3, name: '철광석', icon: '⛓️' },
    crystal: { color: 0xc77dff, name: '신비의 결정', icon: '🔮', emissive: 0x3c096c },
  };

  // All Items from the user's design sheet
  ADV.ITEMS = {
    // 1. 아이템 (Resources — also directly placeable as 3D blocks!)
    wood: {
      id: 'wood', name: '나무', icon: '🪵', category: 'resource', placeableBlock: 'wood',
      desc: '제작 재료이자 우클릭으로 3D 나무 블록을 직접 쌓을 수 있습니다!'
    },
    stone: {
      id: 'stone', name: '돌', icon: '🪨', category: 'resource', placeableBlock: 'stone',
      desc: '제작 재료이자 우클릭으로 3D 돌 블록을 직접 쌓을 수 있습니다!'
    },
    dirt: {
      id: 'dirt', name: '흙', icon: '🟫', category: 'resource', placeableBlock: 'dirt',
      desc: '자연 흙! 우클릭으로 3D 흙 블록을 직접 쌓아 지형을 만들 수 있습니다.'
    },
    sand: {
      id: 'sand', name: '모래', icon: '🏖️', category: 'resource', placeableBlock: 'sand',
      desc: '유리 제작 재료이자 우클릭으로 3D 모래 블록을 직접 쌓을 수 있습니다.'
    },
    glass: {
      id: 'glass', name: '유리', icon: '🪟', category: 'resource', placeableBlock: 'glass',
      desc: '모래로 만든 투명 유리! 우클릭으로 3D 유리 블록 창문을 직접 쌓을 수 있습니다.'
    },
    bucket: {
      id: 'bucket', name: '양동이', icon: '🪣', category: 'resource',
      desc: '호수나 물가에서 클릭하면 물을 퍼올 수 있습니다!'
    },
    water_bucket: {
      id: 'water_bucket', name: '물 양동이', icon: '💧', category: 'resource',
      desc: '시원한 호수 물이 가득합니다! 마시면 체력 +18, 배고픔 +15 회복!'
    },
    saddle: {
      id: 'saddle', name: '안장', icon: '🏇', category: 'resource',
      desc: '신비의 사슴에게 씌우는 안장! 사슴에게 다가가 F키(또는 좌클릭)로 씌우면 타고 빠르게 달릴 수 있습니다!'
    },
    ore: {
      id: 'ore', name: '철광석', icon: '⛓️', category: 'resource', placeableBlock: 'ore',
      desc: '"광석이 철철"에서 캐는 묵직한 금속 철광석! 강한 무기 제작 및 철광석 블록 설치 가능.'
    },
    crystal: {
      id: 'crystal', name: '신비의 결정', icon: '🔮', category: 'resource', placeableBlock: 'crystal',
      desc: '신비의 숲에서 얻는 빛나는 결정! 총 제작 및 빛나는 3D 블록 설치 가능.'
    },
    sea_scale: {
      id: 'sea_scale', name: '바다 비늘', icon: '🐚', category: 'resource',
      desc: '바다 괴물 처치나 바다 낚시로 얻는 신비한 해양 비늘! 바다 무기를 만들 수 있습니다.'
    },

    // 2. 무기 & 도구 (Weapons & Tools)
    pickaxe: {
      id: 'pickaxe', name: '곡괭이', icon: '⛏️', category: 'weapon', toolType: 'pickaxe', damage: 14,
      desc: '돌과 광석을 매우 빠르게 캘 수 있는 필수 도구입니다.'
    },
    axe: {
      id: 'axe', name: '도끼', icon: '🪓', category: 'weapon', toolType: 'axe', damage: 18,
      desc: '나무를 빠르게 베고 괴물과 싸울 수도 있습니다.'
    },
    fishing_rod: {
      id: 'fishing_rod', name: '낚싯대', icon: '🎣', category: 'weapon', toolType: 'fishing_rod', damage: 6,
      desc: '바다나 호수를 향해 좌클릭해 찌를 던지세요! 물고기가 물면 다시 클릭해 낚아 올립니다!'
    },
    sword: {
      id: 'sword', name: '칼', icon: '⚔️', category: 'weapon', toolType: 'sword', damage: 34,
      desc: '날카로운 검! 괴물의 숲에서 괴물들을 베어 물리칩니다.'
    },
    dagger: {
      id: 'dagger', name: '단검', icon: '🗡️', category: 'weapon', toolType: 'dagger', damage: 22,
      desc: '매우 빠르게 연속 공격할 수 있는 가벼운 단검입니다!'
    },
    spear: {
      id: 'spear', name: '창', icon: '🔱', category: 'weapon', toolType: 'spear', damage: 32,
      desc: '사거리가 매우 길고 괴물을 멀리 밀쳐내는 찌르기 무기입니다!'
    },
    hammer: {
      id: 'hammer', name: '전투 망치', icon: '🔨', category: 'weapon', toolType: 'hammer', damage: 46,
      desc: '묵직한 충격파로 주변의 모든 괴물을 한꺼번에 강타합니다!'
    },
    staff: {
      id: 'staff', name: '신비의 지팡이', icon: '🪄', category: 'weapon', toolType: 'staff', damage: 38,
      desc: '신비의 결정 마법 구슬을 발사해 괴물에게 피해를 주고 느리게 만듭니다!'
    },
    bomb: {
      id: 'bomb', name: '폭탄', icon: '💣', category: 'weapon', toolType: 'bomb', damage: 75,
      desc: '던지면 크게 폭발해 반경 안의 모든 괴물에게 엄청난 피해를 줍니다! (소모품)'
    },
    coral_blade: {
      id: 'coral_blade', name: '산호 검', icon: '🐚', category: 'weapon', toolType: 'coral_blade', damage: 42,
      desc: '날카로운 심해 산호 검! 바다 괴물에게 추가 피해(+40%) + 공격 시 체력 +3 회복!'
    },
    trident: {
      id: 'trident', name: '포세이돈 삼지창', icon: '🔱', category: 'weapon', toolType: 'trident', damage: 48,
      desc: '바다의 제왕 삼지창! 긴 찌르기와 동시에 파도 창날을 발사하며 바다 괴물에게 +50% 피해!'
    },
    harpoon: {
      id: 'harpoon', name: '작살총', icon: '⚓', category: 'weapon', toolType: 'harpoon', damage: 58,
      desc: '강철 작살을 날리는 해양 사냥 무기! 총알 없이 발사되며 바다 괴물에게 +50% 치명 피해!'
    },
    water_cannon: {
      id: 'water_cannon', name: '물대포', icon: '🌊', category: 'weapon', toolType: 'water_cannon', damage: 44,
      desc: '고압 해일 물줄기를 발사해 넓은 범위의 괴물을 날려버리고 느리게 만듭니다!'
    },
    bow: {
      id: 'bow', name: '활', icon: '🏹', category: 'weapon', toolType: 'bow', damage: 32,
      desc: '직접 만든 나무 활! 화살을 날려 멀리 있는 괴물을 공격합니다.'
    },
    gun: {
      id: 'gun', name: '소총', icon: '🔫', category: 'weapon', toolType: 'gun', damage: 46, scopeZoom: 3, scopeFov: 25, fireRate: 0.36,
      desc: '균형 잡힌 3배 조준경 소총! 총알(💥)을 사용하며 조준 시 정밀 사격 보너스!'
    },
    pistol: {
      id: 'pistol', name: '권총', icon: '🔫', category: 'weapon', toolType: 'gun', damage: 28, scopeZoom: 1.5, scopeFov: 48, fireRate: 0.22,
      desc: '가볍고 빠르게 쏠 수 있는 초반 권총! 총알 1발 소모.'
    },
    shotgun: {
      id: 'shotgun', name: '산탄총', icon: '💥', category: 'weapon', toolType: 'gun', damage: 19, pellets: 5, spread: 0.085, scopeZoom: 1.4, scopeFov: 52, fireRate: 0.68,
      desc: '한 번에 5발의 산탄을 퍼뜨려 발사! 근거리 괴물과 보스에게 최강 화력!'
    },
    smg: {
      id: 'smg', name: '기관단총', icon: '🔥', category: 'weapon', toolType: 'gun', damage: 21, autoFire: true, spread: 0.03, scopeZoom: 1.8, scopeFov: 44, fireRate: 0.11,
      desc: '좌클릭을 꾹 누르면 초고속 자동 연사! 몰려오는 괴물 떼를 순식간에 제압합니다!'
    },
    sniper: {
      id: 'sniper', name: '저격총', icon: '🎯', category: 'weapon', toolType: 'gun', damage: 92, scopeZoom: 5, scopeFov: 15, fireRate: 0.85,
      desc: '5배율 고배율 스나이퍼 저격총! 조준경 확대 사격 시 보스에게도 엄청난 일격(135 피해)!'
    },
    bullet: {
      id: 'bullet', name: '총알', icon: '💥', category: 'weapon',
      desc: '총(🔫)을 발사할 때 소모되는 탄약입니다! 조합대에서 철광석 1 + 돌 1로 6발 제작.'
    },
    shield: {
      id: 'shield', name: '방패', icon: '🛡️', category: 'weapon', toolType: 'shield', damage: 8,
      desc: '우클릭을 누르고 있으면 괴물의 공격을 80% 막아내고 튕겨냅니다!'
    },

    // 3. 먹을 것 (Food)
    steak: {
      id: 'steak', name: '스테이크', icon: '🥩', category: 'food', heal: 45, hunger: 45,
      desc: '육즙 가득한 스테이크! 체력 +45, 배고픔 +45 회복.'
    },
    berry: {
      id: 'berry', name: '열매', icon: '🫐', category: 'food', heal: 12, hunger: 16,
      desc: '숲과 해변의 덤불에서 따는 달콤한 열매. 체력 +12, 배고픔 +16 회복.'
    },
    bread: {
      id: 'bread', name: '빵', icon: '🍞', category: 'food', heal: 22, hunger: 32,
      desc: '고소하게 구운 빵! 체력 +22, 배고픔 +32 회복.'
    },
    cookie: {
      id: 'cookie', name: '쿠키', icon: '🍪', category: 'food', heal: 18, hunger: 22, speedBoost: 10,
      desc: '달콤한 쿠키! 체력 +18, 배고픔 +22 회복 + 10초 동안 이동 속도 증가!'
    },
    potato: {
      id: 'potato', name: '감자', icon: '🥔', category: 'food', heal: 15, hunger: 24,
      desc: '마을 밭에서 캐낸 든든한 감자! 체력 +15, 배고픔 +24 회복.'
    },
    fish: {
      id: 'fish', name: '물고기', icon: '🐟', category: 'food', heal: 24, hunger: 30,
      desc: '바다에서 낚싯대로 잡은 싱싱한 물고기! 체력 +24, 배고픔 +30 회복 (생선 구이로 요리 가능).'
    },
    grilled_fish: {
      id: 'grilled_fish', name: '생선 구이', icon: '🍣', category: 'food', heal: 52, hunger: 55,
      desc: '노릇노릇 맛있게 구운 생선! 체력 +52, 배고픔 +55 대량 회복.'
    },

    // 4. 건축 (Buildings)
    house_flag: {
      id: 'house_flag', name: '집 깃발', icon: '🚩', category: 'building', buildType: 'house_flag',
      desc: '"집" 글자가 적힌 나만의 깃발! 설치하면 지도에 표시되고 부활·빠른이동 지점이 됩니다.'
    },
    workbench: {
      id: 'workbench', name: '작업대', icon: '🛠️', category: 'building', buildType: 'workbench',
      desc: '튼튼한 나무 작업대! 설치하고 다가가서 F키를 누르면 조합대와 3D 물건 만들기를 열 수 있습니다.'
    },
    wall: {
      id: 'wall', name: '벽', icon: '🧱', category: 'building', buildType: 'wall',
      desc: '튼튼한 나무·돌 벽. R키로 회전해 원하는 모양의 집을 지으세요.'
    },
    glass_wall: {
      id: 'glass_wall', name: '유리 벽', icon: '🪟', category: 'building', buildType: 'glass_wall',
      desc: '유리로 만든 멋진 창문 벽! 바깥 풍경이 환하게 보입니다.'
    },
    roof: {
      id: 'roof', name: '지붕', icon: '⛺', category: 'building', buildType: 'roof',
      desc: '비와 괴물을 막아주는 아늑한 경사 지붕입니다.'
    },
    floor: {
      id: 'floor', name: '바닥 데크', icon: '🪵', category: 'building', buildType: 'floor',
      desc: '깔끔한 나무 바닥! 집을 짓기 전에 깔아두면 멋집니다.'
    },
    chair: {
      id: 'chair', name: '의자', icon: '🪑', category: 'building', buildType: 'chair',
      desc: '집 안에 놓는 나무 의자. 다가가서 F키를 누르면 앉아서 체력을 회복합니다!'
    },
    fence: {
      id: 'fence', name: '펜스', icon: '🚧', category: 'building', buildType: 'fence',
      desc: '집 주변을 둘러싸 괴물의 접근을 막는 울타리입니다.'
    },
    trap: {
      id: 'trap', name: '덫', icon: '⚙️', category: 'building', buildType: 'trap',
      desc: '괴물이 밟으면 큰 피해를 주고 느리게 만드는 방어 함정입니다!'
    },
  };

  // Crafting Recipes
  ADV.RECIPES = [
    // Tools & Weapons
    { id: 'r_pickaxe', result: 'pickaxe', qty: 1, ingredients: { wood: 3, stone: 3 } },
    { id: 'r_axe', result: 'axe', qty: 1, ingredients: { wood: 3, stone: 2 } },
    { id: 'r_fishing_rod', result: 'fishing_rod', qty: 1, ingredients: { wood: 3, stone: 1 } },
    { id: 'r_bow', result: 'bow', qty: 1, ingredients: { wood: 3, stone: 1 } },
    { id: 'r_dagger', result: 'dagger', qty: 1, ingredients: { wood: 1, ore: 2 } },
    { id: 'r_spear', result: 'spear', qty: 1, ingredients: { wood: 3, ore: 2 } },
    { id: 'r_sword', result: 'sword', qty: 1, ingredients: { wood: 2, ore: 3 } },
    { id: 'r_hammer', result: 'hammer', qty: 1, ingredients: { wood: 3, stone: 3, ore: 3 } },
    { id: 'r_staff', result: 'staff', qty: 1, ingredients: { wood: 3, crystal: 2 } },
    { id: 'r_coral_blade', result: 'coral_blade', qty: 1, ingredients: { wood: 2, sea_scale: 3, ore: 2 } },
    { id: 'r_harpoon', result: 'harpoon', qty: 1, ingredients: { wood: 3, ore: 3, sea_scale: 2 } },
    { id: 'r_trident', result: 'trident', qty: 1, ingredients: { wood: 2, ore: 4, sea_scale: 3, crystal: 1 } },
    { id: 'r_water_cannon', result: 'water_cannon', qty: 1, ingredients: { ore: 4, sea_scale: 3, glass: 2 } },
    { id: 'r_bomb', result: 'bomb', qty: 3, ingredients: { ore: 2, stone: 2, sand: 2 } },
    { id: 'r_shield', result: 'shield', qty: 1, ingredients: { wood: 4, ore: 2 } },
    { id: 'r_pistol', result: 'pistol', qty: 1, ingredients: { wood: 2, ore: 2 } },
    { id: 'r_shotgun', result: 'shotgun', qty: 1, ingredients: { wood: 3, ore: 4, stone: 2 } },
    { id: 'r_gun', result: 'gun', qty: 1, ingredients: { wood: 3, ore: 5, crystal: 1 } },
    { id: 'r_smg', result: 'smg', qty: 1, ingredients: { wood: 2, ore: 5, glass: 1 } },
    { id: 'r_sniper', result: 'sniper', qty: 1, ingredients: { wood: 3, ore: 6, crystal: 2, glass: 2 } },
    { id: 'r_bullet', result: 'bullet', qty: 6, ingredients: { ore: 1, stone: 1 } },
    { id: 'r_bucket', result: 'bucket', qty: 1, ingredients: { wood: 2, ore: 1 } },

    // Resources
    { id: 'r_glass', result: 'glass', qty: 2, ingredients: { sand: 3 } },
    { id: 'r_saddle', result: 'saddle', qty: 1, ingredients: { wood: 3, ore: 2, crystal: 1 } },

    // Buildings
    { id: 'r_workbench', result: 'workbench', qty: 1, ingredients: { wood: 4, stone: 1 } },
    { id: 'r_house_flag', result: 'house_flag', qty: 1, ingredients: { wood: 3, stone: 1 } },
    { id: 'r_floor', result: 'floor', qty: 2, ingredients: { wood: 3 } },
    { id: 'r_wall', result: 'wall', qty: 2, ingredients: { wood: 3, stone: 1 } },
    { id: 'r_glass_wall', result: 'glass_wall', qty: 2, ingredients: { wood: 2, glass: 2 } },
    { id: 'r_roof', result: 'roof', qty: 2, ingredients: { wood: 4 } },
    { id: 'r_chair', result: 'chair', qty: 1, ingredients: { wood: 3 } },
    { id: 'r_fence', result: 'fence', qty: 3, ingredients: { wood: 3 } },
    { id: 'r_trap', result: 'trap', qty: 1, ingredients: { wood: 2, stone: 2, ore: 1 } },

    // Food
    { id: 'r_bread', result: 'bread', qty: 2, ingredients: { potato: 2, berry: 1 } },
    { id: 'r_cookie', result: 'cookie', qty: 3, ingredients: { berry: 2, potato: 1 } },
    { id: 'r_grilled_fish', result: 'grilled_fish', qty: 1, ingredients: { fish: 1, wood: 1 } },
    { id: 'r_steak', result: 'steak', qty: 1, ingredients: { berry: 3, potato: 2 } },
  ];

  // Quests guiding the player through their own designed island
  ADV.QUESTS = [
    { id: 'q_craft', text: '직접 도구(도끼·곡괭이)나 물건 제작하기 (C)', check: (s) => (s.stats.crafted || 0) >= 1 },
    { id: 'q_custom', text: '🎨 직접 3D 물건 만들기(V) 또는 블록 쌓기', check: (s) => (s.stats.customMade || 0) >= 1 || (s.stats.blocksPlaced || 0) >= 3 },
    { id: 'q_village', text: '해변 안쪽 "마을" 방문하기', check: (s) => !!s.discovered.village },
    { id: 'q_flag', text: '"집 지을 수 있는 곳"에 집 깃발 세우기', check: (s) => !!s.homeFlag },
    { id: 'q_build', text: '건축물·블록 4개 이상 설치하기', check: (s) => (s.buildings || []).length >= 4 },
    { id: 'q_lake', text: '"호수"에서 양동이로 물 퍼오기', check: (s) => !!s.stats.scoopedWater },
    { id: 'q_ore', text: '"광석이 철철"에서 철광석 캐기', check: (s) => (s.stats.oresMined || 0) >= 2 },
    { id: 'q_monster', text: '"괴물의 숲" 괴물 2마리 처치하기', check: (s) => (s.stats.monstersKilled || 0) >= 2 },
  ];
})();
