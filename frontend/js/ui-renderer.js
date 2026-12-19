/**
 * RouteWise UI Renderer
 * Always displays EXACT named stops, facility type badges (Pool Shuttle, Stasiun MRT,
 * Stasiun KRL, Halte TransJakarta, Stasiun Whoosh, Terminal Bus, Stasiun KAI),
 * and street addresses — never vague city names like "Ojek -> Jakarta".
 */

import {
  DATA_QUALITY_META,
  HUB_TYPE_LABELS,
  MODE_META,
  formatDuration,
  formatRupiah,
  haversineKm,
} from './config.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function exactStopName(place, fallbackId, maxLen = 36) {
  if (!place) return fallbackId || '-';
  const name = (place.name || fallbackId || '').trim();
  return name.length > maxLen ? `${name.slice(0, maxLen - 1)}…` : name;
}

function stopTypeTag(place) {
  if (!place) return '';
  if (place.isCustom) return 'PIN';
  return HUB_TYPE_LABELS[place.hubType] || place.id;
}

export function renderQualityBadge(quality) {
  const dq = DATA_QUALITY_META[quality] || DATA_QUALITY_META.Estimated;
  return `<span class="rw-dq-badge" data-quality="${escapeHtml(dq.label)}" title="${escapeHtml(dq.shortDesc)}">
    ${dq.dotSvg}
    <span>${escapeHtml(dq.label)}</span>
  </span>`;
}

export function renderRouteCards(container, journeys, selectedIndex, onSelect) {
  if (!journeys || journeys.length === 0) {
    container.innerHTML = `
      <div class="rw-empty-state">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#738291" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 12h8"/><path d="m12 8 4 4-4 4"/></svg>
        <h4>Rute tidak ditemukan</h4>
        <p>Coba aktifkan moda akses lain (seperti Ojek, MRT/KRL/TJ, atau Shuttle) lalu cari lagi.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = journeys
    .map((journey, idx) => {
      const isSelected = idx === selectedIndex;
      const totalMins = Math.max(journey.totalMinutes, 1);

      const barSegments = journey.legs
        .map((leg) => {
          const meta = MODE_META[leg.mode] || MODE_META.Bus;
          const pct = Math.max(7, Math.round((leg.minutes / totalMins) * 100));
          return `<div class="rw-mode-bar-seg" style="flex:${pct} 1 0;background:${meta.color}" title="${escapeHtml(meta.label)} · ${formatDuration(leg.minutes)}"></div>`;
        })
        .join('');

      const chainPills = journey.legs
        .map((leg, lIdx) => {
          const meta = MODE_META[leg.mode] || MODE_META.Bus;
          const arrow = lIdx < journey.legs.length - 1 ? `<span class="rw-chain-arrow">›</span>` : '';
          return `<span class="rw-chain-mode" style="background:${meta.bg};color:${meta.color}">
              ${meta.iconSvg}
              <span>${escapeHtml(meta.label)}</span>
            </span>${arrow}`;
        })
        .join('');

      const transferLabel =
        journey.transferCount === 0 ? 'Langsung' : `${journey.transferCount} transit`;

      return `
        <article class="rw-route-card ${isSelected ? 'is-selected' : ''}" data-route-index="${idx}" tabindex="0" role="button" aria-pressed="${isSelected}">
          <div class="rw-card-top">
            <span class="rw-strategy-tag" data-tag="${escapeHtml(journey.strategyTag || 'pareto')}">
              ${escapeHtml(journey.strategyLabel || 'Opsi Rute')}
            </span>
            ${renderQualityBadge(journey.overallQuality)}
          </div>
          <div class="rw-card-metrics">
            <span class="rw-fare-main">${formatRupiah(journey.totalFareRupiah)}</span>
            <span class="rw-time-meta">
              <strong>${formatDuration(journey.totalMinutes)}</strong> · ${escapeHtml(transferLabel)}
            </span>
          </div>
          <div class="rw-mode-bar">${barSegments}</div>
          <div class="rw-chain-strip">${chainPills}</div>
        </article>
      `;
    })
    .join('');

  container.querySelectorAll('.rw-route-card').forEach((card) => {
    const idx = Number(card.dataset.routeIndex);
    card.addEventListener('click', () => onSelect(idx));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onSelect(idx);
      }
    });
  });
}

export function renderJourneyDetail(container, badgeSlot, journey, placesById, { onHoverLeg, onClickLeg }) {
  if (!journey) {
    if (badgeSlot) badgeSlot.innerHTML = '';
    container.innerHTML = `
      <div class="rw-empty-state" style="margin-top:8px">
        <h4>Belum ada rute dipilih</h4>
        <p>Pilih salah satu opsi rute di panel kiri untuk melihat rincian lokasi eksak tiap segmen.</p>
      </div>
    `;
    return;
  }

  if (badgeSlot) {
    badgeSlot.innerHTML = renderQualityBadge(journey.overallQuality);
  }

  const lastLeg = journey.legs[journey.legs.length - 1];
  const destPlace = placesById.get(lastLeg.toPlaceId);

  const legItemsHtml = journey.legs
    .map((leg, idx) => {
      const meta = MODE_META[leg.mode] || MODE_META.Bus;
      const fromPlace = placesById.get(leg.fromPlaceId);
      const toPlace = placesById.get(leg.toPlaceId);
      const isDashed = Boolean(meta.dashArray);

      const fromAddressHtml = fromPlace?.address
        ? `<div style="font-size:10px;color:var(--rw-ink-muted);margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="${escapeHtml(fromPlace.address)}">${escapeHtml(fromPlace.address)}</div>`
        : '';

      return `
        <div class="rw-leg-item" data-leg-index="${idx}">
          <div class="rw-leg-track">
            <span class="rw-track-node" style="border-color:${meta.color}"></span>
            <span class="rw-track-line ${isDashed ? 'is-dashed' : ''}" style="background:${meta.color};color:${meta.color}"></span>
          </div>
          <div class="rw-leg-body">
            <div class="rw-stop-row">
              <span class="rw-stop-name" title="${escapeHtml(fromPlace?.name || leg.fromPlaceId)}">${escapeHtml(exactStopName(fromPlace, leg.fromPlaceId, 32))}</span>
              <span class="rw-stop-code">${escapeHtml(stopTypeTag(fromPlace))}</span>
            </div>
            ${fromAddressHtml}
            <div class="rw-leg-card">
              <div class="rw-leg-mode-info">
                <span class="rw-leg-mode-icon" style="background:${meta.bg};color:${meta.color}">
                  ${meta.iconSvg}
                </span>
                <div style="min-width:0">
                  <div class="rw-leg-mode-title" title="${escapeHtml(meta.label)} menuju ${escapeHtml(toPlace?.name || leg.toPlaceId)}">
                    ${escapeHtml(meta.label)} → ${escapeHtml(exactStopName(toPlace, leg.toPlaceId, 28))}
                  </div>
                  <div class="rw-leg-mode-meta">
                    ${formatDuration(leg.minutes)}${leg.note ? ` · ${escapeHtml(leg.note)}` : ''}
                  </div>
                </div>
              </div>
              <div class="rw-leg-fare-col">
                <span class="rw-leg-fare">${formatRupiah(leg.fareRupiah)}</span>
                <div style="margin-top:2px">${renderQualityBadge(leg.fareQuality)}</div>
              </div>
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  const counts = { Verified: 0, Estimated: 0, Unavailable: 0 };
  journey.legs.forEach((l) => {
    if (counts[l.fareQuality] !== undefined) counts[l.fareQuality] += 1;
  });

  const parts = [];
  if (counts.Verified > 0) parts.push(`${counts.Verified} Verified`);
  if (counts.Estimated > 0) parts.push(`${counts.Estimated} Estimated`);
  if (counts.Unavailable > 0) parts.push(`${counts.Unavailable} Unavailable`);

  const honestyRuleText =
    journey.overallQuality === 'Verified'
      ? 'Seluruh segmen menggunakan tarif resmi terverifikasi.'
      : `${parts.join(', ')}. Kualitas rute mengikuti segmen terlemah (${journey.overallQuality}).`;

  const destAddrHtml = destPlace?.address
    ? `<div style="font-size:10px;color:var(--rw-ink-muted);margin-top:1px">${escapeHtml(destPlace.address)}</div>`
    : '';

  container.innerHTML = `
    <div class="rw-timeline">
      ${legItemsHtml}
      <div class="rw-leg-terminal" style="align-items:start">
        <div class="rw-leg-track" style="padding-top:3px">
          <span class="rw-track-node"></span>
        </div>
        <div style="min-width:0">
          <div class="rw-stop-row">
            <span class="rw-stop-name" title="${escapeHtml(destPlace?.name || lastLeg.toPlaceId)}">${escapeHtml(exactStopName(destPlace, lastLeg.toPlaceId, 32))}</span>
            <span class="rw-stop-code">${escapeHtml(stopTypeTag(destPlace))}</span>
          </div>
          ${destAddrHtml}
        </div>
      </div>
    </div>

    <div class="rw-audit-box">
      <div class="rw-audit-row">
        <span style="color:var(--rw-ink-secondary)">Total door-to-door</span>
        <strong class="tabular-nums" style="font-size:13.5px">${formatRupiah(journey.totalFareRupiah)}</strong>
      </div>
      <div class="rw-audit-row">
        <span style="color:var(--rw-ink-secondary)">Waktu tempuh · Transit</span>
        <strong class="tabular-nums">${formatDuration(journey.totalMinutes)} · ${journey.transferCount}×</strong>
      </div>
      <div class="rw-audit-note">${escapeHtml(honestyRuleText)}</div>
    </div>
  `;

  container.querySelectorAll('.rw-leg-item').forEach((item) => {
    const legIdx = Number(item.dataset.legIndex);
    item.addEventListener('mouseenter', () => {
      item.classList.add('is-highlighted');
      if (onHoverLeg) onHoverLeg(legIdx);
    });
    item.addEventListener('mouseleave', () => {
      item.classList.remove('is-highlighted');
      if (onHoverLeg) onHoverLeg(-1);
    });
    item.addEventListener('click', () => {
      if (onClickLeg) onClickLeg(legIdx);
    });
  });
}

export function renderMapBanner(bannerEl, fromPoint, toPoint, journey) {
  if (!fromPoint || !toPoint) {
    bannerEl.innerHTML = `
      <div class="rw-map-banner-kicker">RouteWise Atlas</div>
      <div class="rw-map-banner-title">Ketik alamat atau klik peta</div>
    `;
    return;
  }

  const approxKm = Math.round(
    haversineKm(fromPoint.latitude, fromPoint.longitude, toPoint.latitude, toPoint.longitude)
  );

  const fromLabel = exactStopName(fromPoint, fromPoint.code, 22);
  const toLabel = exactStopName(toPoint, toPoint.code, 22);

  const metaHtml = journey
    ? `<strong style="color:var(--rw-ink)">${formatRupiah(journey.totalFareRupiah)}</strong>
       <span>·</span>
       <span>${formatDuration(journey.totalMinutes)}</span>
       <span>·</span>
       <span>~${approxKm.toLocaleString('id-ID')} km</span>`
    : `<span>~${approxKm.toLocaleString('id-ID')} km garis lurus</span>`;

  bannerEl.innerHTML = `
    <div class="rw-map-banner-kicker">${escapeHtml(journey?.strategyLabel || 'Koridor')} · ${journey ? `${journey.legs.length} segmen` : 'Pencarian'}</div>
    <div class="rw-map-banner-title">${escapeHtml(fromLabel)} → ${escapeHtml(toLabel)}</div>
    <div class="rw-map-banner-meta">${metaHtml}</div>
  `;
}
