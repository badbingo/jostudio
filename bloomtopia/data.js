// Bloomtopia 网页测试版：静态数据与通用工具
const DOMINANCE = {
  color: ['V', 'B', 'R', 'P', 'W'],
  shape: ['C', 'D', 'S'],
  scent: ['M', 'H', 'N'],
};

const ALLELE_NAMES = {
  color: { V: '紫', B: '蓝', R: '红', P: '粉', W: '白' },
  shape: { C: '水晶', D: '重瓣', S: '单瓣' },
  scent: { M: '月光', H: '蜜香', N: '无香' },
};

const ALLELE_COLORS = {
  V: '#8e6bbf',
  B: '#5b8fd6',
  R: '#d96b6b',
  P: '#e58fb0',
  W: '#cfc8bd',
  C: '#63bdb8',
  D: '#dfa35c',
  S: '#9dbb78',
  M: '#6f86c9',
  H: '#c9933c',
  N: '#9daf9a',
};

const RARITY_LABELS = {
  COMMON: '普通',
  UNCOMMON: '少见',
  RARE: '稀有',
  LEGENDARY: '传说',
};

const SOURCE_LABELS = {
  PLANT: '播种',
  HARVEST: '收获',
  BREEDING: '杂交',
  SHOP: '商店',
};

const REASON_LABELS = {
  WELCOME_GRANT: '初始赠礼',
  HARVEST: '收获',
  BREEDING_COST: '杂交费用',
  SHOP_PURCHASE: '商店购买',
  ORDER_REWARD: '订单奖励',
  ACHIEVEMENT_REWARD: '成就奖励',
};

const CURRENCY_LABELS = {
  coins: '金币',
  petals: '花瓣',
  dew: '露水',
  stardust: '星尘',
};

const STATUS_LABELS = {
  ACTIVE: '进行中',
  COMPLETED: '已完成',
  EXPIRED: '已过期',
};

const FLOWERS = [
  {
    key: 'stardust_pea',
    name: '星尘豌豆',
    rarity: 'COMMON',
    growSeconds: 30,
    yieldCoins: 15,
    yieldPetals: 1,
    description: '30 秒成熟，适合新手熟悉播种与收获。',
    genes: { color: ['P', 'P'], shape: ['S', 'S'], scent: ['N', 'N'] },
  },
  {
    key: 'moonbell',
    name: '月铃花',
    rarity: 'UNCOMMON',
    growSeconds: 300,
    yieldCoins: 60,
    yieldPetals: 2,
    description: '5 分钟成熟，夜晚会发出柔和的月光。',
    genes: { color: ['B', 'B'], shape: ['D', 'D'], scent: ['H', 'H'] },
  },
  {
    key: 'ember_lily',
    name: '余烬百合',
    rarity: 'RARE',
    growSeconds: 1800,
    yieldCoins: 180,
    yieldPetals: 5,
    description: '30 分钟成熟，花瓣像余烬一样缓慢呼吸。',
    genes: { color: ['R', 'R'], shape: ['D', 'D'], scent: ['M', 'M'] },
  },
  {
    key: 'opal_rose',
    name: '月华欧泊玫瑰',
    rarity: 'LEGENDARY',
    growSeconds: 7200,
    yieldCoins: 600,
    yieldPetals: 15,
    description: '2 小时成熟，花艺订单中最受追捧的稀有花材。',
    genes: { color: ['V', 'V'], shape: ['C', 'C'], scent: ['H', 'H'] },
  },
  {
    key: 'moonlit_pea',
    name: '月辉豌豆',
    rarity: 'UNCOMMON',
    growSeconds: 180,
    yieldCoins: 80,
    yieldPetals: 3,
    description: '星尘豌豆与月铃花的杂交后代。',
    genes: { color: ['B', 'P'], shape: ['D', 'S'], scent: ['H', 'N'] },
  },
  {
    key: 'ember_bell',
    name: '余烬铃兰',
    rarity: 'RARE',
    growSeconds: 900,
    yieldCoins: 220,
    yieldPetals: 6,
    description: '月铃花与余烬百合的杂交后代。',
    genes: { color: ['B', 'R'], shape: ['D', 'D'], scent: ['M', 'H'] },
  },
  {
    key: 'opal_lily',
    name: '欧泊百合',
    rarity: 'LEGENDARY',
    growSeconds: 3600,
    yieldCoins: 900,
    yieldPetals: 20,
    description: '余烬百合与月华欧泊玫瑰的杂交后代。',
    genes: { color: ['V', 'R'], shape: ['C', 'D'], scent: ['M', 'H'] },
  },
];

const FLOWER_MAP = Object.fromEntries(FLOWERS.map((flower) => [flower.key, flower]));

const RECIPES = [
  { parentAKey: 'moonbell', parentBKey: 'stardust_pea', offspringKey: 'moonlit_pea' },
  { parentAKey: 'ember_lily', parentBKey: 'moonbell', offspringKey: 'ember_bell' },
  { parentAKey: 'ember_lily', parentBKey: 'opal_rose', offspringKey: 'opal_lily' },
];

const SHOP_ITEMS = FLOWERS.filter((flower) =>
  ['stardust_pea', 'moonbell', 'ember_lily', 'opal_rose'].includes(flower.key),
).map((flower) => ({
  key: `bloom_${flower.key}`,
  name: `${flower.name}花朵`,
  description: `商店出售的${flower.name}花朵，可用于杂交。`,
  itemType: 'BLOOM',
  currency: 'coins',
  price: flower.yieldCoins,
  flowerKey: flower.key,
}));

const ORDER_TEMPLATES = [
  {
    key: 'spring_bouquet',
    title: '春日小花束',
    description: '用新鲜的星尘豌豆扎一束春日小花。',
    rewardCoins: 60,
    rewardPetals: 2,
    rewardStardust: 0,
    requirements: [{ flowerKey: 'stardust_pea', quantity: 3 }],
  },
  {
    key: 'moonlit_arrangement',
    title: '月辉花艺',
    description: '月铃花与星尘豌豆的组合，适合夜晚的窗台。',
    rewardCoins: 200,
    rewardPetals: 6,
    rewardStardust: 1,
    requirements: [
      { flowerKey: 'moonbell', quantity: 2 },
      { flowerKey: 'stardust_pea', quantity: 2 },
    ],
  },
  {
    key: 'ember_wreath',
    title: '余烬花环',
    description: '余烬百合点缀月铃花，温暖而热烈。',
    rewardCoins: 420,
    rewardPetals: 12,
    rewardStardust: 3,
    requirements: [
      { flowerKey: 'ember_lily', quantity: 1 },
      { flowerKey: 'moonbell', quantity: 2 },
    ],
  },
  {
    key: 'opal_masterpiece',
    title: '欧泊花艺杰作',
    description: '以月华欧泊玫瑰为主花的高阶花艺作品。',
    rewardCoins: 1500,
    rewardPetals: 40,
    rewardStardust: 10,
    requirements: [
      { flowerKey: 'opal_rose', quantity: 1 },
      { flowerKey: 'ember_lily', quantity: 2 },
    ],
  },
  {
    key: 'hybrid_showcase',
    title: '杂交花艺展',
    description: '展示你的培育成果：月辉豌豆与余烬铃兰。',
    rewardCoins: 600,
    rewardPetals: 15,
    rewardStardust: 4,
    requirements: [
      { flowerKey: 'moonlit_pea', quantity: 1 },
      { flowerKey: 'ember_bell', quantity: 1 },
    ],
  },
];

const ACHIEVEMENTS = [
  { key: 'first_sprout', title: '初绽新芽', description: '第一次在花园播种。', conditionType: 'PLANT_COUNT', target: 1, rewardCoins: 20, rewardPetals: 0, rewardStardust: 0 },
  { key: 'first_harvest', title: '初次收获', description: '第一次收获成熟的花朵。', conditionType: 'HARVEST_COUNT', target: 1, rewardCoins: 30, rewardPetals: 1, rewardStardust: 0 },
  { key: 'green_thumb', title: '绿手指', description: '累计收获 10 次花朵。', conditionType: 'HARVEST_COUNT', target: 10, rewardCoins: 120, rewardPetals: 3, rewardStardust: 0 },
  { key: 'flower_collector', title: '图鉴收藏家', description: '图鉴中收录 4 种花。', conditionType: 'DISCOVER_FLOWERS', target: 4, rewardCoins: 150, rewardPetals: 5, rewardStardust: 0 },
  { key: 'master_breeder', title: '育种大师', description: '累计完成 3 次杂交。', conditionType: 'BREED_COUNT', target: 3, rewardCoins: 200, rewardPetals: 4, rewardStardust: 1 },
  { key: 'order_rookie', title: '订单新星', description: '完成第一个花艺订单。', conditionType: 'COMPLETE_ORDERS', target: 1, rewardCoins: 50, rewardPetals: 1, rewardStardust: 0 },
  { key: 'order_expert', title: '订单达人', description: '累计完成 5 个花艺订单。', conditionType: 'COMPLETE_ORDERS', target: 5, rewardCoins: 300, rewardPetals: 8, rewardStardust: 2 },
  { key: 'first_purchase', title: '初次购物', description: '在商店完成第一次购买。', conditionType: 'SHOP_PURCHASE_COUNT', target: 1, rewardCoins: 20, rewardPetals: 0, rewardStardust: 0 },
  { key: 'coin_collector', title: '金币达人', description: '通过收获与订单累计获得 500 金币。', conditionType: 'EARN_COINS', target: 500, rewardCoins: 100, rewardPetals: 2, rewardStardust: 0 },
  { key: 'codex_master', title: '图鉴大师', description: '图鉴中收录全部 7 种花。', conditionType: 'DISCOVER_FLOWERS', target: 7, rewardCoins: 500, rewardPetals: 20, rewardStardust: 5 },
];

const DEMO_KEY = 'bloomtopia-web-demo-v1';

function uid() {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') {
    return window.crypto.randomUUID();
  }
  return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function phenotypeOf(genes) {
  const pick = (locus) => {
    const order = DOMINANCE[locus];
    const pair = genes[locus] || [];
    const a = order.indexOf(pair[0]);
    const b = order.indexOf(pair[1]);
    if (a === -1 && b === -1) return '-';
    if (a === -1) return pair[1];
    if (b === -1) return pair[0];
    return a <= b ? pair[0] : pair[1];
  };
  return { color: pick('color'), shape: pick('shape'), scent: pick('scent') };
}

function flowerByKey(key) {
  return FLOWER_MAP[key] || { key, name: key, rarity: 'COMMON', growSeconds: 0, yieldCoins: 0, yieldPetals: 0, description: '' };
}

function flowerName(key) {
  return flowerByKey(key).name;
}

function flowerColor(key) {
  const flower = FLOWER_MAP[key];
  if (!flower) return '#7ba58a';
  const phenotype = flower.phenotype || phenotypeOf(flower.genes);
  return ALLELE_COLORS[phenotype.color] || '#7ba58a';
}

function avatarHtml(flowerKey, large = false) {
  const flower = flowerByKey(flowerKey);
  const bg = flowerColor(flowerKey);
  return `<div class="avatar${large ? ' large' : ''}" style="background:${bg}">${esc(flower.name.slice(0, 1))}</div>`;
}

function formatDuration(seconds) {
  const s = Number(seconds) || 0;
  if (s >= 3600) {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    return m ? `${h} 小时 ${m} 分钟` : `${h} 小时`;
  }
  if (s >= 60) {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return sec ? `${m} 分 ${sec} 秒` : `${m} 分钟`;
  }
  return `${s} 秒`;
}

function formatRemaining(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatTime(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function rewardChips(rewards) {
  const parts = [];
  if (Number(rewards?.coins) > 0) parts.push(`<span class="badge gold">金币 ${esc(rewards.coins)}</span>`);
  if (Number(rewards?.petals) > 0) parts.push(`<span class="badge pink">花瓣 ${esc(rewards.petals)}</span>`);
  if (Number(rewards?.stardust) > 0) parts.push(`<span class="badge blue">星尘 ${esc(rewards.stardust)}</span>`);
  if (!parts.length) parts.push('<span class="badge gray">无奖励</span>');
  return `<div class="reward-list">${parts.join('')}</div>`;
}

function geneTags(genes, phenotype) {
  if (!genes) return '';
  const phen = phenotype || phenotypeOf(genes);
  return `<div class="gene-tags">
    <span class="gene-tag">颜色·${esc(ALLELE_NAMES.color[phen.color] || phen.color)}（${esc(genes.color.join('/'))}）</span>
    <span class="gene-tag">花形·${esc(ALLELE_NAMES.shape[phen.shape] || phen.shape)}（${esc(genes.shape.join('/'))}）</span>
    <span class="gene-tag">香气·${esc(ALLELE_NAMES.scent[phen.scent] || phen.scent)}（${esc(genes.scent.join('/'))}）</span>
  </div>`;
}
