// 演示模式：全部逻辑在浏览器本地运行，数据保存在 localStorage
function makeLedger(currency, delta, reason, refType, refId, createdAt) {
  return {
    id: uid(),
    currency,
    delta,
    reason,
    refType: refType || null,
    refId: refId || null,
    createdAt: createdAt || new Date().toISOString(),
  };
}

function demoGrowSeconds(flower) {
  return Math.min(10, Math.max(3, Math.round(flower.growSeconds / 10)));
}

function createDemoFriend(id, nickname, friendCode, xp, likeCount, entries) {
  const now = Date.now();
  const plots = Array.from({ length: 6 }, (_, index) => {
    const entry = entries.find((item) => item.index === index);
    if (!entry) return { index, job: null };
    return {
      index,
      job: {
        flowerKey: entry.flowerKey,
        startedAt: new Date(now - 60000).toISOString(),
        finishesAt: new Date(now + entry.seconds * 1000).toISOString(),
      },
    };
  });
  return {
    playerId: id,
    nickname,
    friendCode,
    xp,
    since: new Date(now).toISOString(),
    likeCount,
    wateredAt: null,
    likedAt: null,
    garden: { plots },
  };
}

function createDemoSocial() {
  return {
    friendCode: 'BLM7DEMO',
    friends: [
      createDemoFriend('demo-luna', 'Luna', 'LUNA2026', 320, 2, [
        { index: 0, flowerKey: 'moonbell', seconds: 300 },
        { index: 1, flowerKey: 'stardust_pea', seconds: 180 },
      ]),
      createDemoFriend('demo-xiaoman', '小满', 'XIAOMAN26', 140, 0, [
        { index: 2, flowerKey: 'ember_lily', seconds: 600 },
      ]),
    ],
    candidates: [
      {
        id: 'demo-mira',
        nickname: 'Mira',
        friendCode: 'MIRA2026',
        xp: 720,
        likeCount: 5,
        entries: [{ index: 0, flowerKey: 'opal_rose', seconds: 900 }],
      },
    ],
  };
}

function demoFriendGardenView(friend, now) {
  const plots = (friend.garden?.plots || []).map((plot) => {
    if (!plot.job) return { index: plot.index, job: null };
    const finishes = new Date(plot.job.finishesAt).getTime();
    return {
      index: plot.index,
      job: {
        ...plot.job,
        flowerName: flowerName(plot.job.flowerKey),
        state: now >= finishes ? 'READY' : 'GROWING',
        remainingSeconds: Math.max(0, Math.ceil((finishes - now) / 1000)),
      },
    };
  });
  return {
    plots,
    growingCount: plots.filter((plot) => plot.job?.state === 'GROWING').length,
    readyCount: plots.filter((plot) => plot.job?.state === 'READY').length,
  };
}

function saveDemoState(state) {
  try {
    localStorage.setItem(DEMO_KEY, JSON.stringify(state));
  } catch (e) {
    // 忽略本地存储异常
  }
}

function createDemoState() {
  const iso = new Date().toISOString();
  const state = {
    wallet: { coins: 100, dew: 20, petals: 5, stardust: 0 },
    plots: Array.from({ length: 6 }, () => ({ job: null })),
    blooms: {},
    seeds: [],
    discoveries: {},
    orders: [],
    orderTotal: 0,
    ledger: [
      makeLedger('coins', 100, 'WELCOME_GRANT', 'player', 'demo', iso),
      makeLedger('dew', 20, 'WELCOME_GRANT', 'player', 'demo', iso),
      makeLedger('petals', 5, 'WELCOME_GRANT', 'player', 'demo', iso),
    ],
    stats: {
      plantCount: 0,
      harvestCount: 0,
      breedCount: 0,
      completedOrders: 0,
      shopPurchaseCount: 0,
      earnedCoins: 0,
    },
    claimed: {},
    xp: 0,
    quests: {},
    social: createDemoSocial(),
  };
  ensureDemoOrders(state);
  return state;
}

function loadDemoState() {
  try {
    const raw = localStorage.getItem(DEMO_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.wallet && Array.isArray(parsed.plots)) {
        parsed.xp = Number.isFinite(parsed.xp) ? parsed.xp : 0;
        parsed.quests = parsed.quests && typeof parsed.quests === 'object' ? parsed.quests : {};
        parsed.social = parsed.social && typeof parsed.social === 'object' ? parsed.social : createDemoSocial();
        ensureDemoOrders(parsed);
        return parsed;
      }
    }
  } catch (e) {
    // 解析失败时重建
  }
  const state = createDemoState();
  saveDemoState(state);
  return state;
}

function ensureDemoOrders(state) {
  const now = Date.now();
  state.orders = Array.isArray(state.orders) ? state.orders : [];
  state.orderTotal = Number.isFinite(state.orderTotal) ? state.orderTotal : state.orders.length;

  for (const order of state.orders) {
    if (order.status === 'ACTIVE' && order.expiresAt && new Date(order.expiresAt).getTime() <= now) {
      order.status = 'EXPIRED';
    }
  }

  const active = state.orders.filter((order) => order.status === 'ACTIVE');
  const activeKeys = new Set(active.map((order) => order.templateKey));

  while (active.length < 3) {
    const start = state.orderTotal % ORDER_TEMPLATES.length;
    let chosen = null;
    for (let i = 0; i < ORDER_TEMPLATES.length; i += 1) {
      const candidate = ORDER_TEMPLATES[(start + i) % ORDER_TEMPLATES.length];
      if (!activeKeys.has(candidate.key)) {
        chosen = candidate;
        break;
      }
    }
    if (!chosen) break;

    const order = {
      id: uid(),
      templateKey: chosen.key,
      title: chosen.title,
      description: chosen.description,
      status: 'ACTIVE',
      rewards: {
        coins: chosen.rewardCoins,
        petals: chosen.rewardPetals,
        stardust: chosen.rewardStardust,
      },
      expiresAt: new Date(now + 24 * 3600 * 1000).toISOString(),
      completedAt: null,
      createdAt: new Date(now).toISOString(),
    };
    state.orders.push(order);
    activeKeys.add(chosen.key);
    active.push(order);
    state.orderTotal += 1;
  }
}

function discoverDemo(state, flowerKey, source) {
  if (!state.discoveries[flowerKey]) {
    state.discoveries[flowerKey] = {
      discoveredAt: new Date().toISOString(),
      firstSource: source,
    };
  }
}

function demoProgress(state, conditionType) {
  const map = {
    PLANT_COUNT: state.stats.plantCount,
    HARVEST_COUNT: state.stats.harvestCount,
    BREED_COUNT: state.stats.breedCount,
    COMPLETE_ORDERS: state.stats.completedOrders,
    DISCOVER_FLOWERS: Object.keys(state.discoveries).length,
    SHOP_PURCHASE_COUNT: state.stats.shopPurchaseCount,
    EARN_COINS: state.stats.earnedCoins,
  };
  return map[conditionType] || 0;
}

function buildDemoView(state) {
  const now = Date.now();
  const iso = new Date(now).toISOString();

  const garden = {
    plots: state.plots.map((plot, index) => {
      if (!plot.job) return { index, job: null };
      const job = plot.job;
      const flower = flowerByKey(job.flowerKey);
      const finishes = new Date(job.finishesAt).getTime();
      return {
        index,
        job: {
          ...job,
          flowerName: flower.name,
          state: now >= finishes ? 'READY' : 'GROWING',
          remainingSeconds: Math.max(0, Math.ceil((finishes - now) / 1000)),
        },
      };
    }),
    flowers: FLOWERS,
  };

  const codexFlowers = FLOWERS.map((flower) => {
    const discovery = state.discoveries[flower.key];
    return {
      ...flower,
      phenotype: phenotypeOf(flower.genes),
      discovered: !!discovery,
      discoveredAt: discovery?.discoveredAt || null,
      firstSource: discovery?.firstSource || null,
    };
  });
  const discoveredCount = codexFlowers.filter((flower) => flower.discovered).length;
  const codex = {
    progress: {
      discovered: discoveredCount,
      total: codexFlowers.length,
      percent: Math.round((discoveredCount / codexFlowers.length) * 100),
    },
    flowers: codexFlowers,
  };

  const achList = ACHIEVEMENTS.map((achievement) => {
    const progress = demoProgress(state, achievement.conditionType);
    const claim = state.claimed[achievement.key];
    return {
      ...achievement,
      progress,
      unlocked: progress >= achievement.target,
      claimed: !!claim,
      claimedAt: claim || null,
      rewards: {
        coins: achievement.rewardCoins,
        petals: achievement.rewardPetals,
        stardust: achievement.rewardStardust,
      },
    };
  });
  const achievements = {
    stats: {
      plantCount: state.stats.plantCount,
      harvestCount: state.stats.harvestCount,
      breedCount: state.stats.breedCount,
      completedOrders: state.stats.completedOrders,
      discoveredFlowers: Object.keys(state.discoveries).length,
      shopPurchaseCount: state.stats.shopPurchaseCount,
      earnedCoins: state.stats.earnedCoins,
    },
    summary: {
      total: achList.length,
      unlocked: achList.filter((item) => item.unlocked).length,
      claimed: achList.filter((item) => item.claimed).length,
    },
    achievements: achList,
  };

  const shop = {
    items: SHOP_ITEMS.map((item) => ({
      ...item,
      flowerName: flowerName(item.flowerKey),
      affordable: state.wallet.coins >= item.price,
    })),
  };

  const breeding = {
    breedingCostCoins: 10,
    blooms: Object.entries(state.blooms)
      .filter(([, quantity]) => quantity > 0)
      .map(([flowerKey, quantity]) => ({
        flowerKey,
        flowerName: flowerName(flowerKey),
        quantity,
      }))
      .sort((a, b) => a.flowerKey.localeCompare(b.flowerKey)),
    seeds: state.seeds
      .filter((seed) => !seed.consumedAt)
      .map((seed) => ({
        ...seed,
        speciesName: flowerName(seed.speciesKey),
        phenotype: seed.phenotype || phenotypeOf(seed.genes),
      })),
    recipes: RECIPES.map((recipe) => ({
      parentAKey: recipe.parentAKey,
      parentAName: flowerName(recipe.parentAKey),
      parentBKey: recipe.parentBKey,
      parentBName: flowerName(recipe.parentBKey),
      offspringKey: recipe.offspringKey,
      offspringName: flowerName(recipe.offspringKey),
    })),
  };

  ensureDemoOrders(state);
  const activeOrders = state.orders
    .filter((order) => order.status === 'ACTIVE')
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.templateKey.localeCompare(b.templateKey))
    .map((order) => {
      const template = ORDER_TEMPLATES.find((item) => item.key === order.templateKey);
      const requirements = (template?.requirements || []).map((req) => {
        const owned = state.blooms[req.flowerKey] || 0;
        return {
          flowerKey: req.flowerKey,
          flowerName: flowerName(req.flowerKey),
          quantity: req.quantity,
          owned,
          ready: owned >= req.quantity,
        };
      });
      const expired = order.expiresAt && new Date(order.expiresAt).getTime() <= now;
      return {
        ...order,
        status: expired ? 'EXPIRED' : order.status,
        requirements,
        canComplete: order.status === 'ACTIVE' && !expired && requirements.every((req) => req.ready),
      };
    });
  const historyOrders = state.orders
    .filter((order) => order.status !== 'ACTIVE')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((order) => ({
      ...order,
      requirements: [],
      canComplete: false,
    }));
  const orders = { activeOrders, history: historyOrders };

  const entries = [...state.ledger].sort(
    (a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id),
  );
  const groupMap = new Map();
  const currencyMap = new Map();
  for (const entry of entries) {
    const key = `${entry.currency}::${entry.reason}`;
    const group = groupMap.get(key) || { currency: entry.currency, reason: entry.reason, totalDelta: 0, count: 0 };
    group.totalDelta += Number(entry.delta);
    group.count += 1;
    groupMap.set(key, group);
    currencyMap.set(entry.currency, (currencyMap.get(entry.currency) || 0) + Number(entry.delta));
  }
  const ledger = {
    entries,
    summary: {
      wallet: { ...state.wallet },
      byCurrency: Array.from(currencyMap.entries())
        .map(([currency, totalDelta]) => ({ currency, totalDelta }))
        .sort((a, b) => a.currency.localeCompare(b.currency)),
      summary: Array.from(groupMap.values()).sort(
        (a, b) => a.currency.localeCompare(b.currency) || a.reason.localeCompare(b.reason),
      ),
    },
  };

  const questsClaimed = state.quests || {};
  const questList = QUESTS.map((quest, index) => {
    const progress = demoProgress(state, quest.conditionType);
    const claim = questsClaimed[quest.key];
    const claimed = !!claim;
    const previousClaimed = QUESTS.slice(0, index).every((prev) => !!questsClaimed[prev.key]);
    const unlocked = claimed || previousClaimed;
    const completed = progress >= quest.target;
    return {
      ...quest,
      progress,
      unlocked,
      current: false,
      claimed,
      claimedAt: claim || null,
      completed,
      canClaim: unlocked && !claimed && completed,
      rewards: {
        xp: quest.rewardXp,
        coins: quest.rewardCoins,
        petals: quest.rewardPetals,
        stardust: quest.rewardStardust,
      },
    };
  });
  let currentQuestKey = null;
  const currentQuest = questList.find((item) => item.unlocked && !item.claimed);
  if (currentQuest) {
    currentQuest.current = true;
    currentQuestKey = currentQuest.key;
  }
  const progression = {
    level: levelInfo(state.xp || 0),
    summary: {
      total: questList.length,
      claimed: questList.filter((item) => item.claimed).length,
      currentQuestKey,
    },
    quests: questList,
  };

  const socialFriends = ((state.social && state.social.friends) || []).map((friend) => {
    const nextWaterAt = friend.wateredAt
      ? new Date(new Date(friend.wateredAt).getTime() + 86400000)
      : null;
    const nextLikeAt = friend.likedAt
      ? new Date(new Date(friend.likedAt).getTime() + 86400000)
      : null;
    return {
      playerId: friend.playerId,
      nickname: friend.nickname,
      friendCode: friend.friendCode,
      level: levelInfo(friend.xp || 0).level,
      xpTotal: friend.xp || 0,
      friendSince: friend.since,
      likeCount: friend.likeCount || 0,
      wateredAt: friend.wateredAt || null,
      likedAt: friend.likedAt || null,
      nextWaterAt: nextWaterAt && nextWaterAt.getTime() > now ? nextWaterAt.toISOString() : null,
      nextLikeAt: nextLikeAt && nextLikeAt.getTime() > now ? nextLikeAt.toISOString() : null,
      canWater: !nextWaterAt || nextWaterAt.getTime() <= now,
      canLike: !nextLikeAt || nextLikeAt.getTime() <= now,
      garden: demoFriendGardenView(friend, now),
    };
  });
  const social = {
    serverTime: iso,
    profile: {
      playerId: 'demo-player',
      nickname: 'Mira',
      friendCode: (state.social && state.social.friendCode) || 'BLM7DEMO',
      level: levelInfo(state.xp || 0).level,
      xpTotal: state.xp || 0,
    },
    friends: socialFriends,
    incomingRequests: [],
    outgoingRequests: [],
  };

  return {
    serverTime: iso,
    wallet: { ...state.wallet },
    garden,
    codex,
    achievements,
    progression,
    social,
    shop,
    breeding,
    orders,
    ledger,
  };
}

// 演示模式操作
const demoActions = {
  plant(index, input) {
    const plot = demoState.plots[index];
    if (!plot) throw new Error('地块不存在');
    if (plot.job) throw new Error('这块地已经种着花了');
    let flowerKey;
    let seedId = null;
    if (input.seedId) {
      const seed = demoState.seeds.find((item) => item.id === input.seedId && !item.consumedAt);
      if (!seed) throw new Error('种子不存在或已使用');
      seed.consumedAt = new Date().toISOString();
      flowerKey = seed.speciesKey;
      seedId = seed.id;
    } else {
      flowerKey = input.flowerKey;
      if (!FLOWER_MAP[flowerKey]) throw new Error('花种不存在');
    }
    const flower = flowerByKey(flowerKey);
    const now = Date.now();
    const growSeconds = demoGrowSeconds(flower);
    plot.job = {
      id: uid(),
      flowerKey,
      seedId,
      startedAt: new Date(now).toISOString(),
      finishesAt: new Date(now + growSeconds * 1000).toISOString(),
      rewardCoins: flower.yieldCoins,
      rewardPetals: flower.yieldPetals,
    };
    demoState.stats.plantCount += 1;
    discoverDemo(demoState, flowerKey, 'PLANT');
    saveDemoState(demoState);
  },

  harvest(index) {
    const plot = demoState.plots[index];
    if (!plot || !plot.job) throw new Error('这块地没有可收获的花');
    const job = plot.job;
    if (Date.now() < new Date(job.finishesAt).getTime()) throw new Error('还没成熟，再等等');
    demoState.wallet.coins += job.rewardCoins;
    demoState.wallet.petals += job.rewardPetals;
    demoState.stats.harvestCount += 1;
    demoState.stats.earnedCoins += job.rewardCoins;
    demoState.blooms[job.flowerKey] = (demoState.blooms[job.flowerKey] || 0) + 1;
    demoState.ledger.push(makeLedger('coins', job.rewardCoins, 'HARVEST', 'growth_job', job.id));
    demoState.ledger.push(makeLedger('petals', job.rewardPetals, 'HARVEST', 'growth_job', job.id));
    discoverDemo(demoState, job.flowerKey, 'HARVEST');
    plot.job = null;
    saveDemoState(demoState);
  },

  buy(itemKey, quantity) {
    const item = SHOP_ITEMS.find((entry) => entry.key === itemKey);
    if (!item) throw new Error('商品不存在');
    const totalCost = item.price * quantity;
    if (demoState.wallet.coins < totalCost) throw new Error('金币不足');
    demoState.wallet.coins -= totalCost;
    demoState.blooms[item.flowerKey] = (demoState.blooms[item.flowerKey] || 0) + quantity;
    demoState.stats.shopPurchaseCount += 1;
    demoState.ledger.push(makeLedger('coins', -totalCost, 'SHOP_PURCHASE', 'shop_item', item.key));
    discoverDemo(demoState, item.flowerKey, 'SHOP');
    saveDemoState(demoState);
  },

  cross(parentAKey, parentBKey) {
    const [a, b] = [parentAKey, parentBKey].sort();
    const flowerA = FLOWER_MAP[a];
    const flowerB = FLOWER_MAP[b];
    if (!flowerA || !flowerB) throw new Error('亲本花种不存在');
    const recipe = RECIPES.find((entry) => entry.parentAKey === a && entry.parentBKey === b);
    let offspringKey;
    if (a === b) {
      offspringKey = a;
      if ((demoState.blooms[a] || 0) < 2) throw new Error('同种自交需要 2 朵花朵库存');
    } else {
      if (!recipe) throw new Error('这两个花种暂未发现杂交配方');
      if ((demoState.blooms[a] || 0) < 1 || (demoState.blooms[b] || 0) < 1) throw new Error('亲本花朵库存不足');
      offspringKey = recipe.offspringKey;
    }
    if (demoState.wallet.coins < 10) throw new Error('金币不足（杂交需要 10 金币）');

    demoState.blooms[a] -= a === b ? 2 : 1;
    if (a !== b) demoState.blooms[b] -= 1;
    demoState.wallet.coins -= 10;

    const pick = (pair) => pair[Math.floor(Math.random() * pair.length)];
    const genes = {
      color: [pick(flowerA.genes.color), pick(flowerB.genes.color)],
      shape: [pick(flowerA.genes.shape), pick(flowerB.genes.shape)],
      scent: [pick(flowerA.genes.scent), pick(flowerB.genes.scent)],
    };
    const seed = {
      id: uid(),
      speciesKey: offspringKey,
      genes,
      phenotype: phenotypeOf(genes),
      parentAKey: a,
      parentBKey: b,
      source: 'BREEDING',
      consumedAt: null,
      createdAt: new Date().toISOString(),
    };
    demoState.seeds.push(seed);
    demoState.stats.breedCount += 1;
    demoState.ledger.push(makeLedger('coins', -10, 'BREEDING_COST', 'seed', seed.id));
    discoverDemo(demoState, offspringKey, 'BREEDING');
    saveDemoState(demoState);
  },

  completeOrder(orderId) {
    ensureDemoOrders(demoState);
    const order = demoState.orders.find((item) => item.id === orderId);
    if (!order) throw new Error('订单不存在');
    if (order.status !== 'ACTIVE') throw new Error('订单已不是进行中状态');
    if (order.expiresAt && new Date(order.expiresAt).getTime() <= Date.now()) throw new Error('订单已过期');
    const template = ORDER_TEMPLATES.find((item) => item.key === order.templateKey);
    const requirements = template?.requirements || [];
    for (const req of requirements) {
      if ((demoState.blooms[req.flowerKey] || 0) < req.quantity) throw new Error('花朵库存不足');
    }
    for (const req of requirements) {
      demoState.blooms[req.flowerKey] -= req.quantity;
    }
    demoState.wallet.coins += order.rewards.coins;
    demoState.wallet.petals += order.rewards.petals;
    demoState.wallet.stardust += order.rewards.stardust;
    demoState.stats.completedOrders += 1;
    demoState.stats.earnedCoins += order.rewards.coins;
    order.status = 'COMPLETED';
    order.completedAt = new Date().toISOString();
    demoState.ledger.push(makeLedger('coins', order.rewards.coins, 'ORDER_REWARD', 'player_order', order.id));
    demoState.ledger.push(makeLedger('petals', order.rewards.petals, 'ORDER_REWARD', 'player_order', order.id));
    if (order.rewards.stardust > 0) {
      demoState.ledger.push(makeLedger('stardust', order.rewards.stardust, 'ORDER_REWARD', 'player_order', order.id));
    }
    ensureDemoOrders(demoState);
    saveDemoState(demoState);
  },

  claimAchievement(key) {
    const achievement = ACHIEVEMENTS.find((item) => item.key === key);
    if (!achievement) throw new Error('成就不存在');
    if (demoState.claimed[key]) throw new Error('该成就奖励已领取');
    const progress = demoProgress(demoState, achievement.conditionType);
    if (progress < achievement.target) throw new Error('成就尚未达成');
    demoState.claimed[key] = new Date().toISOString();
    demoState.wallet.coins += achievement.rewardCoins;
    demoState.wallet.petals += achievement.rewardPetals;
    demoState.wallet.stardust += achievement.rewardStardust;
    if (achievement.rewardCoins > 0) {
      demoState.ledger.push(makeLedger('coins', achievement.rewardCoins, 'ACHIEVEMENT_REWARD', 'achievement', key));
    }
    if (achievement.rewardPetals > 0) {
      demoState.ledger.push(makeLedger('petals', achievement.rewardPetals, 'ACHIEVEMENT_REWARD', 'achievement', key));
    }
    if (achievement.rewardStardust > 0) {
      demoState.ledger.push(makeLedger('stardust', achievement.rewardStardust, 'ACHIEVEMENT_REWARD', 'achievement', key));
    }
    saveDemoState(demoState);
  },

  claimQuest(key) {
    const index = QUESTS.findIndex((item) => item.key === key);
    if (index === -1) throw new Error('主线任务不存在');
    const quest = QUESTS[index];
    if (demoState.quests[key]) throw new Error('该主线奖励已领取');
    const previousClaimed = QUESTS.slice(0, index).every((prev) => !!demoState.quests[prev.key]);
    if (!previousClaimed) throw new Error('请先完成前一个主线任务');
    const progress = demoProgress(demoState, quest.conditionType);
    if (progress < quest.target) throw new Error('主线任务尚未完成');
    demoState.quests[key] = new Date().toISOString();
    demoState.xp = (demoState.xp || 0) + quest.rewardXp;
    demoState.wallet.coins += quest.rewardCoins;
    demoState.wallet.petals += quest.rewardPetals;
    demoState.wallet.stardust += quest.rewardStardust;
    if (quest.rewardCoins > 0) {
      demoState.ledger.push(makeLedger('coins', quest.rewardCoins, 'QUEST_REWARD', 'quest', key));
    }
    if (quest.rewardPetals > 0) {
      demoState.ledger.push(makeLedger('petals', quest.rewardPetals, 'QUEST_REWARD', 'quest', key));
    }
    if (quest.rewardStardust > 0) {
      demoState.ledger.push(makeLedger('stardust', quest.rewardStardust, 'QUEST_REWARD', 'quest', key));
    }
    saveDemoState(demoState);
  },

  sendFriendRequest(friendCode) {
    const code = String(friendCode || '').trim().toUpperCase();
    if (!code) throw new Error('请输入好友码');
    if (code === demoState.social.friendCode) throw new Error('不能添加自己为好友');
    if (demoState.social.friends.some((friend) => friend.friendCode.toUpperCase() === code)) {
      throw new Error('你们已经是好友了');
    }
    const candidate = (demoState.social.candidates || []).find(
      (item) => item.friendCode.toUpperCase() === code,
    );
    if (!candidate) throw new Error('未找到该好友码对应的玩家（演示码：MIRA2026）');
    demoState.social.friends.push(
      createDemoFriend(
        candidate.id,
        candidate.nickname,
        candidate.friendCode,
        candidate.xp,
        candidate.likeCount,
        candidate.entries,
      ),
    );
    saveDemoState(demoState);
  },

  waterFriend(friendId) {
    const friend = demoState.social.friends.find((item) => item.playerId === friendId);
    if (!friend) throw new Error('好友不存在');
    const now = Date.now();
    if (friend.wateredAt && now - new Date(friend.wateredAt).getTime() < 86400000) {
      throw new Error('今天已经给这位好友浇过水了');
    }
    friend.wateredAt = new Date(now).toISOString();
    for (const plot of friend.garden.plots) {
      if (!plot.job) continue;
      const finishes = new Date(plot.job.finishesAt).getTime();
      if (finishes > now) {
        plot.job.finishesAt = new Date(Math.max(now, finishes - 60000)).toISOString();
      }
    }
    saveDemoState(demoState);
  },

  likeFriend(friendId) {
    const friend = demoState.social.friends.find((item) => item.playerId === friendId);
    if (!friend) throw new Error('好友不存在');
    const now = Date.now();
    if (friend.likedAt && now - new Date(friend.likedAt).getTime() < 86400000) {
      throw new Error('今天已经给这位好友点过赞了');
    }
    friend.likedAt = new Date(now).toISOString();
    friend.likeCount = (friend.likeCount || 0) + 1;
    saveDemoState(demoState);
  },

  removeFriend(friendId) {
    demoState.social.friends = demoState.social.friends.filter(
      (item) => item.playerId !== friendId,
    );
    saveDemoState(demoState);
  },
};
