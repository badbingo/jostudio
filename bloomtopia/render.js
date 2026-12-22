// 页面渲染
function rarityClass(rarity) {
  return { COMMON: 'gray', UNCOMMON: 'green', RARE: 'blue', LEGENDARY: 'gold' }[rarity] || 'gray';
}

function renderWallet(wallet) {
  if (!wallet) return '<span class="wallet-chip">未连接</span>';
  const items = [
    ['coins', '金币', wallet.coins],
    ['petals', '花瓣', wallet.petals],
    ['dew', '露水', wallet.dew],
    ['stardust', '星尘', wallet.stardust],
  ];
  return items
    .map(
      ([key, label, value]) =>
        `<span class="wallet-chip"><span class="wallet-dot dot-${key}"></span>${label} ${esc(value)}</span>`,
    )
    .join('');
}

function renderGarden(view, mode) {
  const flowers = view.garden.flowers || [];
  const strip = flowers
    .map(
      (flower) => `<div class="flower-pill">${avatarHtml(flower.key)}<div><div><strong>${esc(flower.name)}</strong> <span class="muted tiny">${esc(formatDuration(flower.growSeconds))}</span></div><div class="muted tiny">金币 ${esc(flower.yieldCoins)} · 花瓣 ${esc(flower.yieldPetals)}</div></div></div>`,
    )
    .join('');

  const plots = (view.garden.plots || [])
    .map((plot) => {
      const index = plot.index;
      if (!plot.job) {
        const options = flowers
          .map(
            (flower) =>
              `<option value="${esc(flower.key)}">${esc(flower.name)}（${esc(formatDuration(flower.growSeconds))}）</option>`,
          )
          .join('');
        return `<div class="card plot-card empty">
          <div class="plot-top"><span class="plot-index">地块 ${index + 1}</span><span class="badge gray">空地</span></div>
          <select data-plot-flower="${index}">${options}</select>
          <button class="primary-btn small-btn" data-action="plant" data-plot="${index}">播种</button>
        </div>`;
      }

      const job = plot.job;
      const started = new Date(job.startedAt).getTime();
      const finishes = new Date(job.finishesAt).getTime();
      const now = currentNow();
      const remaining = Math.max(0, finishes - now);
      const total = Math.max(1, finishes - started);
      const percent = Math.min(100, Math.max(0, ((now - started) / total) * 100));
      const ready = remaining <= 0;
      return `<div class="card plot-card${ready ? ' ready' : ''}" data-job-started="${started}" data-job-finishes="${finishes}">
        <div class="plot-top"><span class="plot-index">地块 ${index + 1}</span><span class="badge ${ready ? 'green' : 'gold'}">${ready ? '可收获' : '生长中'}</span></div>
        <div class="flower-head">${avatarHtml(job.flowerKey)}<div><strong>${esc(job.flowerName || flowerName(job.flowerKey))}</strong><div class="muted tiny">${job.seedId ? '来自种子 · ' : ''}奖励：金币 ${esc(job.rewardCoins)} / 花瓣 ${esc(job.rewardPetals)}</div></div></div>
        <div class="progress"><div class="progress-fill" style="width:${percent}%"></div></div>
        <div class="row between">
          <span class="countdown muted tiny">${ready ? '已成熟，可收获' : formatRemaining(remaining)}</span>
          <button class="primary-btn small-btn" data-action="harvest" data-plot="${index}" ${ready ? '' : 'disabled'}>收获</button>
        </div>
      </div>`;
    })
    .join('');

  const note =
    mode === 'demo'
      ? '<div class="note">演示模式：所有数据保存在当前浏览器；为方便体验，生长时间已缩短为 3–10 秒。</div>'
      : '<div class="note">API 模式：正在连接后端接口；页面只发送请求，不包含任何服务端源码。</div>';

  return `<div class="section-head"><div><h2>我的花园</h2><p>播种 → 等待成熟 → 收获花朵，用于杂交和完成订单</p></div></div>
    ${note}
    <div class="flower-strip">${strip}</div>
    <div class="grid grid-3">${plots}</div>`;
}

function renderCodex(view) {
  const progress = view.codex.progress || { discovered: 0, total: 0, percent: 0 };
  const cards = (view.codex.flowers || [])
    .map((flower) => {
      const phenotype = flower.phenotype || phenotypeOf(flower.genes);
      const discovered = !!flower.discovered;
      const source = flower.firstSource
        ? SOURCE_LABELS[flower.firstSource] || flower.firstSource
        : '';
      return `<div class="card codex-card${discovered ? '' : ' locked'}">
        <div class="row between">
          <div class="flower-head">${avatarHtml(flower.key)}<div><strong>${esc(flower.name)}</strong><div class="muted tiny">${esc(flower.key)}</div></div></div>
          <span class="badge ${discovered ? 'green' : 'gray'}">${discovered ? '已收录' : '未解锁'}</span>
        </div>
        <div class="row" style="margin-top:8px">
          <span class="badge ${rarityClass(flower.rarity)}">${esc(RARITY_LABELS[flower.rarity] || flower.rarity)}</span>
          <span class="muted tiny">${esc(formatDuration(flower.growSeconds))}</span>
          <span class="muted tiny">金币 ${esc(flower.yieldCoins)} · 花瓣 ${esc(flower.yieldPetals)}</span>
        </div>
        <p class="muted tiny" style="margin:8px 0 0">${esc(flower.description || '')}</p>
        ${geneTags(flower.genes, phenotype)}
        <div class="muted tiny" style="margin-top:8px">${
          discovered
            ? `解锁来源：${esc(source)} · ${esc(formatTime(flower.discoveredAt))}`
            : '解锁方式：播种、收获、杂交或商店购买'
        }</div>
      </div>`;
    })
    .join('');

  return `<div class="section-head"><div><h2>花种图鉴</h2><p>已收录 ${esc(progress.discovered)} / ${esc(progress.total)} 种花（${esc(progress.percent)}%）</p></div></div>
    <div class="card subtle" style="margin-bottom:14px"><div class="progress"><div class="progress-fill" style="width:${Number(progress.percent) || 0}%"></div></div></div>
    <div class="grid grid-3">${cards}</div>`;
}

function renderAchievements(view) {
  const data = view.achievements || {};
  const stats = data.stats || {};
  const statBoxes = [
    ['播种', stats.plantCount],
    ['收获', stats.harvestCount],
    ['杂交', stats.breedCount],
    ['完成订单', stats.completedOrders],
    ['图鉴收录', stats.discoveredFlowers],
    ['商店购买', stats.shopPurchaseCount],
    ['累计金币', stats.earnedCoins],
  ]
    .map(
      ([label, value]) =>
        `<div class="stat-box"><strong>${esc(value ?? 0)}</strong><span>${esc(label)}</span></div>`,
    )
    .join('');

  const cards = (data.achievements || [])
    .map((item) => {
      const target = Number(item.target) || 1;
      const progress = Number(item.progress) || 0;
      const percent = Math.min(100, Math.round((progress / target) * 100));
      const badge = item.claimed
        ? '<span class="badge green">已领取</span>'
        : item.unlocked
          ? '<span class="badge gold">可领取</span>'
          : '<span class="badge gray">进行中</span>';
      const button =
        item.unlocked && !item.claimed
          ? `<button class="primary-btn small-btn" data-action="claim" data-key="${esc(item.key)}">领取奖励</button>`
          : '';
      return `<div class="card ach-card${item.claimed ? ' claimed' : ''}">
        <div class="row between"><strong>${esc(item.title)}</strong>${badge}</div>
        <div class="muted tiny">${esc(item.description || '')}</div>
        <div class="progress"><div class="progress-fill" style="width:${percent}%"></div></div>
        <div class="ach-progress-row"><span>进度 ${esc(progress)} / ${esc(target)}</span><span>${
          item.claimed ? `领取于 ${esc(formatTime(item.claimedAt))}` : `${percent}%`
        }</span></div>
        <div class="row between">${rewardChips(item.rewards)}${button}</div>
      </div>`;
    })
    .join('');

  const summary = data.summary || { total: 0, unlocked: 0, claimed: 0 };
  return `<div class="section-head"><div><h2>成就</h2><p>已解锁 ${esc(summary.unlocked)} 个 · 已领取 ${esc(summary.claimed)} 个 / 共 ${esc(summary.total)} 个</p></div></div>
    <div class="stats-grid">${statBoxes}</div>
    <div class="grid grid-3">${cards}</div>`;
}

function renderProgression(view) {
  const data = view.progression || {};
  const level = data.level || { level: 1, xpTotal: 0, xpInLevel: 0, xpToNext: 100, percent: 0 };
  const summary = data.summary || { total: 0, claimed: 0, currentQuestKey: null };

  const levelCard = `<div class="card subtle" style="margin-bottom:14px">
    <div class="row between">
      <div><h2 style="margin:0">Lv.${esc(level.level)}</h2><div class="muted tiny">累计经验 ${esc(level.xpTotal)} · 当前等级经验 ${esc(level.xpInLevel)}${level.xpToNext ? ` / ${esc(level.xpToNext)}` : '（已满级）'}</div></div>
      <span class="badge gold">${esc(level.percent)}%</span>
    </div>
    <div class="progress" style="margin-top:10px"><div class="progress-fill" style="width:${Number(level.percent) || 0}%"></div></div>
    <div class="muted tiny" style="margin-top:8px">主线已领取 ${esc(summary.claimed)} / ${esc(summary.total)} 个 · 按顺序完成主线任务获得经验与奖励</div>
  </div>`;

  const cards = (data.quests || [])
    .map((quest) => {
      const target = Number(quest.target) || 1;
      const progress = Number(quest.progress) || 0;
      const percent = Math.min(100, Math.round((progress / target) * 100));
      const badge = quest.claimed
        ? '<span class="badge green">已领取</span>'
        : !quest.unlocked
          ? '<span class="badge gray">未解锁</span>'
          : quest.canClaim
            ? '<span class="badge gold">可领取</span>'
            : '<span class="badge blue">进行中</span>';
      const button =
        quest.unlocked && !quest.claimed && quest.canClaim
          ? `<button class="primary-btn small-btn" data-action="claim-quest" data-key="${esc(quest.key)}">领取奖励</button>`
          : '';
      return `<div class="card ach-card${quest.claimed ? ' claimed' : ''}${quest.unlocked ? '' : ' locked'}">
        <div class="row between"><strong>第 ${esc(quest.chapter)} 章 · ${esc(quest.title)}</strong>${badge}</div>
        <div class="muted tiny">${esc(quest.description || '')}</div>
        <div class="progress"><div class="progress-fill" style="width:${percent}%"></div></div>
        <div class="ach-progress-row"><span>进度 ${esc(progress)} / ${esc(target)}</span><span>${
          quest.claimed ? `领取于 ${esc(formatTime(quest.claimedAt))}` : `${percent}%`
        }</span></div>
        <div class="row between">${rewardChips(quest.rewards)}${button}</div>
      </div>`;
    })
    .join('');

  return `<div class="section-head"><div><h2>主线任务</h2><p>等级由累计经验决定，主线任务按章节顺序解锁</p></div></div>
    ${levelCard}
    <div class="grid grid-3">${cards}</div>`;
}

function renderSocial(view) {
  const data = view.social || {};
  const profile = data.profile || { nickname: '', friendCode: '-', level: 1, xpTotal: 0 };
  const friends = data.friends || [];
  const incoming = data.incomingRequests || [];
  const outgoing = data.outgoingRequests || [];

  const requestHtml = (item, incomingFlag) => `<div class="card subtle" style="padding:12px">
    <div class="row between">
      <div><strong>${esc(item.nickname)}</strong> <span class="badge blue">Lv.${esc(item.level)}</span><div class="muted tiny">好友码 ${esc(item.friendCode)} · ${esc(formatTime(item.createdAt))}</div></div>
      ${incomingFlag ? `<div class="row"><button class="primary-btn small-btn" data-action="accept-friend" data-request="${esc(item.id)}">同意</button><button class="ghost-btn small-btn" data-action="reject-friend" data-request="${esc(item.id)}">拒绝</button></div>` : '<span class="badge gold">等待对方同意</span>'}
    </div>
  </div>`;

  const incomingHtml = incoming.length
    ? `<div class="stack" style="gap:8px">${incoming.map((item) => requestHtml(item, true)).join('')}</div>`
    : '<div class="empty-state">暂无收到的好友请求</div>';
  const outgoingHtml = outgoing.length
    ? `<div class="stack" style="gap:8px">${outgoing.map((item) => requestHtml(item, false)).join('')}</div>`
    : '';

  const friendCards = friends.length
    ? friends.map((friend) => {
        const plots = (friend.garden?.plots || [])
          .map((plot) => {
            const job = plot.job;
            const label = job ? flowerName(job.flowerKey) : '空地';
            const cls = job ? (job.state === 'READY' ? ' ready' : ' growing') : '';
            return `<div class="friend-plot${cls}" title="${esc(label)}${job && job.remainingSeconds ? ` · 剩余 ${esc(formatRemaining(job.remainingSeconds * 1000))}` : ''}">${esc(label)}</div>`;
          })
          .join('');
        const waterLabel = friend.canWater ? '浇水' : '已浇水';
        const likeLabel = friend.canLike ? `点赞 (${esc(friend.likeCount || 0)})` : `已点赞 (${esc(friend.likeCount || 0)})`;
        return `<div class="card">
          <div class="row between">
            <div><strong>${esc(friend.nickname)}</strong> <span class="badge blue">Lv.${esc(friend.level)}</span></div>
            <span class="badge gray">${esc(friend.friendCode)}</span>
          </div>
          <div class="muted tiny" style="margin-top:4px">花园：生长中 ${esc(friend.garden?.growingCount ?? 0)} · 可收获 ${esc(friend.garden?.readyCount ?? 0)} · 获赞 ${esc(friend.likeCount ?? 0)}</div>
          <div class="friend-plots">${plots}</div>
          <div class="row between" style="margin-top:10px">
            <div class="row">
              <button class="primary-btn small-btn" data-action="water-friend" data-friend="${esc(friend.playerId)}" ${friend.canWater ? '' : 'disabled'}>${waterLabel}</button>
              <button class="ghost-btn small-btn" data-action="like-friend" data-friend="${esc(friend.playerId)}" ${friend.canLike ? '' : 'disabled'}>${likeLabel}</button>
            </div>
            <button class="ghost-btn small-btn" data-action="remove-friend" data-friend="${esc(friend.playerId)}" data-name="${esc(friend.nickname)}">删除</button>
          </div>
          ${friend.canWater ? '' : `<div class="muted tiny" style="margin-top:6px">下次浇水：${esc(formatTime(friend.nextWaterAt))}</div>`}
          ${friend.canLike ? '' : `<div class="muted tiny" style="margin-top:2px">下次点赞：${esc(formatTime(friend.nextLikeAt))}</div>`}
        </div>`;
      }).join('')
    : '<div class="empty-state">还没有好友，输入好友码添加第一位花匠吧。</div>';

  return `<div class="section-head"><div><h2>好友</h2><p>添加好友、访问对方花园、每天浇水加速花朵成长与点赞</p></div></div>
    <div class="card subtle" style="margin-bottom:14px">
      <div class="row between">
        <div><strong>${esc(profile.nickname || '我')}</strong> <span class="badge blue">Lv.${esc(profile.level || 1)}</span><div class="muted tiny">我的好友码：<strong>${esc(profile.friendCode)}</strong></div></div>
        <span class="badge green">共 ${esc(friends.length)} 位好友</span>
      </div>
      <div class="row" style="margin-top:12px">
        <input id="friend-code-input" type="text" placeholder="输入好友码，例如 BLM5VX34" maxlength="32" style="flex:1" />
        <button class="primary-btn small-btn" data-action="send-friend-request">添加好友</button>
      </div>
      <div class="muted tiny" style="margin-top:6px">演示模式可用好友码 MIRA2026 体验添加好友。</div>
    </div>
    ${incoming.length ? `<div class="card" style="margin-bottom:14px"><h4 style="margin-bottom:10px">收到的好友请求</h4>${incomingHtml}</div>` : ''}
    ${outgoing.length ? `<div class="card" style="margin-bottom:14px"><h4 style="margin-bottom:10px">发出的好友请求</h4>${outgoingHtml}</div>` : ''}
    <div class="grid grid-2">${friendCards}</div>`;
}

function renderShop(view) {
  const cards = (view.shop.items || [])
    .map((item) => {
      const price = Number(item.price);
      const affordable =
        item.affordable !== undefined
          ? item.affordable
          : view.wallet.coins >= price;
      return `<div class="card">
        <div class="flower-head">${avatarHtml(item.flowerKey)}<div><strong>${esc(item.name)}</strong><div class="muted tiny">${esc(item.description || '')}</div></div></div>
        <div class="row between" style="margin-top:12px">
          <div><span class="badge gold">${esc(price)} 金币</span>${affordable ? '' : ' <span class="badge red">余额不足</span>'}</div>
          <div class="row">
            <input type="number" min="1" max="99" value="1" style="width:72px" data-buy-qty="${esc(item.key)}" />
            <button class="primary-btn small-btn" data-action="buy" data-item="${esc(item.key)}">购买</button>
          </div>
        </div>
      </div>`;
    })
    .join('');

  return `<div class="section-head"><div><h2>商店</h2><p>用金币购买基础花朵，直接进入杂交库存</p></div></div>
    <div class="grid grid-2">${cards}</div>`;
}

function renderBreeding(view) {
  const breeding = view.breeding || {};
  const blooms = breeding.blooms || [];
  const seeds = breeding.seeds || [];
  const recipes = breeding.recipes || [];

  const bloomHtml = blooms.length
    ? `<div class="row">${blooms
        .map(
          (item) =>
            `<div class="flower-pill">${avatarHtml(item.flowerKey)}<div><strong>${esc(item.flowerName)}</strong><div class="muted tiny">库存 ${esc(item.quantity)}</div></div></div>`,
        )
        .join('')}</div>`
    : '<div class="empty-state">暂无花朵库存，先去花园收获或在商店购买。</div>';

  const options = blooms
    .map(
      (item) =>
        `<option value="${esc(item.flowerKey)}">${esc(item.flowerName)}（库存 ${esc(item.quantity)}）</option>`,
    )
    .join('');

  const recipeHtml = recipes
    .map(
      (recipe) =>
        `<div class="row"><span class="badge green">${esc(recipe.parentAName)}</span><span class="muted">×</span><span class="badge green">${esc(recipe.parentBName)}</span><span class="muted">→</span><span class="badge gold">${esc(recipe.offspringName)}</span></div>`,
    )
    .join('');

  const seedHtml = seeds.length
    ? `<div class="grid grid-2">${seeds
        .map((seed) => {
          const phenotype = seed.phenotype || phenotypeOf(seed.genes);
          return `<div class="card subtle">
            <div class="row between">
              <div class="flower-head">${avatarHtml(seed.speciesKey)}<div><strong>${esc(seed.speciesName)}</strong><div class="muted tiny">亲本：${esc(flowerName(seed.parentAKey))} × ${esc(flowerName(seed.parentBKey))}</div></div></div>
              <span class="badge blue">种子</span>
            </div>
            ${geneTags(seed.genes, phenotype)}
            <div class="row between" style="margin-top:10px">
              <span class="muted tiny">获得于 ${esc(formatTime(seed.createdAt))}</span>
              <button class="primary-btn small-btn" data-action="plant-seed" data-seed="${esc(seed.id)}">播种到空地</button>
            </div>
          </div>`;
        })
        .join('')}</div>`
    : '<div class="empty-state">还没有种子，先选两个亲本杂交吧。</div>';

  return `<div class="section-head"><div><h2>遗传与杂交</h2><p>消耗亲本花朵各 1 朵 + ${esc(breeding.breedingCostCoins ?? 10)} 金币，子代随机继承双亲等位基因</p></div></div>
    <div class="card" style="margin-bottom:14px"><h4 style="margin-bottom:10px">花朵库存</h4>${bloomHtml}</div>
    <div class="split" style="margin-bottom:14px">
      <div class="card form-card">
        <h4>选择亲本杂交</h4>
        <label class="muted tiny">亲本 A<select id="cross-a">${options}</select></label>
        <label class="muted tiny">亲本 B<select id="cross-b">${options}</select></label>
        <div class="row between">
          <span class="muted tiny">同种自交需要 2 朵库存</span>
          <button class="primary-btn small-btn" data-action="cross" ${blooms.length ? '' : 'disabled'}>开始杂交</button>
        </div>
      </div>
      <div class="card stack">
        <h4>已知杂交配方</h4>
        <div class="stack" style="gap:8px">${recipeHtml || '<div class="muted tiny">暂无配方</div>'}</div>
        <div class="muted tiny">不同物种杂交需要命中配方；同物种自交可保持物种并重组基因。</div>
      </div>
    </div>
    <div class="section-head"><div><h2 style="font-size:17px">我的种子</h2><p>种子只能播种一次，播种后会长出对应花种</p></div></div>
    ${seedHtml}`;
}

function renderOrders(view) {
  const active = view.orders.activeOrders || [];
  const history = view.orders.history || [];

  const activeHtml = active.length
    ? `<div class="grid grid-2">${active
        .map((order) => {
          const expired =
            order.status === 'EXPIRED' ||
            (order.expiresAt && new Date(order.expiresAt).getTime() <= currentNow());
          const reqs = (order.requirements || [])
            .map(
              (req) =>
                `<div class="row between"><span>${esc(req.flowerName)} ×${esc(req.quantity)}</span><span class="badge ${req.ready ? 'green' : 'gray'}">${esc(req.owned)} / ${esc(req.quantity)}${req.ready ? ' 已集齐' : ''}</span></div>`,
            )
            .join('');
          return `<div class="card stack">
            <div class="row between">
              <div><strong>${esc(order.title)}</strong><div class="muted tiny">${esc(order.description || '')}</div></div>
              <span class="badge ${expired ? 'red' : 'green'}">${expired ? '已过期' : '进行中'}</span>
            </div>
            <div class="stack" style="gap:6px">${reqs}</div>
            <div class="row between">${rewardChips(order.rewards)}<button class="primary-btn small-btn" data-action="complete-order" data-order="${esc(order.id)}" ${order.canComplete && !expired ? '' : 'disabled'}>交付订单</button></div>
            <div class="muted tiny">过期时间：${esc(formatTime(order.expiresAt))}</div>
          </div>`;
        })
        .join('')}</div>`
    : '<div class="empty-state">暂无进行中的订单。</div>';

  const historyRows = history.length
    ? history
        .slice(0, 15)
        .map(
          (order) => `<tr>
            <td>${esc(order.title || order.templateKey)}</td>
            <td><span class="badge ${order.status === 'COMPLETED' ? 'green' : 'gray'}">${esc(STATUS_LABELS[order.status] || order.status)}</span></td>
            <td>${esc(formatTime(order.completedAt || order.createdAt))}</td>
            <td>${esc(order.rewards?.coins ?? '-')} 金币 / ${esc(order.rewards?.petals ?? '-')} 花瓣</td>
          </tr>`,
        )
        .join('')
    : '<tr><td colspan="4" class="muted">暂无历史订单</td></tr>';

  return `<div class="section-head"><div><h2>花艺订单</h2><p>订单板自动维护 3 个进行中订单，集齐花朵后交付领取金币、花瓣与星尘</p></div></div>
    ${activeHtml}
    <div class="section-head" style="margin-top:22px"><div><h2 style="font-size:17px">历史订单</h2><p>已完成与已过期的订单</p></div></div>
    <div class="table-wrap"><table>
      <thead><tr><th>订单</th><th>状态</th><th>时间</th><th>奖励</th></tr></thead>
      <tbody>${historyRows}</tbody>
    </table></div>`;
}

function renderLedger(view) {
  const summary = view.ledger.summary || {};
  const wallet = view.wallet || {};

  const byCurrency = (summary.byCurrency || [])
    .map(
      (row) =>
        `<div class="row between"><span>${esc(CURRENCY_LABELS[row.currency] || row.currency)}</span><strong>${esc(row.totalDelta)}</strong></div>`,
    )
    .join('');

  const summaryRows = (summary.summary || [])
    .map(
      (row) => `<tr>
        <td>${esc(CURRENCY_LABELS[row.currency] || row.currency)}</td>
        <td>${esc(REASON_LABELS[row.reason] || row.reason)}</td>
        <td class="${Number(row.totalDelta) >= 0 ? 'delta-pos' : 'delta-neg'}">${Number(row.totalDelta) >= 0 ? '+' : ''}${esc(row.totalDelta)}</td>
        <td>${esc(row.count)}</td>
      </tr>`,
    )
    .join('');

  const entries = (view.ledger.entries || [])
    .map(
      (entry) => `<tr>
        <td>${esc(formatTime(entry.createdAt))}</td>
        <td>${esc(CURRENCY_LABELS[entry.currency] || entry.currency)}</td>
        <td class="${Number(entry.delta) >= 0 ? 'delta-pos' : 'delta-neg'}">${Number(entry.delta) >= 0 ? '+' : ''}${esc(entry.delta)}</td>
        <td>${esc(REASON_LABELS[entry.reason] || entry.reason)}</td>
        <td class="muted">${esc(entry.refType || '-')}${entry.refId ? ' · ' + esc(String(entry.refId).slice(0, 12)) : ''}</td>
      </tr>`,
    )
    .join('');

  return `<div class="section-head"><div><h2>账本</h2><p>所有钱包变动都会写入流水；账本累计与钱包余额保持一致</p></div></div>
    <div class="split" style="margin-bottom:14px">
      <div class="card stack">
        <h4>按币种核对</h4>
        <div class="stack" style="gap:8px">${byCurrency || '<span class="muted tiny">暂无流水</span>'}</div>
        <div class="muted tiny">钱包余额：金币 ${esc(wallet.coins)} · 花瓣 ${esc(wallet.petals)} · 露水 ${esc(wallet.dew)} · 星尘 ${esc(wallet.stardust)}</div>
      </div>
      <div class="table-wrap"><table>
        <thead><tr><th>币种</th><th>原因</th><th>累计</th><th>笔数</th></tr></thead>
        <tbody>${summaryRows || '<tr><td colspan="4" class="muted">暂无汇总</td></tr>'}</tbody>
      </table></div>
    </div>
    <div class="table-wrap"><table>
      <thead><tr><th>时间</th><th>币种</th><th>变动</th><th>原因</th><th>关联</th></tr></thead>
      <tbody>${entries || '<tr><td colspan="5" class="muted">暂无流水</td></tr>'}</tbody>
    </table></div>`;
}
