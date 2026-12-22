// 页面状态、事件与操作
let mode = localStorage.getItem('bloomtopia-mode') === 'api' ? 'api' : 'demo';
let demoState = mode === 'demo' ? loadDemoState() : null;
let view = null;
let activeTab = 'garden';
let busy = false;
let apiError = null;
let toastTimer = null;

function currentNow() {
  return Date.now() + (mode === 'api' ? apiAdapter.serverOffset : 0);
}

function toast(message, isError = false) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.className = `toast${isError ? ' error' : ''}`;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.add('hidden');
  }, 2600);
}

async function reload() {
  if (mode === 'demo') {
    if (!demoState) demoState = loadDemoState();
    ensureDemoOrders(demoState);
    saveDemoState(demoState);
    view = buildDemoView(demoState);
    apiError = null;
    return;
  }

  if (!apiAdapter.token) {
    view = null;
    apiError = '请先连接后端（游客登录）';
    return;
  }

  try {
    view = await apiAdapter.loadAll();
    apiError = null;
  } catch (err) {
    view = null;
    apiError = err.message || '加载失败';
    if (apiError.includes('登录已过期') || apiError.includes('未授权')) {
      apiAdapter.token = null;
      sessionStorage.removeItem('bloomtopia-token');
    }
  }
}

function renderContent() {
  const content = document.getElementById('content');
  if (!view) {
    content.innerHTML = `<div class="card" style="max-width:560px;margin:30px auto;text-align:center">
      <h2 style="margin-bottom:8px">连接后端 API</h2>
      <p class="muted">当前处于 API 模式。填写后端地址并游客登录后即可测试真实接口；演示模式无需后端。</p>
      ${apiError ? `<p class="api-status">${esc(apiError)}</p>` : ''}
      <button class="primary-btn" data-action="open-api">配置并连接</button>
    </div>`;
    return;
  }

  const renderers = {
    garden: () => renderGarden(view, mode),
    codex: () => renderCodex(view),
    achievements: () => renderAchievements(view),
    progression: () => renderProgression(view),
    shop: () => renderShop(view),
    breeding: () => renderBreeding(view),
    orders: () => renderOrders(view),
    social: () => renderSocial(view),
    ledger: () => renderLedger(view),
  };
  content.innerHTML = (renderers[activeTab] || renderers.garden)();
  if (activeTab === 'garden') tickTimers();
}

function render() {
  document.getElementById('wallet').innerHTML = renderWallet(view ? view.wallet : null);
  document.getElementById('btn-mode-demo').classList.toggle('active', mode === 'demo');
  document.getElementById('btn-mode-api').classList.toggle('active', mode === 'api');
  document.getElementById('btn-reset-demo').style.display = mode === 'demo' ? '' : 'none';
  document.querySelectorAll('#tabs .tab-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === activeTab);
  });
  renderContent();
}

function tickTimers() {
  if (!view || activeTab !== 'garden') return;
  const now = currentNow();
  document.querySelectorAll('[data-job-finishes]').forEach((el) => {
    const finishes = Number(el.dataset.jobFinishes);
    const started = Number(el.dataset.jobStarted);
    const remaining = Math.max(0, finishes - now);
    const total = Math.max(1, finishes - started);
    const percent = Math.min(100, Math.max(0, ((now - started) / total) * 100));
    const countdown = el.querySelector('.countdown');
    const bar = el.querySelector('.progress-fill');
    const btn = el.querySelector('[data-action="harvest"]');
    const badge = el.querySelector('.plot-top .badge');
    if (countdown) {
      countdown.textContent = remaining > 0 ? formatRemaining(remaining) : '已成熟，可收获';
    }
    if (bar) bar.style.width = `${percent}%`;
    if (btn) btn.disabled = remaining > 0;
    if (remaining <= 0) {
      el.classList.add('ready');
      if (badge) {
        badge.textContent = '可收获';
        badge.className = 'badge green';
      }
    }
  });
}

async function runAction(fn, successMessage) {
  if (busy) return;
  busy = true;
  try {
    await fn();
    if (mode === 'demo') saveDemoState(demoState);
    await reload();
    if (mode === 'api' && !view) {
      throw new Error(apiError || '操作后刷新失败');
    }
    render();
    if (successMessage) toast(successMessage);
  } catch (err) {
    toast(err.message || '操作失败', true);
    if (mode === 'demo') {
      view = buildDemoView(demoState);
      render();
    }
  } finally {
    busy = false;
  }
}

async function switchMode(nextMode) {
  if (mode === nextMode) return;
  mode = nextMode;
  localStorage.setItem('bloomtopia-mode', mode);
  if (mode === 'demo' && !demoState) {
    demoState = loadDemoState();
  }
  await reload();
  render();
  if (mode === 'api' && !view) openApiModal();
}

function openApiModal() {
  document.getElementById('api-base').value = apiAdapter.base;
  document.getElementById('api-device').value = apiAdapter.deviceId;
  document.getElementById('api-status').textContent = apiError || '';
  document.getElementById('api-modal').classList.remove('hidden');
}

function closeApiModal() {
  document.getElementById('api-modal').classList.add('hidden');
}

async function connectApi() {
  const base = document.getElementById('api-base').value.trim();
  const device = document.getElementById('api-device').value.trim();
  const status = document.getElementById('api-status');
  if (!base) {
    status.textContent = '请填写 API Base URL';
    return;
  }
  if (!device) {
    status.textContent = '请填写游客设备 ID';
    return;
  }

  apiAdapter.base = base;
  apiAdapter.deviceId = device;
  apiAdapter.token = null;
  sessionStorage.removeItem('bloomtopia-token');
  localStorage.setItem('bloomtopia-api-base', base);
  localStorage.setItem('bloomtopia-device-id', device);
  status.textContent = '正在连接...';

  try {
    await apiAdapter.login();
    await reload();
    if (!view) throw new Error(apiError || '连接失败');
    closeApiModal();
    render();
    toast('已连接后端');
  } catch (err) {
    status.textContent = err.message || '连接失败';
    toast(err.message || '连接失败', true);
  }
}

document.getElementById('tabs').addEventListener('click', (event) => {
  const btn = event.target.closest('[data-tab]');
  if (!btn) return;
  activeTab = btn.dataset.tab;
  render();
});

document.getElementById('btn-mode-demo').addEventListener('click', () => switchMode('demo'));
document.getElementById('btn-mode-api').addEventListener('click', () => switchMode('api'));
document.getElementById('btn-settings').addEventListener('click', openApiModal);
document.getElementById('btn-api-close').addEventListener('click', closeApiModal);
document.getElementById('btn-api-connect').addEventListener('click', connectApi);

document.getElementById('btn-refresh').addEventListener('click', async () => {
  await reload();
  render();
  if (mode === 'api' && !view) {
    toast(apiError || '请先连接后端', true);
  } else {
    toast('已刷新');
  }
});

document.getElementById('btn-reset-demo').addEventListener('click', () => {
  if (!window.confirm('确定重置演示数据吗？本地进度会清空。')) return;
  localStorage.removeItem(DEMO_KEY);
  demoState = createDemoState();
  saveDemoState(demoState);
  view = buildDemoView(demoState);
  render();
  toast('演示数据已重置');
});

document.getElementById('content').addEventListener('click', async (event) => {
  const btn = event.target.closest('[data-action]');
  if (!btn || busy) return;
  const action = btn.dataset.action;

  try {
    if (action === 'open-api') {
      openApiModal();
      return;
    }

    if (action === 'plant') {
      const index = Number(btn.dataset.plot);
      const select = document.querySelector(`select[data-plot-flower="${index}"]`);
      const flowerKey = select ? select.value : '';
      if (!flowerKey) throw new Error('请选择花种');
      await runAction(async () => {
        if (mode === 'demo') demoActions.plant(index, { flowerKey });
        else await apiAdapter.plant(index, { flowerKey });
      }, '播种成功');
      return;
    }

    if (action === 'harvest') {
      const index = Number(btn.dataset.plot);
      await runAction(async () => {
        if (mode === 'demo') demoActions.harvest(index);
        else await apiAdapter.harvest(index);
      }, '收获成功，奖励已入账');
      return;
    }

    if (action === 'buy') {
      const itemKey = btn.dataset.item;
      const input = document.querySelector(`input[data-buy-qty="${itemKey}"]`);
      const quantity = Math.max(1, Math.min(99, Number(input ? input.value : 1)));
      await runAction(async () => {
        if (mode === 'demo') demoActions.buy(itemKey, quantity);
        else await apiAdapter.buy(itemKey, quantity);
      }, '购买成功');
      return;
    }

    if (action === 'cross') {
      const a = document.getElementById('cross-a')?.value;
      const b = document.getElementById('cross-b')?.value;
      if (!a || !b) throw new Error('请先获得花朵库存并选择亲本');
      await runAction(async () => {
        if (mode === 'demo') demoActions.cross(a, b);
        else await apiAdapter.cross(a, b);
      }, '杂交成功，获得新种子');
      return;
    }

    if (action === 'plant-seed') {
      const seedId = btn.dataset.seed;
      const emptyPlot = (view?.garden?.plots || []).find((plot) => !plot.job);
      if (!emptyPlot) throw new Error('没有空地块，请先收获成熟的花');
      await runAction(async () => {
        if (mode === 'demo') demoActions.plant(emptyPlot.index, { seedId });
        else await apiAdapter.plant(emptyPlot.index, { seedId });
      }, '种子已播种');
      return;
    }

    if (action === 'complete-order') {
      const orderId = btn.dataset.order;
      await runAction(async () => {
        if (mode === 'demo') demoActions.completeOrder(orderId);
        else await apiAdapter.completeOrder(orderId);
      }, '订单完成，奖励已发放');
      return;
    }

    if (action === 'claim') {
      const key = btn.dataset.key;
      await runAction(async () => {
        if (mode === 'demo') demoActions.claimAchievement(key);
        else await apiAdapter.claimAchievement(key);
      }, '成就奖励已领取');
      return;
    }

    if (action === 'claim-quest') {
      const key = btn.dataset.key;
      await runAction(async () => {
        if (mode === 'demo') demoActions.claimQuest(key);
        else await apiAdapter.claimQuest(key);
      }, '主线奖励已领取');
      return;
    }

    if (action === 'send-friend-request') {
      const input = document.getElementById('friend-code-input');
      const code = input ? input.value.trim() : '';
      if (!code) throw new Error('请输入好友码');
      await runAction(async () => {
        if (mode === 'demo') demoActions.sendFriendRequest(code);
        else await apiAdapter.sendFriendRequest(code);
      }, mode === 'demo' ? '演示好友已添加' : '好友请求已发送');
      return;
    }

    if (action === 'accept-friend') {
      const id = btn.dataset.request;
      await runAction(async () => {
        if (mode === 'api') await apiAdapter.acceptFriendRequest(id);
      }, '已同意好友请求');
      return;
    }

    if (action === 'reject-friend') {
      const id = btn.dataset.request;
      await runAction(async () => {
        if (mode === 'api') await apiAdapter.rejectFriendRequest(id);
      }, '已拒绝好友请求');
      return;
    }

    if (action === 'remove-friend') {
      const friendId = btn.dataset.friend;
      const friendName = btn.dataset.name || '该好友';
      if (!window.confirm(`确定删除好友「${friendName}」吗？`)) return;
      await runAction(async () => {
        if (mode === 'demo') demoActions.removeFriend(friendId);
        else await apiAdapter.removeFriend(friendId);
      }, '已删除好友');
      return;
    }

    if (action === 'water-friend') {
      const friendId = btn.dataset.friend;
      await runAction(async () => {
        if (mode === 'demo') demoActions.waterFriend(friendId);
        else await apiAdapter.waterFriend(friendId);
      }, '浇水成功，好友花朵加速 60 秒');
      return;
    }

    if (action === 'like-friend') {
      const friendId = btn.dataset.friend;
      await runAction(async () => {
        if (mode === 'demo') demoActions.likeFriend(friendId);
        else await apiAdapter.likeFriend(friendId);
      }, '点赞成功');
    }
  } catch (err) {
    toast(err.message || '操作失败', true);
  }
});

setInterval(tickTimers, 500);

(async function init() {
  if (mode === 'demo' && !demoState) {
    demoState = loadDemoState();
  }
  await reload();
  render();
  if (mode === 'api' && !view) {
    openApiModal();
  }
})();
