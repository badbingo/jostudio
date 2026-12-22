// API 模式：只通过 HTTP 调用本地/远程后端，不包含任何后端源码
const apiAdapter = {
  base: localStorage.getItem('bloomtopia-api-base') || 'http://localhost:3000/v1',
  token: sessionStorage.getItem('bloomtopia-token') || null,
  deviceId:
    localStorage.getItem('bloomtopia-device-id') ||
    `web-${Math.random().toString(36).slice(2, 10)}`,
  serverOffset: 0,

  async request(method, path, body) {
    const url = this.base.replace(/\/+$/, '') + path;
    let res;
    try {
      res = await fetch(url, {
        method,
        headers: {
          ...(body ? { 'content-type': 'application/json' } : {}),
          ...(this.token ? { authorization: `Bearer ${this.token}` } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch (err) {
      throw new Error('无法连接后端，请确认 API 地址可访问');
    }

    let data = null;
    try {
      data = await res.json();
    } catch (err) {
      data = null;
    }

    if (!res.ok) {
      if (res.status === 401) {
        throw new Error('登录已过期或未授权，请重新连接后端');
      }
      const message = data?.message;
      const text = Array.isArray(message)
        ? message.join('；')
        : message || `请求失败（${res.status}）`;
      throw new Error(text);
    }

    if (data?.serverTime) {
      this.serverOffset = new Date(data.serverTime).getTime() - Date.now();
    }
    return data;
  },

  async login() {
    const data = await this.request('POST', '/auth/guest', {
      deviceId: this.deviceId,
    });
    this.token = data.accessToken;
    sessionStorage.setItem('bloomtopia-token', this.token);
    return data;
  },

  async loadAll() {
    if (!this.token) {
      throw new Error('请先连接后端（游客登录）');
    }

    const [
      walletRes,
      garden,
      codex,
      achievements,
      progression,
      social,
      shop,
      breeding,
      orders,
      history,
      ledger,
      summary,
    ] = await Promise.all([
      this.request('GET', '/economy/wallet'),
      this.request('GET', '/garden'),
      this.request('GET', '/codex'),
      this.request('GET', '/achievements'),
      this.request('GET', '/progression'),
      this.request('GET', '/social/friends'),
      this.request('GET', '/economy/shop'),
      this.request('GET', '/breeding'),
      this.request('GET', '/orders'),
      this.request('GET', '/orders/history?limit=20'),
      this.request('GET', '/economy/ledger?limit=50'),
      this.request('GET', '/economy/ledger/summary'),
    ]);

    const w = walletRes.wallet;
    return {
      serverTime: new Date().toISOString(),
      wallet: {
        coins: Number(w.coins),
        dew: w.dew,
        petals: Number(w.petals),
        stardust: w.stardust,
      },
      garden: {
        plots: garden.plots,
        flowers: garden.flowers,
      },
      codex,
      achievements,
      progression,
      social,
      shop,
      breeding,
      orders: {
        activeOrders: orders.activeOrders || [],
        history: history.orders || [],
      },
      ledger: {
        entries: ledger.entries || [],
        summary,
      },
    };
  },

  async plant(index, input) {
    await this.request('POST', `/garden/plots/${index}/plant`, input);
  },

  async harvest(index) {
    await this.request('POST', `/garden/plots/${index}/harvest`);
  },

  async buy(itemKey, quantity) {
    await this.request(
      'POST',
      `/economy/shop/${encodeURIComponent(itemKey)}/buy`,
      { quantity },
    );
  },

  async cross(parentAKey, parentBKey) {
    await this.request('POST', '/breeding/cross', {
      parentAKey,
      parentBKey,
    });
  },

  async completeOrder(id) {
    await this.request(
      'POST',
      `/orders/${encodeURIComponent(id)}/complete`,
      {},
    );
  },

  async claimAchievement(key) {
    await this.request(
      'POST',
      `/achievements/${encodeURIComponent(key)}/claim`,
      {},
    );
  },

  async claimQuest(key) {
    await this.request(
      'POST',
      `/progression/quests/${encodeURIComponent(key)}/claim`,
      {},
    );
  },

  async sendFriendRequest(friendCode) {
    await this.request('POST', '/social/friends/requests', { friendCode });
  },

  async acceptFriendRequest(id) {
    await this.request(
      'POST',
      `/social/friends/requests/${encodeURIComponent(id)}/accept`,
      {},
    );
  },

  async rejectFriendRequest(id) {
    await this.request(
      'POST',
      `/social/friends/requests/${encodeURIComponent(id)}/reject`,
      {},
    );
  },

  async removeFriend(playerId) {
    await this.request(
      'DELETE',
      `/social/friends/${encodeURIComponent(playerId)}`,
    );
  },

  async waterFriend(playerId) {
    await this.request(
      'POST',
      `/social/friends/${encodeURIComponent(playerId)}/water`,
      {},
    );
  },

  async likeFriend(playerId) {
    await this.request(
      'POST',
      `/social/friends/${encodeURIComponent(playerId)}/like`,
      {},
    );
  },
};
