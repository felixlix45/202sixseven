/**
 * 2027 Arcade Hub UI Controller
 * Manages the floating retention HUD strip, reward toasts, and the 6-tab
 * 8-Bit Arcade Hub dialog (Advent Gifts, Explorer Passport, Town Customizer,
 * Global Sky Wish Lanterns, Timezone Midnight Hopper, and 8-Bit Postcard).
 *
 * Uses strictly safe DOM creation (`textContent`, never `innerHTML`) for all
 * dynamic and user-supplied text.
 */

import {
  PASSPORT_STAMPS,
  WEATHER_CATALOG,
  PROP_CATALOG,
  HOPPER_ZONES,
} from './retention-store.js';
import {
  POSTCARD_RATIOS,
  DEFAULT_POSTCARD_RATIO,
  getPostcardRatio,
  composePostcardCanvas,
  downloadPostcard,
  sharePostcard,
} from './postcard.js';

const TAB_IDS = ['advent', 'passport', 'town', 'lanterns', 'zones', 'postcard'];

const VILLAGER_COAT_COLORS = [
  { hex: '#ff3b7f', label: 'Neon Pink' },
  { hex: '#00f5ff', label: 'Electric Cyan' },
  { hex: '#ffe600', label: 'Arcade Gold' },
  { hex: '#39ff14', label: 'Lime Glow' },
  { hex: '#c85cff', label: 'Violet Spark' },
  { hex: '#ff7a00', label: 'Holiday Orange' },
];

const VILLAGER_HAT_OPTIONS = [
  { id: 'santa', label: 'SANTA', unlockHint: '' },
  { id: 'beanie', label: 'BEANIE', unlockHint: '' },
  { id: 'crown', label: 'CROWN', unlockHint: 'DAY 3' },
  { id: 'elf', label: 'ELF', unlockHint: 'DAY 6' },
];

const LANTERN_COLORS = [
  { idx: 0, hex: '#ffaa33', label: 'Amber Gold' },
  { idx: 1, hex: '#ff5c8a', label: 'Rose Pink' },
  { idx: 2, hex: '#00f5ff', label: 'Neon Cyan' },
  { idx: 3, hex: '#ffe600', label: 'Star Yellow' },
];

const TARGET_UTC_2027_MS = Date.UTC(2027, 0, 1, 0, 0, 0);
const TOAST_DURATION_MS = 3400;

function el(tag, className = '', attrs = null) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (attrs) {
    for (const [key, value] of Object.entries(attrs)) {
      if (value === undefined || value === null || value === false) continue;
      if (value === true) {
        node.setAttribute(key, '');
      } else {
        node.setAttribute(key, String(value));
      }
    }
  }
  return node;
}

function formatDurationMs(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const hh = String(hours).padStart(2, '0');
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  return days > 0 ? `${days}d ${hh}:${mm}:${ss}` : `${hh}:${mm}:${ss}`;
}

function formatRelativeTime(createdAtMs, nowMs) {
  const diffSec = Math.max(0, Math.floor((nowMs - createdAtMs) / 1000));
  if (diffSec < 60) return 'JUST NOW';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m AGO`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h AGO`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d AGO`;
}

export class RetentionHubController {
  constructor({
    store,
    globalSky,
    fireworks,
    music,
    jokes,
    audio,
    getNowMs,
    getRealNowMs,
    getTargetMidnightMs,
    getTargetUtcBaseMs,
    getSelectedTzKey,
    getSelectedTzLabel,
    getIsCelebrating,
    getCountdownText,
    selectTimezone,
    triggerPreviewMidnight,
    getCanvases,
    announce,
    onClose,
    onBeforeOpen,
    unlockAllAdvent = false,
  } = {}) {
    this._store = store;
    this._globalSky = globalSky;
    this._fireworks = fireworks;
    this._music = music;
    this._jokes = jokes;
    this._audio = audio;

    this._getNowMs = typeof getNowMs === 'function' ? getNowMs : () => Date.now();
    this._getRealNowMs =
      typeof getRealNowMs === 'function' ? getRealNowMs : this._getNowMs;
    this._getTargetMidnightMs =
      typeof getTargetMidnightMs === 'function'
        ? getTargetMidnightMs
        : () => TARGET_UTC_2027_MS;
    this._getTargetUtcBaseMs =
      typeof getTargetUtcBaseMs === 'function'
        ? getTargetUtcBaseMs
        : () => TARGET_UTC_2027_MS;
    this._getSelectedTzKey =
      typeof getSelectedTzKey === 'function' ? getSelectedTzKey : () => '0';
    this._getSelectedTzLabel =
      typeof getSelectedTzLabel === 'function' ? getSelectedTzLabel : () => 'UTC';
    this._getIsCelebrating =
      typeof getIsCelebrating === 'function' ? getIsCelebrating : () => false;
    this._getCountdownText =
      typeof getCountdownText === 'function' ? getCountdownText : () => '';
    this._selectTimezone =
      typeof selectTimezone === 'function' ? selectTimezone : () => {};
    this._triggerPreviewMidnight =
      typeof triggerPreviewMidnight === 'function' ? triggerPreviewMidnight : () => {};
    this._getCanvases =
      typeof getCanvases === 'function' ? getCanvases : () => ({});
    this._announce = typeof announce === 'function' ? announce : () => {};
    this._onClose = typeof onClose === 'function' ? onClose : null;
    this._onBeforeOpen = typeof onBeforeOpen === 'function' ? onBeforeOpen : null;
    this._unlockAllAdvent = Boolean(unlockAllAdvent);

    this._open = false;
    this._activeTab = 'advent';
    this._lastTriggerEl = null;
    this._toastTimer = null;
    this._postcardCanvas = null;

    // Preserve active form drafts across live store/SSE updates
    const initialVillager = this._store ? this._store.getState().customVillager : {};
    this._villagerDraft = {
      enabled: Boolean(initialVillager.enabled),
      name: initialVillager.name || 'VIP',
      greeting: initialVillager.greeting || 'HAPPY 2027!',
      coat: initialVillager.coat || '#ff3b7f',
      hat: initialVillager.hat || 'santa',
    };
    this._wishDraft = {
      name: '',
      wish: '',
      colorIdx: 0,
    };

    // Query DOM nodes
    this._backdropEl = document.getElementById('arcade-hub-backdrop');
    this._dialogEl = document.getElementById('arcade-hub');
    this._closeBtnEl = document.getElementById('btn-arcade-hub-close');
    this._hubStarsCountEl = document.getElementById('arcade-hub-stars-count');

    this._hudStarsBtnEl = document.getElementById('btn-hud-stars');
    this._hudStarsCountEl = document.getElementById('hud-stars-count');
    this._hudLiveBtnEl = document.getElementById('btn-hud-live');
    this._hudLiveCountEl = document.getElementById('hud-live-count');
    this._hubTriggerBtnEl = document.getElementById('btn-arcade-hub');
    this._hubBadgeEl = document.getElementById('hub-badge');

    this._toastEl = document.getElementById('retention-toast');
    this._toastIconEl = document.getElementById('toast-icon');
    this._toastTitleEl = document.getElementById('toast-title');
    this._toastSubEl = document.getElementById('toast-sub');

    this._tabBtns = new Map();
    this._panels = new Map();
    for (const tabId of TAB_IDS) {
      const btn = document.getElementById(`tab-btn-${tabId}`);
      const panel = document.getElementById(`panel-${tabId}`);
      if (btn) this._tabBtns.set(tabId, btn);
      if (panel) this._panels.set(tabId, panel);
    }

    // Dynamic sub-containers so forms keep focus across live updates
    this._snowStatEl = null;
    this._snowCountEl = null;
    this._snowMeterBarEl = null;
    this._snowMeterFillEl = null;
    this._snowPlowBtnEl = null;
    this._townWeatherContainer = null;
    this._townPropsContainer = null;
    this._townVillagerContainer = null;
    this._villagerHatBtns = new Map();
    this._villagerSwatchBtns = new Map();
    this._villagerEnabledInput = null;
    this._villagerNameInput = null;
    this._villagerGreetingInput = null;

    this._lanternLiveMetaEl = null;
    this._lanternRemoteToggleEl = null;
    this._lanternFeedEl = null;
    this._lanternStatusEl = null;
    this._wishNameInput = null;
    this._wishTextInput = null;
    this._wishColorBtns = new Map();

    this._zoneRowEls = new Map();

    this._postcardRatio = DEFAULT_POSTCARD_RATIO;
    this._postcardPreviewWrapEl = null;
    this._postcardImgEl = null;
    this._postcardStatusEl = null;
    this._postcardResBadgeEl = null;
    this._postcardRatioBtns = new Map();
    this._postcardPreviewUrl = null;

    this._unsubscribeStore = null;

    this._bindEvents();
    this.updateTopHud();
  }

  _bindEvents() {
    if (this._hubTriggerBtnEl) {
      this._hubTriggerBtnEl.addEventListener('click', () => {
        this._lastTriggerEl = this._hubTriggerBtnEl;
        this.toggle(this._activeTab);
      });
    }

    if (this._hudStarsBtnEl) {
      this._hudStarsBtnEl.addEventListener('click', () => {
        this._lastTriggerEl = this._hudStarsBtnEl;
        if (this._open && this._activeTab === 'town') {
          this.close({ restoreFocus: true });
        } else {
          this.open('town');
        }
      });
    }

    if (this._hudLiveBtnEl) {
      this._hudLiveBtnEl.addEventListener('click', () => {
        this._lastTriggerEl = this._hudLiveBtnEl;
        if (this._open && this._activeTab === 'lanterns') {
          this.close({ restoreFocus: true });
        } else {
          this.open('lanterns');
        }
      });
    }

    if (this._closeBtnEl) {
      this._closeBtnEl.addEventListener('click', () => {
        this.close({ restoreFocus: true });
      });
    }

    if (this._backdropEl) {
      this._backdropEl.addEventListener('click', (e) => {
        if (e.target === this._backdropEl) {
          this.close({ restoreFocus: true });
        }
      });
    }

    for (const [tabId, btn] of this._tabBtns.entries()) {
      btn.addEventListener('click', () => {
        this.setActiveTab(tabId);
      });
      btn.addEventListener('keydown', (e) => {
        this._handleTabKeydown(e, tabId);
      });
    }

    if (this._store && typeof this._store.subscribe === 'function') {
      this._unsubscribeStore = this._store.subscribe(() => {
        this.updateTopHud();
        if (!this._open) return;
        this._refreshActiveTabDynamic();
      });
    }
  }

  _handleTabKeydown(e, currentTabId) {
    const idx = TAB_IDS.indexOf(currentTabId);
    if (idx === -1) return;

    let targetIdx = -1;
    if (e.key === 'ArrowRight') {
      targetIdx = (idx + 1) % TAB_IDS.length;
    } else if (e.key === 'ArrowLeft') {
      targetIdx = (idx - 1 + TAB_IDS.length) % TAB_IDS.length;
    } else if (e.key === 'Home') {
      targetIdx = 0;
    } else if (e.key === 'End') {
      targetIdx = TAB_IDS.length - 1;
    }

    if (targetIdx === -1) return;
    e.preventDefault();
    const nextTabId = TAB_IDS[targetIdx];
    this.setActiveTab(nextTabId);
    const nextBtn = this._tabBtns.get(nextTabId);
    if (nextBtn) nextBtn.focus();
  }

  isOpen() {
    return this._open;
  }

  getActiveTab() {
    return this._activeTab;
  }

  open(tabId = null) {
    if (this._onBeforeOpen) {
      this._onBeforeOpen();
    }

    const nextTab = TAB_IDS.includes(tabId) ? tabId : this._activeTab;
    this._open = true;

    if (this._backdropEl) {
      this._backdropEl.hidden = false;
    }
    if (this._hubTriggerBtnEl) {
      this._hubTriggerBtnEl.setAttribute('aria-expanded', 'true');
      this._hubTriggerBtnEl.classList.add('is-open');
    }

    // Sync villager draft from persisted state when opening
    if (this._store) {
      const v = this._store.getState().customVillager;
      this._villagerDraft = { ...v };
    }

    this.updateTopHud();
    this.setActiveTab(nextTab, { forceRender: true });

    if (this._closeBtnEl) {
      this._closeBtnEl.focus();
    }
  }

  close({ restoreFocus = false } = {}) {
    if (!this._open) return;
    this._open = false;

    if (this._backdropEl) {
      this._backdropEl.hidden = true;
    }
    if (this._hubTriggerBtnEl) {
      this._hubTriggerBtnEl.setAttribute('aria-expanded', 'false');
      this._hubTriggerBtnEl.classList.remove('is-open');
    }

    const focusTarget = restoreFocus ? this._lastTriggerEl || this._hubTriggerBtnEl : null;
    if (focusTarget && typeof focusTarget.focus === 'function') {
      focusTarget.focus();
    }
    this._lastTriggerEl = null;

    if (this._onClose) {
      this._onClose();
    }
  }

  toggle(tabId = null) {
    if (this._open) {
      if (tabId && tabId !== this._activeTab && TAB_IDS.includes(tabId)) {
        this.setActiveTab(tabId);
      } else {
        this.close({ restoreFocus: true });
      }
    } else {
      this.open(tabId);
    }
  }

  setActiveTab(tabId, { forceRender = false } = {}) {
    if (!TAB_IDS.includes(tabId)) return;
    const changed = tabId !== this._activeTab;
    this._activeTab = tabId;

    for (const id of TAB_IDS) {
      const selected = id === tabId;
      const btn = this._tabBtns.get(id);
      const panel = this._panels.get(id);
      if (btn) {
        btn.setAttribute('aria-selected', String(selected));
        btn.setAttribute('tabindex', selected ? '0' : '-1');
      }
      if (panel) {
        panel.hidden = !selected;
      }
    }

    const activeBtn = this._tabBtns.get(tabId);
    if (activeBtn && typeof activeBtn.scrollIntoView === 'function') {
      try {
        activeBtn.scrollIntoView({ behavior: 'auto', block: 'nearest', inline: 'nearest' });
      } catch {
        // Ignore on older environments
      }
    }

    if (changed || forceRender) {
      if (tabId === 'town' && this._store) {
        this._villagerDraft = { ...this._store.getState().customVillager };
      }
      this._renderTab(tabId);
    }
  }

  showToast({ icon = '★', title = '', sub = '' } = {}, durationMs = TOAST_DURATION_MS) {
    if (!this._toastEl) return;

    if (this._toastTimer) {
      clearTimeout(this._toastTimer);
      this._toastTimer = null;
    }

    if (this._toastIconEl) this._toastIconEl.textContent = icon;
    if (this._toastTitleEl) this._toastTitleEl.textContent = title;
    if (this._toastSubEl) {
      this._toastSubEl.textContent = sub;
      this._toastSubEl.hidden = !sub;
    }

    // Retrigger animation cleanly
    this._toastEl.hidden = true;
    void this._toastEl.offsetWidth;
    this._toastEl.hidden = false;

    this._toastTimer = setTimeout(() => {
      if (this._toastEl) {
        this._toastEl.hidden = true;
      }
      this._toastTimer = null;
    }, durationMs);
  }

  updateTopHud() {
    if (this._store) {
      const s = this._store.getState();
      const starsStr = String(s.stars);
      if (this._hudStarsCountEl) this._hudStarsCountEl.textContent = starsStr;
      if (this._hubStarsCountEl) this._hubStarsCountEl.textContent = starsStr;

      const overview = this._store.getAdventOverview(
        this._getRealNowMs(),
        this._unlockAllAdvent
      );
      if (this._hubBadgeEl) {
        if (overview.readyCount > 0) {
          this._hubBadgeEl.textContent = String(overview.readyCount);
          this._hubBadgeEl.hidden = false;
        } else {
          this._hubBadgeEl.hidden = true;
        }
      }
      if (this._fireworks && typeof this._fireworks.setHasUnclaimedAdvent === 'function') {
        this._fireworks.setHasUnclaimedAdvent(overview.readyCount > 0);
      }
    }

    if (this._globalSky) {
      const skyState = this._globalSky.getState();
      if (this._hudLiveCountEl) {
        this._hudLiveCountEl.textContent = String(skyState.liveCount || 1);
      }
      if (this._hudLiveBtnEl) {
        this._hudLiveBtnEl.classList.toggle('is-offline', !skyState.connected);
        this._hudLiveBtnEl.setAttribute(
          'title',
          skyState.connected
            ? `${skyState.liveCount} online in Global Sky — Click for Wishes`
            : 'Local sky mode (offline) — Click for Wishes'
        );
      }
    }
  }

  updateLiveTick() {
    if (!this._open) return;
    if (this._activeTab === 'zones') {
      this._updateZoneCountdowns();
    } else if (this._activeTab === 'town') {
      this._updateTownSnowStatus();
    } else if (this._activeTab === 'advent') {
      // Refresh Advent countdown labels gently if any days are locked
      const lockedButtons = this._panels
        .get('advent')
        ?.querySelectorAll('[data-advent-unlock-ms]');
      if (lockedButtons && lockedButtons.length > 0) {
        const nowMs = this._getRealNowMs();
        let anyUnlockedNow = false;
        lockedButtons.forEach((btn) => {
          const unlockMs = Number(btn.dataset.adventUnlockMs);
          if (!Number.isFinite(unlockMs)) return;
          const remaining = unlockMs - nowMs;
          if (remaining <= 0) {
            anyUnlockedNow = true;
          } else {
            btn.textContent = `🔒 ${formatDurationMs(remaining)}`;
          }
        });
        if (anyUnlockedNow) {
          this.updateTopHud();
          this._renderAdventTab();
        }
      }
    }
  }

  refreshLanterns() {
    if (!this._open || this._activeTab !== 'lanterns') return;
    this._updateLanternDynamic();
  }

  refreshAll() {
    this.updateTopHud();
    if (this._open) {
      this._refreshActiveTabDynamic();
    }
  }

  claimNextReadyAdvent() {
    if (!this._store) return null;
    const overview = this._store.getAdventOverview(
      this._getRealNowMs(),
      this._unlockAllAdvent
    );
    const nextReady = overview.days.find((d) => d.ready);
    if (!nextReady) {
      this.open('advent');
      return null;
    }
    return this._claimAdventDay(nextReady.day);
  }

  _claimAdventDay(dayNum) {
    if (!this._store) return null;
    const res = this._store.claimAdventDay(
      dayNum,
      this._getRealNowMs(),
      this._unlockAllAdvent
    );
    if (!res.ok) {
      if (res.locked) {
        this.showToast({
          icon: '🔒',
          title: `GIFT #${dayNum} LOCKED`,
          sub: `Opens in ${formatDurationMs(res.msUntilUnlock || 0)}`,
        });
      }
      return res;
    }

    const entry = res.entry;
    if (this._audio && typeof this._audio.playGiftUnwrap === 'function') {
      this._audio.playGiftUnwrap();
    }

    this.showToast({
      icon: '🎁',
      title: `${entry.dateLabel}: ${entry.title}`,
      sub: entry.rewardLabel,
    });
    this._announce(`Unwrapped ${entry.title}! ${entry.rewardLabel}`);

    if (
      entry.rewardType === 'pattern' &&
      this._fireworks &&
      typeof this._fireworks.launchAt === 'function'
    ) {
      const w = window.innerWidth || 800;
      const h = window.innerHeight || 600;
      this._fireworks.launchAt(w * 0.5, h * 0.24, entry.rewardValue, 2.2);
    }

    return res;
  }

  _refreshActiveTabDynamic() {
    switch (this._activeTab) {
      case 'advent':
        this._renderAdventTab();
        break;
      case 'passport':
        this._renderPassportTab();
        break;
      case 'town':
        this._updateTownSnowStatus();
        this._renderTownWeatherGrid();
        this._renderTownPropsGrid();
        this._syncVillagerHatUnlocks();
        break;
      case 'lanterns':
        this._updateLanternDynamic();
        break;
      case 'zones':
        this._renderZonesTab();
        break;
      case 'postcard':
        // Do not blow away snapshot on unrelated store updates
        break;
      default:
        break;
    }
  }

  _renderTab(tabId) {
    switch (tabId) {
      case 'advent':
        this._renderAdventTab();
        break;
      case 'passport':
        this._renderPassportTab();
        break;
      case 'town':
        this._renderTownTab();
        break;
      case 'lanterns':
        this._renderLanternsTab();
        break;
      case 'zones':
        this._renderZonesTab();
        break;
      case 'postcard':
        this._renderPostcardTab();
        break;
      default:
        break;
    }
  }

  // ==================== TAB 1: ADVENT CALENDAR ====================
  _renderAdventTab() {
    const panel = this._panels.get('advent');
    if (!panel || !this._store) return;

    const overview = this._store.getAdventOverview(
      this._getRealNowMs(),
      this._unlockAllAdvent
    );

    const frag = document.createDocumentFragment();
    const intro = el('p', 'customizer-heading');
    intro.textContent = this._unlockAllAdvent
      ? `DEC 25–31 GIFTS (PREVIEW UNLOCKED) · ${overview.claimedCount}/${overview.total} CLAIMED`
      : `DEC 25–31 GIFTS · ${overview.claimedCount}/${overview.total} CLAIMED`;
    intro.style.marginBottom = '10px';
    frag.appendChild(intro);

    const grid = el('div', 'advent-grid');

    for (const day of overview.days) {
      const card = el('article', 'advent-card');
      if (day.claimed) card.classList.add('is-claimed');
      else if (day.ready) card.classList.add('is-ready');
      else card.classList.add('is-locked');

      const tag = el('span', 'advent-day-tag');
      tag.textContent = `DAY ${day.day} · ${day.dateLabel}`;

      const title = el('h3', 'advent-card-title');
      title.textContent = day.title;

      const reward = el('p');
      reward.textContent = day.rewardLabel;

      const btn = el('button', 'advent-reward-btn', { type: 'button' });
      if (day.claimed) {
        btn.textContent = '✓ CLAIMED';
        btn.disabled = true;
      } else if (day.ready) {
        btn.textContent = `🎁 UNWRAP (+${day.stars}★)`;
        btn.addEventListener('click', () => {
          this._claimAdventDay(day.day);
        });
      } else {
        btn.textContent = `🔒 ${formatDurationMs(day.msUntilUnlock)}`;
        btn.dataset.adventUnlockMs = String(day.unlockUtcMs);
        btn.disabled = true;
      }

      card.append(tag, title, reward, btn);
      grid.appendChild(card);
    }

    frag.appendChild(grid);
    panel.replaceChildren(frag);
  }

  // ==================== TAB 2: EXPLORER PASSPORT ====================
  _renderPassportTab() {
    const panel = this._panels.get('passport');
    if (!panel || !this._store) return;

    const s = this._store.getState();
    const earnedSet = new Set(s.earnedStamps);
    const earnedCount = earnedSet.size;
    const total = PASSPORT_STAMPS.length;
    const pct = total > 0 ? Math.round((earnedCount / total) * 100) : 0;
    const hasAll = earnedCount >= total;

    const frag = document.createDocumentFragment();

    const progress = el('div', 'passport-progress');
    const progressLabel = el('div');
    progressLabel.textContent = `EXPLORER STAMPS: ${earnedCount} / ${total} (${pct}%)`;
    const bar = el('div', 'passport-progress-bar', {
      role: 'progressbar',
      'aria-valuemin': '0',
      'aria-valuemax': String(total),
      'aria-valuenow': String(earnedCount),
    });
    const fill = el('span', 'passport-progress-fill');
    fill.style.width = `${pct}%`;
    bar.appendChild(fill);
    progress.append(progressLabel, bar);
    frag.appendChild(progress);

    const grid = el('div', 'passport-grid');
    for (const stamp of PASSPORT_STAMPS) {
      const earned = earnedSet.has(stamp.id);
      const card = el('article', `stamp-card${earned ? ' is-earned' : ''}`);

      const top = el('div');
      top.textContent = `${earned ? stamp.icon : '☐'} ${stamp.title}`;

      const hint = el('div');
      hint.textContent = stamp.is360 ? `360° · ${stamp.hint}` : stamp.hint;

      const status = el('div');
      status.style.color = earned ? 'var(--neon-lime)' : 'var(--neon-gold)';
      status.textContent = earned ? '✓ STAMPED' : `+${stamp.stars}★`;

      card.append(top, hint, status);
      grid.appendChild(card);
    }
    frag.appendChild(grid);

    const banner = el('div', 'finale-banner', { hidden: !hasAll });
    if (hasAll) {
      const bannerText = el('div');
      bannerText.textContent = '★ 12/12 COMPLETE! GOLDEN RAINBOW FINALE UNLOCKED FREE! ★';
      bannerText.style.marginBottom = '8px';

      const activateBtn = el('button', 'pixel-btn btn-gold', { type: 'button' });
      const alreadyActive = s.weather === 'golden';
      activateBtn.textContent = alreadyActive
        ? '👑 GOLDEN FINALE ACTIVE'
        : '👑 ACTIVATE GOLDEN FINALE';
      activateBtn.addEventListener('click', () => {
        const res = this._store.unlockOrSelectWeather('golden');
        if (res.ok) {
          if (this._audio && typeof this._audio.playAchievementChime === 'function') {
            this._audio.playAchievementChime();
          }
          this.showToast({
            icon: '👑',
            title: 'GOLDEN FINALE ACTIVE!',
            sub: 'Gold sparkle snow & rainbow roofs enabled!',
          });
          this._announce('Golden Rainbow Finale weather activated!');
        }
      });

      banner.append(bannerText, activateBtn);
    }
    frag.appendChild(banner);

    panel.replaceChildren(frag);
  }

  // ==================== TAB 3: TOWN CUSTOMIZER ====================
  _renderTownTab() {
    const panel = this._panels.get('town');
    if (!panel || !this._store) return;

    const frag = document.createDocumentFragment();

    // Plaza Snowdrifts section
    const snowSection = el('section', 'customizer-section');
    const snowHeading = el('h3', 'customizer-heading');
    snowHeading.textContent = '❄ PLAZA SNOWDRIFTS';
    const snowCard = this._buildTownSnowCard();
    snowSection.append(snowHeading, snowCard);

    // Weather section
    const weatherSection = el('section', 'customizer-section');
    const weatherHeading = el('h3', 'customizer-heading');
    weatherHeading.textContent = '⛅ SKY WEATHER';
    this._townWeatherContainer = el('div', 'upgrade-grid');
    weatherSection.append(weatherHeading, this._townWeatherContainer);

    // Plaza Upgrades section
    const propsSection = el('section', 'customizer-section');
    const propsHeading = el('h3', 'customizer-heading');
    propsHeading.textContent = '🏘 PLAZA UPGRADES';
    this._townPropsContainer = el('div', 'upgrade-grid');
    propsSection.append(propsHeading, this._townPropsContainer);

    // Custom VIP Villager section
    const villagerSection = el('section', 'customizer-section');
    const villagerHeading = el('h3', 'customizer-heading');
    villagerHeading.textContent = '⭐ CUSTOM VIP VILLAGER';
    this._townVillagerContainer = this._buildVillagerForm();
    villagerSection.append(villagerHeading, this._townVillagerContainer);

    frag.append(snowSection, weatherSection, propsSection, villagerSection);
    panel.replaceChildren(frag);

    this._updateTownSnowStatus();
    this._renderTownWeatherGrid();
    this._renderTownPropsGrid();
    this._syncVillagerHatUnlocks();
  }

  _buildTownSnowCard() {
    const card = el('div', 'snow-control-card');

    const top = el('div', 'snow-control-top');
    const stat = el('span', 'snow-control-stat');
    stat.textContent = 'DRIFT DEPTH: 0%';
    this._snowStatEl = stat;

    const count = el('span', 'snow-control-count');
    count.textContent = '⛄ 0 BUILT';
    this._snowCountEl = count;
    top.append(stat, count);

    const meterBar = el('div', 'snow-meter-bar', {
      role: 'progressbar',
      'aria-label': 'Plaza snowdrift depth',
      'aria-valuemin': '0',
      'aria-valuemax': '100',
      'aria-valuenow': '0',
    });
    const meterFill = el('span', 'snow-meter-fill');
    meterBar.appendChild(meterFill);
    this._snowMeterBarEl = meterBar;
    this._snowMeterFillEl = meterFill;

    const footer = el('div', 'snow-control-footer');
    const hint = el('p', 'snow-control-hint');
    hint.textContent = 'TAP OR DRAG SNOWDRIFTS TO SHOVEL & BUILD SNOWMEN!';

    const plowBtn = el('button', 'pixel-btn btn-cyan snow-plow-btn', { type: 'button' });
    plowBtn.textContent = '🚜 SNOW PLOW SWEEP';
    plowBtn.addEventListener('click', () => {
      const res =
        this._fireworks && typeof this._fireworks.triggerSnowPlowSweep === 'function'
          ? this._fireworks.triggerSnowPlowSweep()
          : { clearedCells: 0 };
      const cleared = Math.max(0, Math.round(Number(res?.clearedCells) || 0));

      if (this._audio && typeof this._audio.playSnowScoop === 'function') {
        this._audio.playSnowScoop();
      }

      if (cleared > 0) {
        const bonusStars = Math.max(2, Math.min(12, Math.round(cleared / 15)));
        const scoopAmt = Math.max(1, Math.round(cleared / 8));
        if (this._store && typeof this._store.recordSnowScoop === 'function') {
          this._store.recordSnowScoop({ amount: scoopAmt, stars: bonusStars });
        }
        this.showToast({
          icon: '🚜',
          title: `SNOW PLOW SWEEP! +${bonusStars}★`,
          sub: 'Plaza snowdrifts cleared in a sparkle wave!',
        });
        this._announce(`Snow plow sweep cleared the plaza! Plus ${bonusStars} bonus stars.`);
      } else {
        this.showToast({
          icon: '❄',
          title: 'PLAZA ALREADY CLEAR!',
          sub: 'Wait for fresh snow or switch to Blizzard!',
        });
        this._announce('Plaza snowdrifts are already clear.');
      }

      this._updateTownSnowStatus();
    });
    this._snowPlowBtnEl = plowBtn;

    footer.append(hint, plowBtn);
    card.append(top, meterBar, footer);
    return card;
  }

  _updateTownSnowStatus() {
    const status =
      this._fireworks && typeof this._fireworks.getSnowStatus === 'function'
        ? this._fireworks.getSnowStatus()
        : { depthPct: 0, piledCells: 0, builtSnowmenCount: 0 };
    const depthPct = Math.max(0, Math.min(100, Math.round(Number(status?.depthPct) || 0)));
    const builtCount = Math.max(0, Math.floor(Number(status?.builtSnowmenCount) || 0));

    if (this._snowStatEl) {
      this._snowStatEl.textContent = `DRIFT DEPTH: ${depthPct}%`;
    }
    if (this._snowCountEl) {
      this._snowCountEl.textContent = `⛄ ${builtCount} BUILT`;
    }
    if (this._snowMeterBarEl) {
      this._snowMeterBarEl.setAttribute('aria-valuenow', String(depthPct));
    }
    if (this._snowMeterFillEl) {
      this._snowMeterFillEl.style.width = `${depthPct}%`;
      this._snowMeterFillEl.classList.toggle('is-deep', depthPct >= 65);
    }
  }

  _renderTownWeatherGrid() {
    if (!this._townWeatherContainer || !this._store) return;
    const s = this._store.getState();
    const unlockedSet = new Set(s.unlockedWeathers);
    const hasFreeGolden = this._store.hasGoldenFinale();

    const frag = document.createDocumentFragment();
    for (const w of WEATHER_CATALOG) {
      const owned = unlockedSet.has(w.id);
      const active = s.weather === w.id;
      const isFreeGolden = w.id === 'golden' && !owned && hasFreeGolden;

      const card = el('article', 'upgrade-card');
      if (owned) card.classList.add('is-owned');
      if (active) card.classList.add('is-active');

      const title = el('div');
      title.style.color = active ? 'var(--neon-lime)' : 'var(--ink-white)';
      title.textContent = `${w.icon} ${w.title}`;

      const desc = el('div');
      desc.textContent = w.desc;

      const btn = el('button', `pixel-btn ${active ? 'btn-lime' : owned ? 'btn-cyan' : 'btn-gold'}`, {
        type: 'button',
      });
      if (active) {
        btn.textContent = '✓ ACTIVE';
      } else if (owned) {
        btn.textContent = 'USE WEATHER';
      } else if (isFreeGolden) {
        btn.textContent = 'FREE (12/12!)';
      } else {
        btn.textContent = `UNLOCK · ${w.cost}★`;
      }

      btn.addEventListener('click', () => {
        const res = this._store.unlockOrSelectWeather(w.id);
        if (!res.ok) {
          this.showToast({
            icon: '★',
            title: 'NEED MORE STARS',
            sub: `Earn ${res.needed} more ★ for ${w.title}`,
          });
          return;
        }
        if (res.unlocked) {
          if (this._audio && typeof this._audio.playAchievementChime === 'function') {
            this._audio.playAchievementChime();
          }
          this.showToast({
            icon: w.icon,
            title: `${w.title} UNLOCKED!`,
            sub: res.freeUnlock ? 'Free 12/12 Passport reward!' : `Equipped (-${res.starsSpent}★)`,
          });
        } else {
          if (this._audio && typeof this._audio.playTownBell === 'function') {
            this._audio.playTownBell();
          }
          this.showToast({
            icon: w.icon,
            title: `${w.title}`,
            sub: 'Weather switched live in town!',
          });
        }
        this._announce(`Weather set to ${w.title}`);
      });

      card.append(title, desc, btn);
      frag.appendChild(card);
    }

    this._townWeatherContainer.replaceChildren(frag);
  }

  _renderTownPropsGrid() {
    if (!this._townPropsContainer || !this._store) return;
    const s = this._store.getState();
    const unlockedSet = new Set(s.unlockedProps);

    const frag = document.createDocumentFragment();
    for (const p of PROP_CATALOG) {
      const owned = unlockedSet.has(p.id);
      const active = owned && Boolean(s.activeProps[p.id]);

      const card = el('article', 'upgrade-card');
      if (owned) card.classList.add('is-owned');
      if (active) card.classList.add('is-active');

      const title = el('div');
      title.style.color = active ? 'var(--neon-lime)' : 'var(--ink-white)';
      title.textContent = `${p.icon} ${p.title}`;

      const desc = el('div');
      desc.textContent = p.desc;

      const btn = el('button', `pixel-btn ${active ? 'btn-lime' : owned ? 'btn-cyan' : 'btn-gold'}`, {
        type: 'button',
      });
      if (!owned) {
        btn.textContent = `BUILD · ${p.cost}★`;
      } else {
        btn.textContent = active ? 'ON (HIDE)' : 'OFF (SHOW)';
      }

      btn.addEventListener('click', () => {
        const res = this._store.unlockOrToggleProp(p.id);
        if (!res.ok) {
          this.showToast({
            icon: '★',
            title: 'NEED MORE STARS',
            sub: `Earn ${res.needed} more ★ for ${p.title}`,
          });
          return;
        }
        if (p.id === 'pixelTrain' && res.active && this._audio?.playTrainWhistle) {
          this._audio.playTrainWhistle();
        } else if (res.unlocked && this._audio?.playAchievementChime) {
          this._audio.playAchievementChime();
        } else if (this._audio?.playTownBell) {
          this._audio.playTownBell();
        }

        if (res.unlocked) {
          this.showToast({
            icon: p.icon,
            title: `${p.title} BUILT!`,
            sub: `Now live in the square (-${res.starsSpent}★)`,
          });
        } else {
          this.showToast({
            icon: p.icon,
            title: `${p.title}: ${res.active ? 'ON' : 'HIDDEN'}`,
            sub: res.active ? 'Back on the plaza!' : 'Tucked away for now',
          });
        }
        this._announce(`${p.title} ${res.active ? 'shown' : 'hidden'} in town`);
      });

      card.append(title, desc, btn);
      frag.appendChild(card);
    }

    this._townPropsContainer.replaceChildren(frag);
  }

  _buildVillagerForm() {
    const form = el('form', 'villager-form');

    // Enable checkbox row
    const toggleRow = el('div', 'villager-row');
    const toggleLabel = el('label', '', { for: 'vip-villager-enabled' });
    toggleLabel.style.display = 'inline-flex';
    toggleLabel.style.alignItems = 'center';
    toggleLabel.style.gap = '8px';
    toggleLabel.style.cursor = 'pointer';

    const checkbox = el('input', '', {
      id: 'vip-villager-enabled',
      type: 'checkbox',
    });
    checkbox.checked = Boolean(this._villagerDraft.enabled);
    checkbox.addEventListener('change', () => {
      this._villagerDraft.enabled = checkbox.checked;
    });
    this._villagerEnabledInput = checkbox;

    const cbText = el('span');
    cbText.textContent = 'SHOW MY VIP VILLAGER IN TOWN';
    toggleLabel.append(checkbox, cbText);
    toggleRow.appendChild(toggleLabel);

    // Name row
    const nameRow = el('div', 'villager-row');
    const nameLabel = el('label', '', { for: 'vip-villager-name' });
    nameLabel.textContent = 'NAME';
    const nameInput = el('input', 'pixel-input', {
      id: 'vip-villager-name',
      type: 'text',
      maxlength: '12',
      placeholder: 'VIP (MAX 12)',
      autocomplete: 'off',
    });
    nameInput.value = this._villagerDraft.name || '';
    nameInput.addEventListener('input', () => {
      this._villagerDraft.name = nameInput.value;
    });
    this._villagerNameInput = nameInput;
    nameRow.append(nameLabel, nameInput);

    // Greeting row
    const greetRow = el('div', 'villager-row');
    const greetLabel = el('label', '', { for: 'vip-villager-greeting' });
    greetLabel.textContent = 'BUBBLE';
    const greetInput = el('input', 'pixel-input', {
      id: 'vip-villager-greeting',
      type: 'text',
      maxlength: '26',
      placeholder: 'HAPPY 2027! (MAX 26)',
      autocomplete: 'off',
    });
    greetInput.value = this._villagerDraft.greeting || '';
    greetInput.addEventListener('input', () => {
      this._villagerDraft.greeting = greetInput.value;
    });
    this._villagerGreetingInput = greetInput;
    greetRow.append(greetLabel, greetInput);

    // Coat color swatches
    const coatRow = el('div', 'villager-row');
    const coatLabel = el('label');
    coatLabel.textContent = 'COAT';
    const swatches = el('div', 'color-swatches', { role: 'group', 'aria-label': 'Villager coat color' });
    this._villagerSwatchBtns.clear();
    for (const c of VILLAGER_COAT_COLORS) {
      const selected =
        (this._villagerDraft.coat || '').toLowerCase() === c.hex.toLowerCase();
      const sw = el('button', `color-swatch${selected ? ' is-selected' : ''}`, {
        type: 'button',
        'aria-label': c.label,
        'aria-pressed': String(selected),
        title: c.label,
      });
      sw.style.backgroundColor = c.hex;
      sw.addEventListener('click', () => {
        this._villagerDraft.coat = c.hex;
        for (const [hex, btn] of this._villagerSwatchBtns.entries()) {
          const isSel = hex === c.hex;
          btn.classList.toggle('is-selected', isSel);
          btn.setAttribute('aria-pressed', String(isSel));
        }
      });
      this._villagerSwatchBtns.set(c.hex, sw);
      swatches.appendChild(sw);
    }
    coatRow.append(coatLabel, swatches);

    // Hat picker
    const hatRow = el('div', 'villager-row');
    const hatLabel = el('label');
    hatLabel.textContent = 'HAT';
    const hatPicker = el('div', 'hat-picker', { role: 'group', 'aria-label': 'Villager hat' });
    this._villagerHatBtns.clear();
    for (const h of VILLAGER_HAT_OPTIONS) {
      const btn = el('button', 'hat-btn', { type: 'button' });
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        this._villagerDraft.hat = h.id;
        this._syncVillagerHatUnlocks();
      });
      this._villagerHatBtns.set(h.id, btn);
      hatPicker.appendChild(btn);
    }
    hatRow.append(hatLabel, hatPicker);

    const saveBtn = el('button', 'pixel-btn btn-gold', { type: 'submit' });
    saveBtn.textContent = '★ SAVE VIP VILLAGER';

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!this._store) return;
      const saved = this._store.updateCustomVillager({
        enabled: this._villagerDraft.enabled,
        name: this._villagerDraft.name,
        greeting: this._villagerDraft.greeting,
        coat: this._villagerDraft.coat,
        hat: this._villagerDraft.hat,
      });
      this._villagerDraft = { ...saved };
      if (this._villagerNameInput) this._villagerNameInput.value = saved.name;
      if (this._villagerGreetingInput) this._villagerGreetingInput.value = saved.greeting;
      if (this._villagerEnabledInput) this._villagerEnabledInput.checked = saved.enabled;
      if (this._audio && typeof this._audio.playTownCheer === 'function') {
        this._audio.playTownCheer();
      }
      this.showToast({
        icon: '⭐',
        title: saved.enabled ? `VIP "${saved.name}" LIVE!` : 'VIP SAVED (HIDDEN)',
        sub: saved.enabled ? `"${saved.greeting}"` : 'Check box above to stroll in town',
      });
      this._announce(`Custom VIP villager ${saved.name} saved.`);
    });

    form.append(toggleRow, nameRow, greetRow, coatRow, hatRow, saveBtn);
    return form;
  }

  _syncVillagerHatUnlocks() {
    if (!this._store || this._villagerHatBtns.size === 0) return;
    const unlockedHats = new Set(this._store.getUnlockedHats());
    for (const h of VILLAGER_HAT_OPTIONS) {
      const btn = this._villagerHatBtns.get(h.id);
      if (!btn) continue;
      const unlocked = h.id === 'santa' || h.id === 'beanie' || unlockedHats.has(h.id);
      const selected = unlocked && this._villagerDraft.hat === h.id;
      btn.disabled = !unlocked;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-pressed', String(selected));
      btn.textContent = unlocked ? h.label : `🔒 ${h.label} (${h.unlockHint})`;
    }
  }

  // ==================== TAB 4: WISH LANTERNS & GLOBAL SKY ====================
  _renderLanternsTab() {
    const panel = this._panels.get('lanterns');
    if (!panel || !this._globalSky) return;

    const skyState = this._globalSky.getState();
    const frag = document.createDocumentFragment();

    // Global Sky live toggle row
    const toggleRow = el('div', 'global-sky-toggle-row');
    this._lanternLiveMetaEl = el('span');
    const toggleLabel = el('label');
    toggleLabel.style.display = 'inline-flex';
    toggleLabel.style.alignItems = 'center';
    toggleLabel.style.gap = '7px';
    toggleLabel.style.cursor = 'pointer';
    const remoteCb = el('input', '', {
      id: 'global-sky-remote-toggle',
      type: 'checkbox',
    });
    remoteCb.checked = Boolean(skyState.remoteFireworksEnabled);
    remoteCb.addEventListener('change', () => {
      this._globalSky.setRemoteFireworksEnabled(remoteCb.checked);
    });
    this._lanternRemoteToggleEl = remoteCb;
    const cbSpan = el('span');
    cbSpan.textContent = 'SHOW GLOBAL FIREWORKS';
    toggleLabel.append(remoteCb, cbSpan);
    toggleRow.append(this._lanternLiveMetaEl, toggleLabel);
    frag.appendChild(toggleRow);

    // Wish release form
    const form = el('form', 'wish-form');
    const formHeading = el('h3', 'customizer-heading');
    formHeading.textContent = '🏮 RELEASE A 2027 WISH LANTERN';
    formHeading.style.marginTop = '12px';

    const inputRow = el('div', 'wish-input-row');
    const nameInput = el('input', 'pixel-input', {
      id: 'wish-name-input',
      type: 'text',
      maxlength: '14',
      placeholder: 'YOUR NAME (MAX 14)',
      'aria-label': 'Your name',
      autocomplete: 'off',
    });
    nameInput.value = this._wishDraft.name;
    nameInput.addEventListener('input', () => {
      this._wishDraft.name = nameInput.value;
    });
    this._wishNameInput = nameInput;

    const wishInput = el('input', 'pixel-input', {
      id: 'wish-text-input',
      type: 'text',
      maxlength: '48',
      placeholder: 'YOUR 2027 WISH (MAX 48)',
      'aria-label': 'Your 2027 wish',
      autocomplete: 'off',
    });
    wishInput.value = this._wishDraft.wish;
    wishInput.addEventListener('input', () => {
      this._wishDraft.wish = wishInput.value;
    });
    this._wishTextInput = wishInput;
    inputRow.append(nameInput, wishInput);

    const colorRow = el('div', 'villager-row');
    const colorLabel = el('label');
    colorLabel.textContent = 'GLOW';
    const colorSwatches = el('div', 'color-swatches', {
      role: 'group',
      'aria-label': 'Lantern color',
    });
    this._wishColorBtns.clear();
    for (const c of LANTERN_COLORS) {
      const selected = this._wishDraft.colorIdx === c.idx;
      const btn = el('button', `color-swatch${selected ? ' is-selected' : ''}`, {
        type: 'button',
        'aria-label': c.label,
        'aria-pressed': String(selected),
        title: c.label,
      });
      btn.style.backgroundColor = c.hex;
      btn.addEventListener('click', () => {
        this._wishDraft.colorIdx = c.idx;
        for (const [idx, sBtn] of this._wishColorBtns.entries()) {
          const isSel = idx === c.idx;
          sBtn.classList.toggle('is-selected', isSel);
          sBtn.setAttribute('aria-pressed', String(isSel));
        }
      });
      this._wishColorBtns.set(c.idx, btn);
      colorSwatches.appendChild(btn);
    }
    colorRow.append(colorLabel, colorSwatches);

    const submitBtn = el('button', 'pixel-btn btn-gold', { type: 'submit' });
    submitBtn.textContent = '🏮 RELEASE LANTERN (+10★)';

    this._lanternStatusEl = el('p', 'postcard-status', { role: 'status' });
    this._lanternStatusEl.style.marginTop = '2px';

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const rawWish = (this._wishTextInput?.value || '').trim();
      if (!rawWish) {
        if (this._lanternStatusEl) {
          this._lanternStatusEl.textContent = 'Write a short 2027 wish first!';
        }
        if (this._wishTextInput) this._wishTextInput.focus();
        return;
      }

      submitBtn.disabled = true;
      try {
        const res = await this._globalSky.releaseLantern({
          name: this._wishNameInput?.value || '',
          wish: rawWish,
          colorIdx: this._wishDraft.colorIdx,
        });
        if (!res.ok) {
          if (this._lanternStatusEl) {
            this._lanternStatusEl.textContent = res.error || 'Could not release lantern.';
          }
          return;
        }

        // Note: GlobalSkyClient._ingestLantern emits onLanternAdded, which calls
        // fireworks.addWishLantern(lantern) exactly once in app.js.
        this._wishDraft.wish = '';
        if (this._wishTextInput) this._wishTextInput.value = '';

        if (this._store) {
          this._store.recordLanternRelease();
        }
        if (this._audio && typeof this._audio.playLanternRelease === 'function') {
          this._audio.playLanternRelease();
        }
        if (this._lanternStatusEl) {
          this._lanternStatusEl.textContent = res.localOnly
            ? '✓ Released locally! +10★'
            : '✓ Floating in Global Sky! +10★';
        }
        this.showToast({
          icon: '🏮',
          title: 'LANTERN RELEASED +10★',
          sub: res.localOnly
            ? 'Saved to your local sky!'
            : 'Shared live with everyone!',
        });
        this._announce(`Released wish lantern: ${res.lantern.wish}`);
        this._updateLanternDynamic();
      } finally {
        submitBtn.disabled = false;
      }
    });

    form.append(formHeading, inputRow, colorRow, submitBtn, this._lanternStatusEl);
    frag.appendChild(form);

    const feedHeading = el('h3', 'customizer-heading');
    feedHeading.textContent = '✨ LATEST 2027 WISHES';
    feedHeading.style.marginBottom = '8px';
    frag.appendChild(feedHeading);

    this._lanternFeedEl = el('div', 'wish-feed');
    frag.appendChild(this._lanternFeedEl);

    panel.replaceChildren(frag);
    this._updateLanternDynamic();
  }

  _updateLanternDynamic() {
    if (!this._globalSky) return;
    const skyState = this._globalSky.getState();

    if (this._lanternLiveMetaEl) {
      this._lanternLiveMetaEl.textContent = skyState.connected
        ? `● ${skyState.liveCount} WATCHING LIVE`
        : '● LOCAL SKY (OFFLINE)';
    }
    if (this._lanternRemoteToggleEl) {
      this._lanternRemoteToggleEl.checked = Boolean(skyState.remoteFireworksEnabled);
    }

    if (!this._lanternFeedEl) return;
    const nowMs = this._getRealNowMs();
    const frag = document.createDocumentFragment();
    const lanterns = Array.isArray(skyState.lanterns) ? skyState.lanterns : [];

    for (const item of lanterns.slice(0, 20)) {
      const color = LANTERN_COLORS[Math.abs(item.colorIdx || 0) % LANTERN_COLORS.length].hex;
      const card = el('article', 'wish-card');
      card.style.borderInlineStartColor = color;

      const text = el('p', 'wish-text');
      text.textContent = `“${item.wish}”`;

      const meta = el('div', 'wish-meta');
      const author = el('span');
      author.textContent = `— ${item.name}`;
      const time = el('span');
      time.textContent = formatRelativeTime(item.createdAt || nowMs, nowMs);
      meta.append(author, time);

      card.append(text, meta);
      frag.appendChild(card);
    }

    this._lanternFeedEl.replaceChildren(frag);
  }

  // ==================== TAB 5: TIMEZONE MIDNIGHT HOPPER ====================
  _renderZonesTab() {
    const panel = this._panels.get('zones');
    if (!panel || !this._store) return;

    const s = this._store.getState();
    const celebratedSet = new Set(s.celebratedZones);
    const activeKey = String(this._getSelectedTzKey());

    const frag = document.createDocumentFragment();
    const intro = el('h3', 'customizer-heading');
    intro.textContent = `MIDNIGHT HOPPER · ${celebratedSet.size}/${HOPPER_ZONES.length} CITIES`;
    intro.style.marginBottom = '10px';
    frag.appendChild(intro);

    const list = el('div', 'zones-list');
    this._zoneRowEls.clear();

    for (const zone of HOPPER_ZONES) {
      const isActive = zone.key === activeKey;
      const isCelebrated = celebratedSet.has(zone.key);

      const row = el('div', 'zone-row');
      if (isActive) row.classList.add('is-active');
      if (isCelebrated) row.classList.add('is-celebrated');

      // Primary clickable zone switcher (not nested inside another button)
      const selectBtn = el('button', '', { type: 'button' });
      selectBtn.style.cssText =
        'flex:1 1 180px;min-inline-size:0;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px 10px;padding:0;background:transparent;border:0;color:inherit;font:inherit;text-align:left;cursor:pointer;';

      const citySpan = el('span', 'zone-city');
      citySpan.textContent = `${zone.city} · ${zone.tag}`;

      const cdSpan = el('span', 'zone-countdown');
      cdSpan.textContent = '--:--:--';

      selectBtn.append(citySpan, cdSpan);
      selectBtn.addEventListener('click', () => {
        this._selectTimezone(zone.key);
        this.close({ restoreFocus: true });
        this.showToast({
          icon: '🌍',
          title: `${zone.city} (${zone.tag})`,
          sub: 'Clock tuned to local midnight!',
        });
      });

      const rightWrap = el('div');
      rightWrap.style.cssText = 'display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;';

      const badge = el('span', 'zone-badge');
      badge.textContent = isCelebrated ? '✓ COLLECTED' : isActive ? 'ACTIVE' : '+25★';

      const jumpBtn = el('button', 'pixel-btn btn-magenta', { type: 'button' });
      jumpBtn.style.fontSize = '0.42rem';
      jumpBtn.style.padding = '5px 7px';
      jumpBtn.style.minBlockSize = '32px';
      jumpBtn.textContent = '⚡ JUMP T-5s';
      jumpBtn.addEventListener('click', () => {
        this.close({ restoreFocus: false });
        this._triggerPreviewMidnight(zone.key);
      });

      rightWrap.append(badge, jumpBtn);
      row.append(selectBtn, rightWrap);
      list.appendChild(row);

      this._zoneRowEls.set(zone.key, { zone, cdSpan });
    }

    frag.appendChild(list);
    panel.replaceChildren(frag);
    this._updateZoneCountdowns();
  }

  _updateZoneCountdowns() {
    const nowMs = this._getRealNowMs();
    const baseTargetUtcMs = this._getTargetUtcBaseMs();
    for (const { zone, cdSpan } of this._zoneRowEls.values()) {
      const targetMs = baseTargetUtcMs - zone.offsetMinutes * 60_000;
      const remainingMs = targetMs - nowMs;
      if (remainingMs <= 0) {
        cdSpan.textContent = '★ 2027 LIVE! ★';
        cdSpan.style.color = 'var(--neon-lime)';
      } else {
        cdSpan.textContent = formatDurationMs(remainingMs);
        cdSpan.style.color = 'var(--neon-cyan)';
      }
    }
  }

  // ==================== TAB 6: 8-BIT POSTCARD ====================
  _renderPostcardTab() {
    const panel = this._panels.get('postcard');
    if (!panel) return;

    const frag = document.createDocumentFragment();
    const activePreset = getPostcardRatio(this._postcardRatio);

    // Ratio toolbar with resolution readout
    const ratioHeader = el('div', 'postcard-ratio-header');
    const ratioLabel = el('span', 'customizer-heading');
    ratioLabel.textContent = '📐 RATIO';
    const resBadge = el('span', 'postcard-res-badge');
    resBadge.textContent = `${activePreset.width}×${activePreset.height} HD PNG`;
    this._postcardResBadgeEl = resBadge;
    ratioHeader.append(ratioLabel, resBadge);

    const ratioGroup = el('div', 'postcard-ratio-group', {
      role: 'radiogroup',
      'aria-label': 'Postcard aspect ratio',
    });
    this._postcardRatioBtns.clear();

    POSTCARD_RATIOS.forEach((preset, idx) => {
      const selected = preset.id === activePreset.id;
      const btn = el('button', 'postcard-ratio-btn', {
        type: 'button',
        role: 'radio',
        'aria-checked': String(selected),
        'aria-label': `${preset.label} ${preset.title} (${preset.width} by ${preset.height} pixels)`,
        tabindex: selected ? '0' : '-1',
        'data-ratio': preset.id,
      });
      if (selected) btn.classList.add('is-selected');

      const glyph = el('span', 'postcard-ratio-label');
      glyph.textContent = preset.label;
      const sub = el('span', 'postcard-ratio-sub');
      sub.textContent = preset.title.toUpperCase();
      btn.append(glyph, sub);

      btn.addEventListener('click', () => {
        this._selectPostcardRatio(preset.id);
      });
      btn.addEventListener('keydown', (e) => {
        let nextIdx = -1;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          nextIdx = (idx + 1) % POSTCARD_RATIOS.length;
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          nextIdx = (idx - 1 + POSTCARD_RATIOS.length) % POSTCARD_RATIOS.length;
        } else if (e.key === 'Home') {
          nextIdx = 0;
        } else if (e.key === 'End') {
          nextIdx = POSTCARD_RATIOS.length - 1;
        }
        if (nextIdx === -1) return;
        e.preventDefault();
        const targetPreset = POSTCARD_RATIOS[nextIdx];
        this._selectPostcardRatio(targetPreset.id);
        const nextBtn = this._postcardRatioBtns.get(targetPreset.id);
        if (nextBtn) nextBtn.focus();
      });

      this._postcardRatioBtns.set(preset.id, btn);
      ratioGroup.appendChild(btn);
    });

    const previewStage = el('div', 'postcard-preview-stage');
    const previewWrap = el('div', 'postcard-preview-wrap');
    this._postcardPreviewWrapEl = previewWrap;
    this._applyPostcardPreviewAspect(activePreset);

    const img = el('img', 'postcard-preview-img', {
      alt: `2026 to 2027 8-Bit New Year postcard snapshot preview (${activePreset.label})`,
    });
    this._postcardImgEl = img;
    previewWrap.appendChild(img);
    previewStage.appendChild(previewWrap);

    const actions = el('div', 'postcard-actions');
    const refreshBtn = el('button', 'pixel-btn btn-cyan', { type: 'button' });
    refreshBtn.textContent = '↻ REFRESH SNAPSHOT';
    refreshBtn.addEventListener('click', () => {
      this._capturePostcard({ playSound: true });
    });

    const saveBtn = el('button', 'pixel-btn btn-gold', { type: 'button' });
    saveBtn.textContent = '⬇ SAVE HD PNG';
    saveBtn.addEventListener('click', () => {
      if (!this._postcardCanvas) {
        this._capturePostcard({ playSound: false });
      }
      const preset = getPostcardRatio(this._postcardRatio);
      const filename = `202sixseven-2027-postcard-${preset.fileTag}.png`;
      const ok = downloadPostcard(this._postcardCanvas, filename);
      this._setPostcardStatus(
        ok ? `✓ SAVED ${filename.toUpperCase()}` : 'Could not export PNG.'
      );
      if (ok) {
        this.showToast({
          icon: '📸',
          title: 'HD POSTCARD SAVED!',
          sub: `${preset.width}×${preset.height} (${preset.label}) crisp 8-bit PNG`,
        });
      }
    });

    const shareBtn = el('button', 'pixel-btn btn-lime', { type: 'button' });
    shareBtn.textContent = '📤 SHARE / COPY';
    shareBtn.addEventListener('click', async () => {
      if (!this._postcardCanvas) {
        this._capturePostcard({ playSound: false });
      }
      const preset = getPostcardRatio(this._postcardRatio);
      const filename = `202sixseven-2027-postcard-${preset.fileTag}.png`;
      shareBtn.disabled = true;
      try {
        const res = await sharePostcard(this._postcardCanvas, {
          title: '2026 → 2027 8-Bit New Year Postcard',
          text: `Celebrating 2027 in 202sixseven (${this._getSelectedTzLabel()})!`,
          filename,
        });
        if (res.cancelled) {
          this._setPostcardStatus('Share cancelled.');
        } else if (res.method === 'share') {
          this._setPostcardStatus(`✓ SHARED ${preset.label} HD POSTCARD!`);
        } else if (res.method === 'clipboard') {
          this._setPostcardStatus(`✓ COPIED ${preset.width}×${preset.height} PNG TO CLIPBOARD!`);
        } else {
          this._setPostcardStatus(`✓ DOWNLOADED ${preset.label} HD SNAPSHOT!`);
        }
      } catch {
        this._setPostcardStatus('Could not share postcard.');
      } finally {
        shareBtn.disabled = false;
      }
    });

    actions.append(refreshBtn, saveBtn, shareBtn);

    this._postcardStatusEl = el('p', 'postcard-status', { role: 'status' });
    frag.append(ratioHeader, ratioGroup, previewStage, actions, this._postcardStatusEl);
    panel.replaceChildren(frag);

    this._capturePostcard({ playSound: false });
  }

  _applyPostcardPreviewAspect(preset) {
    if (!this._postcardPreviewWrapEl || !preset) return;
    this._postcardPreviewWrapEl.style.setProperty('--postcard-aspect', preset.cssAspect);
    const orientation =
      preset.height > preset.width
        ? 'portrait'
        : preset.height === preset.width
          ? 'square'
          : 'landscape';
    this._postcardPreviewWrapEl.dataset.orientation = orientation;
  }

  _selectPostcardRatio(ratioId) {
    const preset = getPostcardRatio(ratioId);
    if (!preset) return;
    this._postcardRatio = preset.id;

    for (const [id, btn] of this._postcardRatioBtns.entries()) {
      const selected = id === preset.id;
      btn.setAttribute('aria-checked', String(selected));
      btn.setAttribute('tabindex', selected ? '0' : '-1');
      btn.classList.toggle('is-selected', selected);
    }
    if (this._postcardResBadgeEl) {
      this._postcardResBadgeEl.textContent = `${preset.width}×${preset.height} HD PNG`;
    }
    this._applyPostcardPreviewAspect(preset);
    if (this._postcardImgEl) {
      this._postcardImgEl.alt = `2026 to 2027 8-Bit New Year postcard snapshot preview (${preset.label})`;
    }

    this._capturePostcard({ playSound: true });
  }

  _setPostcardStatus(msg) {
    if (this._postcardStatusEl) {
      this._postcardStatusEl.textContent = msg;
    }
  }

  _revokePostcardPreviewUrl() {
    if (this._postcardPreviewUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
      try {
        URL.revokeObjectURL(this._postcardPreviewUrl);
      } catch {
        // Ignore
      }
    }
    this._postcardPreviewUrl = null;
  }

  _capturePostcard({ playSound = false } = {}) {
    if (playSound && this._audio && typeof this._audio.playSnapshotShutter === 'function') {
      this._audio.playSnapshotShutter();
    }

    const preset = getPostcardRatio(this._postcardRatio);
    const canvases = this._getCanvases() || {};
    const s = this._store ? this._store.getState() : null;
    const stats = s
      ? {
          stars: s.stars,
          stamps: s.earnedStamps.length,
          snowmen: s.stats.snowmenBuilt || 0,
          snowScooped: s.stats.snowScooped || 0,
          zones: s.celebratedZones.length,
        }
      : {};
    const customVillagerName =
      s && s.customVillager && s.customVillager.enabled ? s.customVillager.name : '';

    const crtActive =
      typeof document !== 'undefined' &&
      document.body &&
      document.body.classList.contains('crt-active');

    this._postcardCanvas = composePostcardCanvas({
      fireworksEngine: this._fireworks || null,
      fireworksCanvas: canvases.fireworksCanvas || null,
      countdownCanvas: canvases.countdownCanvas || null,
      characterCanvas: canvases.characterCanvas || null,
      isCelebrating: Boolean(this._getIsCelebrating()),
      countdownText: this._getCountdownText() || '',
      tzLabel: this._getSelectedTzLabel() || 'UTC',
      stats,
      customVillagerName,
      ratio: preset.id,
      crtActive,
    });

    if (this._postcardImgEl && this._postcardCanvas) {
      const targetImg = this._postcardImgEl;
      const targetCanvas = this._postcardCanvas;
      if (
        typeof targetCanvas.toBlob === 'function' &&
        typeof URL !== 'undefined' &&
        typeof URL.createObjectURL === 'function'
      ) {
        try {
          targetCanvas.toBlob((blob) => {
            if (!blob) {
              try {
                targetImg.src = targetCanvas.toDataURL('image/png');
              } catch {
                this._setPostcardStatus('Preview unavailable.');
              }
              return;
            }
            if (this._postcardCanvas !== targetCanvas) return;
            this._revokePostcardPreviewUrl();
            const url = URL.createObjectURL(blob);
            this._postcardPreviewUrl = url;
            targetImg.src = url;
          }, 'image/png');
        } catch {
          try {
            targetImg.src = targetCanvas.toDataURL('image/png');
          } catch {
            this._setPostcardStatus('Preview unavailable.');
          }
        }
      } else {
        try {
          targetImg.src = targetCanvas.toDataURL('image/png');
        } catch {
          this._setPostcardStatus('Preview unavailable.');
        }
      }
    }

    if (playSound) {
      this._setPostcardStatus(`✓ UPDATED · ${preset.width}×${preset.height} (${preset.label})`);
    } else {
      this._setPostcardStatus(`${preset.width}×${preset.height} (${preset.label}) HD 8-BIT POSTCARD READY`);
    }
  }

  destroy() {
    if (this._toastTimer) {
      clearTimeout(this._toastTimer);
      this._toastTimer = null;
    }
    this._revokePostcardPreviewUrl();
    if (this._unsubscribeStore) {
      this._unsubscribeStore();
      this._unsubscribeStore = null;
    }
  }
}
