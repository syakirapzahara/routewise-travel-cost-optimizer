/**
 * RouteWise Application Controller
 * Coordinates Exact Location autocomplete, map-picking, category-aware OSRM access,
 * grouped mode filters (covering MRT/KRL/LRT/TJ, Shuttle, Whoosh, KAI, Bus, Ferry, Flight, Ojek, Walk),
 * and the simultaneous 3-zone spatial workspace.
 */

import { FILTER_GROUPS, MODE_META, QUICK_CORRIDORS } from './config.js';
import { RouteWiseApiClient } from './api-client.js';
import {
  reverseGeocodeCoordinate,
  searchExactLocations,
} from './location-service.js';
import { RouteMapController } from './map-controller.js';
import {
  renderJourneyDetail,
  renderMapBanner,
  renderRouteCards,
} from './ui-renderer.js';

function debounce(fn, delayMs) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delayMs);
  };
}

class RouteWiseApp {
  constructor() {
    this.api = new RouteWiseApiClient();
    this.hubs = [];
    this.placesById = new Map();
    this.fromPoint = null;
    this.toPoint = null;
    this.activePresetId = null;

    this.journeys = [];
    this.selectedIndex = 0;
    this.sortBy = 'fare';
    this.enabledGroupIds = new Set(FILTER_GROUPS.map((g) => g.id));
    this.pickTarget = null;

    this.el = {
      workspace: document.getElementById('rw-workspace'),
      presetsWrap: document.getElementById('rw-presets'),
      statusPill: document.getElementById('rw-status-pill'),
      statusLabel: document.getElementById('rw-status-label'),
      popover: document.getElementById('rw-api-popover'),
      apiUrlInput: document.getElementById('rw-api-url'),
      apiErrorMsg: document.getElementById('rw-api-error'),
      reconnectBtn: document.getElementById('rw-reconnect-btn'),
      forcePreviewBtn: document.getElementById('rw-preview-btn'),

      fromBox: document.getElementById('rw-from-box'),
      toBox: document.getElementById('rw-to-box'),
      fromInput: document.getElementById('rw-from-input'),
      toInput: document.getElementById('rw-to-input'),
      fromCode: document.getElementById('rw-from-code'),
      toCode: document.getElementById('rw-to-code'),
      fromAc: document.getElementById('rw-from-ac'),
      toAc: document.getElementById('rw-to-ac'),
      pickFromBtn: document.getElementById('rw-pick-from-btn'),
      pickToBtn: document.getElementById('rw-pick-to-btn'),
      swapBtn: document.getElementById('rw-swap-btn'),

      modeFilters: document.getElementById('rw-mode-filters'),
      searchForm: document.getElementById('rw-search-form'),
      searchBtn: document.getElementById('rw-search-btn'),
      noticeBox: document.getElementById('rw-notice-box'),

      routeHeadline: document.getElementById('rw-route-headline'),
      routeCount: document.getElementById('rw-route-count'),
      sortTabs: document.querySelectorAll('.rw-sort-tab'),
      routeList: document.getElementById('rw-route-list'),

      inspectorBadge: document.getElementById('rw-inspector-badge'),
      detailWrap: document.getElementById('rw-detail-wrap'),
      collapseInspectorBtn: document.getElementById('rw-collapse-inspector-btn'),
      openInspectorBtn: document.getElementById('rw-open-inspector-btn'),

      mapStage: document.getElementById('rw-map-stage'),
      mapBanner: document.getElementById('rw-map-banner'),
      pickHint: document.getElementById('rw-pick-hint'),
      pickHintText: document.getElementById('rw-pick-hint-text'),
      pickCancelBtn: document.getElementById('rw-pick-cancel-btn'),
      fitRouteBtn: document.getElementById('rw-fit-route-btn'),
      toggleHubsBtn: document.getElementById('rw-toggle-hubs-btn'),
      legendItems: document.getElementById('rw-legend-items'),
    };

    this.map = new RouteMapController('rw-map', {
      onSelectRoute: (idx) => this.selectRoute(idx),
      onHoverLeg: (legIdx) => this.syncLegHighlightFromMap(legIdx),
      onMapPick: (target, lat, lng) => this.handleMapPicked(target, lat, lng),
    });

    this.renderStaticControls();
    this.bindEvents();
  }

  async init() {
    this.el.apiUrlInput.value = this.api.baseUrl;
    await this.connectAndLoadPlaces();
  }

  getAllowedModesSet() {
    const allowed = new Set();
    for (const grp of FILTER_GROUPS) {
      if (this.enabledGroupIds.has(grp.id)) {
        grp.modes.forEach((m) => allowed.add(m));
      }
    }
    return allowed;
  }

  renderStaticControls() {
    this.el.presetsWrap.innerHTML =
      `<span class="rw-presets-label">Contoh:</span>` +
      QUICK_CORRIDORS.map(
        (c) => `<button type="button" class="rw-preset-btn" data-preset="${c.id}">${c.label}</button>`
      ).join('');

    this.el.modeFilters.innerHTML = FILTER_GROUPS.map(
      (g) => `
        <button type="button" class="rw-mode-chip is-selected" data-group="${g.id}" aria-pressed="true">
          <span class="mode-swatch" style="background:${g.color}"></span>
          <span>${g.label}</span>
        </button>`
    ).join('');

    const legendKeys = ['Shuttle', 'Train', 'Whoosh', 'MRT', 'Bus', 'Ferry', 'Flight', 'Ojek'];
    this.el.legendItems.innerHTML = legendKeys
      .map((k) => MODE_META[k])
      .filter(Boolean)
      .map(
        (m) => `
          <span class="rw-legend-item">
            <span class="rw-legend-line ${m.dashArray ? 'is-dashed' : ''}" style="background:${m.color};color:${m.color}"></span>
            <span>${m.label}</span>
          </span>`
      )
      .join('');
  }

  bindEvents() {
    this.el.searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      this.closeAllAutocomplete();
      this.runSearch();
    });

    this.bindAutocomplete('from', this.el.fromInput, this.el.fromAc);
    this.bindAutocomplete('to', this.el.toInput, this.el.toAc);

    this.el.pickFromBtn.addEventListener('click', () => {
      this.setPickMode(this.pickTarget === 'from' ? null : 'from');
    });
    this.el.pickToBtn.addEventListener('click', () => {
      this.setPickMode(this.pickTarget === 'to' ? null : 'to');
    });
    this.el.pickCancelBtn.addEventListener('click', () => this.setPickMode(null));

    this.el.swapBtn.addEventListener('click', () => {
      const prevFrom = this.fromPoint;
      const prevTo = this.toPoint;
      if (!prevFrom || !prevTo) return;
      this.activePresetId = null;
      this.setPoint('from', this.retagCustomPoint(prevTo, 'CUSTOM_FROM'));
      this.setPoint('to', this.retagCustomPoint(prevFrom, 'CUSTOM_TO'));
      this.updatePresetButtons();
      this.runSearch();
    });

    this.el.presetsWrap.addEventListener('click', (e) => {
      const btn = e.target.closest('.rw-preset-btn');
      if (!btn) return;
      this.applyPreset(btn.dataset.preset);
    });

    this.el.modeFilters.addEventListener('click', (e) => {
      const chip = e.target.closest('.rw-mode-chip');
      if (!chip) return;
      const grpId = chip.dataset.group;
      if (this.enabledGroupIds.has(grpId)) {
        if (this.enabledGroupIds.size === 1) return;
        this.enabledGroupIds.delete(grpId);
        chip.classList.remove('is-selected');
        chip.setAttribute('aria-pressed', 'false');
      } else {
        this.enabledGroupIds.add(grpId);
        chip.classList.add('is-selected');
        chip.setAttribute('aria-pressed', 'true');
      }
      this.runSearch();
    });

    this.el.sortTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        this.sortBy = tab.dataset.sort;
        this.el.sortTabs.forEach((t) => {
          const isActive = t === tab;
          t.classList.toggle('is-active', isActive);
          t.setAttribute('aria-selected', String(isActive));
        });
        this.applySortAndRender({ refitMap: false });
      });
    });

    this.el.collapseInspectorBtn.addEventListener('click', () => {
      this.el.workspace.classList.add('is-inspector-collapsed');
      this.el.openInspectorBtn.hidden = false;
      requestAnimationFrame(() => {
        this.map.invalidateSize();
        this.map.fitRoute();
      });
    });
    this.el.openInspectorBtn.addEventListener('click', () => {
      this.el.workspace.classList.remove('is-inspector-collapsed');
      this.el.openInspectorBtn.hidden = true;
      requestAnimationFrame(() => {
        this.map.invalidateSize();
        this.map.fitRoute();
      });
    });

    this.el.fitRouteBtn.addEventListener('click', () => this.map.fitRoute());
    this.el.toggleHubsBtn.addEventListener('click', () => {
      const next = !this.map.showAllHubs;
      this.map.setShowAllHubs(next);
      this.el.toggleHubsBtn.classList.toggle('is-active', next);
    });

    this.el.statusPill.addEventListener('click', (e) => {
      e.stopPropagation();
      this.el.popover.hidden = !this.el.popover.hidden;
    });

    document.addEventListener('click', (e) => {
      if (
        !this.el.popover.hidden &&
        !this.el.popover.contains(e.target) &&
        !this.el.statusPill.contains(e.target)
      ) {
        this.el.popover.hidden = true;
      }
      if (!this.el.searchForm.contains(e.target)) {
        this.closeAllAutocomplete();
      }
    });

    this.el.reconnectBtn.addEventListener('click', async () => {
      this.api.forcePreview = false;
      this.api.setBaseUrl(this.el.apiUrlInput.value);
      this.el.popover.hidden = true;
      await this.connectAndLoadPlaces();
    });

    this.el.forcePreviewBtn.addEventListener('click', async () => {
      this.api.forcePreview = true;
      this.el.popover.hidden = true;
      await this.connectAndLoadPlaces();
    });

    window.addEventListener('resize', () => this.map.invalidateSize());
  }

  bindAutocomplete(role, inputEl, listEl) {
    const runLookup = debounce(async (query) => {
      const matches = await searchExactLocations(query, this.hubs);
      this.renderAutocompleteList(role, listEl, matches, query);
    }, 280);

    inputEl.addEventListener('focus', async () => {
      this.closeAllAutocomplete();
      const matches = await searchExactLocations(inputEl.value, this.hubs);
      this.renderAutocompleteList(role, listEl, matches, inputEl.value);
    });

    inputEl.addEventListener('input', () => {
      runLookup(inputEl.value);
    });

    inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        listEl.hidden = true;
      }
    });
  }

  renderAutocompleteList(role, listEl, matches, query) {
    if (!matches || matches.length === 0) {
      listEl.innerHTML = `<div class="rw-ac-empty">Tidak ditemukan hasil untuk "${query}". Klik ikon pin untuk pilih langsung di peta.</div>`;
      listEl.hidden = false;
      return;
    }

    listEl.innerHTML = matches
      .map(
        (m, idx) => `
        <button type="button" class="rw-ac-item" data-idx="${idx}" role="option">
          <span style="min-width:0">
            <span class="rw-ac-name">${m.name}</span>
            <span class="rw-ac-city">${m.address || m.city || ''}</span>
          </span>
          <span class="rw-ac-tag ${m.isCustom ? 'is-custom' : ''}">${m.badge || m.code}</span>
        </button>`
      )
      .join('');

    listEl.hidden = false;

    listEl.querySelectorAll('.rw-ac-item').forEach((btn) => {
      btn.addEventListener('mousedown', (e) => {
        e.preventDefault();
        const picked = matches[Number(btn.dataset.idx)];
        const point = picked.isCustom
          ? { ...picked, id: role === 'from' ? 'CUSTOM_FROM' : 'CUSTOM_TO', code: 'PIN' }
          : { ...picked, code: picked.id };
        this.activePresetId = null;
        this.setPoint(role, point);
        this.updatePresetButtons();
        listEl.hidden = true;
        this.runSearch();
      });
    });
  }

  closeAllAutocomplete() {
    this.el.fromAc.hidden = true;
    this.el.toAc.hidden = true;
  }

  retagCustomPoint(point, newCustomId) {
    if (!point.isCustom) return point;
    return { ...point, id: newCustomId };
  }

  setPoint(role, point) {
    if (!point) return;
    if (role === 'from') {
      this.fromPoint = point;
      this.el.fromInput.value = point.name;
      this.el.fromCode.textContent = point.isCustom ? 'PIN' : point.code || point.id;
    } else {
      this.toPoint = point;
      this.el.toInput.value = point.name;
      this.el.toCode.textContent = point.isCustom ? 'PIN' : point.code || point.id;
    }
    this.placesById.set(point.id, point);
  }

  setPickMode(target) {
    this.pickTarget = target;
    this.map.setPickTarget(target);
    this.el.mapStage.classList.toggle('is-picking', Boolean(target));
    this.el.fromBox.classList.toggle('is-picking', target === 'from');
    this.el.toBox.classList.toggle('is-picking', target === 'to');
    this.el.pickFromBtn.classList.toggle('is-active', target === 'from');
    this.el.pickToBtn.classList.toggle('is-active', target === 'to');

    if (target) {
      this.el.pickHintText.textContent =
        target === 'from'
          ? 'Klik titik mana saja di peta untuk menentukan lokasi ASAL'
          : 'Klik titik mana saja di peta untuk menentukan lokasi TUJUAN';
      this.el.pickHint.hidden = false;
    } else {
      this.el.pickHint.hidden = true;
    }
  }

  async handleMapPicked(target, lat, lng) {
    this.setPickMode(null);
    const id = target === 'from' ? 'CUSTOM_FROM' : 'CUSTOM_TO';
    this.setPoint(target, {
      id,
      code: 'PIN',
      hubType: 'ExactLocation',
      name: `Memuat alamat (${lat.toFixed(3)}, ${lng.toFixed(3)})…`,
      address: 'Koordinat Peta',
      city: 'Indonesia',
      latitude: lat,
      longitude: lng,
      isCustom: true,
    });
    this.activePresetId = null;
    this.updatePresetButtons();

    const resolved = await reverseGeocodeCoordinate(lat, lng);
    this.setPoint(target, { ...resolved, id, isCustom: true });
    await this.runSearch();
  }

  applyPreset(presetId) {
    const preset = QUICK_CORRIDORS.find((c) => c.id === presetId);
    if (!preset) return;

    const fromPt = preset.from ? { ...preset.from } : this.placesById.get(preset.fromHubId);
    const toPt = preset.to ? { ...preset.to } : this.placesById.get(preset.toHubId);

    if (!fromPt || !toPt) return;

    this.activePresetId = presetId;
    this.setPoint('from', fromPt);
    this.setPoint('to', toPt);
    this.updatePresetButtons();
    this.runSearch();
  }

  updatePresetButtons() {
    this.el.presetsWrap.querySelectorAll('.rw-preset-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.preset === this.activePresetId);
    });
  }

  updateConnectionBadge(mode, errorText) {
    this.el.statusPill.dataset.state = mode;
    if (mode === 'live') {
      this.el.statusLabel.textContent = 'API Live';
      this.el.apiErrorMsg.textContent = `Terhubung ke ${this.api.baseUrl}`;
      this.el.apiErrorMsg.style.color = 'var(--dq-verified)';
    } else if (mode === 'preview') {
      this.el.statusLabel.textContent = 'Offline Preview';
      this.el.apiErrorMsg.textContent = errorText
        ? `API lokal tidak aktif (${errorText}). Menggunakan jaringan hub eksak + OSRM.`
        : 'Mode Preview aktif (jaringan hub eksak + OSRM).';
      this.el.apiErrorMsg.style.color = 'var(--dq-estimated)';
    } else {
      this.el.statusLabel.textContent = 'Menghubungkan…';
    }
  }

  async connectAndLoadPlaces() {
    this.updateConnectionBadge('checking');
    const { places, mode, error } = await this.api.loadPlaces();
    this.hubs = places;
    this.placesById = new Map(places.map((p) => [p.id, p]));
    this.map.setPlaces(places);
    this.updateConnectionBadge(mode, error);

    if (!this.fromPoint || !this.toPoint) {
      this.applyPreset('binus-unpad');
    } else {
      this.placesById.set(this.fromPoint.id, this.fromPoint);
      this.placesById.set(this.toPoint.id, this.toPoint);
      await this.runSearch();
    }
  }

  async runSearch() {
    if (!this.fromPoint || !this.toPoint) return;

    this.el.searchBtn.disabled = true;
    const prevBtnHtml = this.el.searchBtn.innerHTML;
    this.el.searchBtn.innerHTML = `<span>Mencari hub terdekat &amp; jarak OSRM…</span>`;

    try {
      const res = await this.api.searchJourneys(
        this.fromPoint,
        this.toPoint,
        this.getAllowedModesSet(),
        this.hubs
      );
      this.updateConnectionBadge(res.mode, this.api.lastError);
      this.journeys = res.journeys;
      this.selectedIndex = 0;

      if (res.notice) {
        this.el.noticeBox.hidden = false;
        this.el.noticeBox.className = `rw-notice ${res.mode === 'live' ? 'is-live' : 'is-preview'}`;
        this.el.noticeBox.innerHTML = `
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>
          <span>${res.notice}</span>
        `;
      } else {
        this.el.noticeBox.hidden = true;
      }

      this.applySortAndRender({ refitMap: true });
    } finally {
      this.el.searchBtn.disabled = false;
      this.el.searchBtn.innerHTML = prevBtnHtml;
    }
  }

  applySortAndRender({ refitMap = true } = {}) {
    const sorted = [...this.journeys].sort((a, b) => {
      if (this.sortBy === 'time') {
        return a.totalMinutes - b.totalMinutes || a.totalFareRupiah - b.totalFareRupiah;
      }
      if (this.sortBy === 'transfers') {
        return a.transferCount - b.transferCount || a.totalFareRupiah - b.totalFareRupiah;
      }
      return a.totalFareRupiah - b.totalFareRupiah || a.totalMinutes - b.totalMinutes;
    });

    this.journeys = sorted;
    if (this.selectedIndex >= this.journeys.length) {
      this.selectedIndex = 0;
    }

    const fromShort = this.fromPoint ? this.fromPoint.name.split(',')[0] : '';
    const toShort = this.toPoint ? this.toPoint.name.split(',')[0] : '';
    this.el.routeHeadline.textContent = `${fromShort} → ${toShort}`;
    this.el.routeCount.textContent = `${this.journeys.length} opsi`;

    renderRouteCards(this.el.routeList, this.journeys, this.selectedIndex, (idx) =>
      this.selectRoute(idx)
    );

    const activeJourney = this.journeys[this.selectedIndex] || null;
    renderJourneyDetail(
      this.el.detailWrap,
      this.el.inspectorBadge,
      activeJourney,
      this.placesById,
      {
        onHoverLeg: (legIdx) => this.map.highlightLeg(legIdx),
        onClickLeg: (legIdx) => this.map.focusLeg(legIdx),
      }
    );

    renderMapBanner(this.el.mapBanner, this.fromPoint, this.toPoint, activeJourney);
    this.map.renderRoutes(this.journeys, this.selectedIndex, this.fromPoint, this.toPoint, {
      refit: refitMap,
    });
  }

  selectRoute(idx) {
    if (idx < 0 || idx >= this.journeys.length) return;
    this.selectedIndex = idx;
    const activeJourney = this.journeys[this.selectedIndex];

    renderRouteCards(this.el.routeList, this.journeys, this.selectedIndex, (i) =>
      this.selectRoute(i)
    );
    renderJourneyDetail(
      this.el.detailWrap,
      this.el.inspectorBadge,
      activeJourney,
      this.placesById,
      {
        onHoverLeg: (legIdx) => this.map.highlightLeg(legIdx),
        onClickLeg: (legIdx) => this.map.focusLeg(legIdx),
      }
    );
    renderMapBanner(this.el.mapBanner, this.fromPoint, this.toPoint, activeJourney);
    this.map.renderRoutes(this.journeys, this.selectedIndex, this.fromPoint, this.toPoint, {
      refit: true,
    });
  }

  syncLegHighlightFromMap(legIdx) {
    this.el.detailWrap.querySelectorAll('.rw-leg-item').forEach((item) => {
      item.classList.toggle('is-highlighted', Number(item.dataset.legIndex) === legIdx);
    });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const app = new RouteWiseApp();
  app.init();
});
