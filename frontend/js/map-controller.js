/**
 * Leaflet.js Modern Cartographic Map Controller for RouteWise.
 *
 * Displays exact stop names & facility types on hover/popup, renders OSRM road
 * polylines for first/last-mile access, and keeps the map clean by showing full
 * text badges for active stops while keeping inactive hubs uncluttered.
 */

import { HUB_TYPE_LABELS, MODE_META, formatDuration, formatRupiah } from './config.js';

function buildCurvedArc(fromLatLng, toLatLng, steps = 28) {
  const [lat1, lng1] = fromLatLng;
  const [lat2, lng2] = toLatLng;
  const midLat = (lat1 + lat2) / 2;
  const midLng = (lng1 + lng2) / 2;
  const dist = Math.hypot(lat2 - lat1, lng2 - lng1);
  const lift = Math.min(Math.max(dist * 0.18, 0.35), 1.6);

  const ctrlLat = midLat + lift;
  const ctrlLng = midLng;

  const points = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const inv = 1 - t;
    points.push([
      inv * inv * lat1 + 2 * inv * t * ctrlLat + t * t * lat2,
      inv * inv * lng1 + 2 * inv * t * ctrlLng + t * t * lng2,
    ]);
  }
  return points;
}

function shortenLabel(name, fallbackCode) {
  if (!name) return fallbackCode || 'PIN';
  const clean = name.split('(')[0].split(',')[0].trim();
  return clean.length > 20 ? `${clean.slice(0, 18)}…` : clean;
}

export class RouteMapController {
  constructor(containerId, { onSelectRoute, onHoverLeg, onMapPick }) {
    this.onSelectRoute = onSelectRoute;
    this.onHoverLeg = onHoverLeg;
    this.onMapPick = onMapPick;
    this.pickTarget = null;

    this.map = L.map(containerId, {
      center: [-6.65, 107.4],
      zoom: 8,
      zoomControl: false,
      attributionControl: true,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(this.map);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 18,
    }).addTo(this.map);

    this.altRoutesLayer = L.layerGroup().addTo(this.map);
    this.activeRouteLayer = L.layerGroup().addTo(this.map);
    this.markersLayer = L.layerGroup().addTo(this.map);

    this.placesById = new Map();
    this.activeLegPolylines = [];
    this.lastRouteBounds = null;
    this.showAllHubs = true;
    this.lastRenderArgs = null;

    this.map.on('click', (e) => {
      if (!this.pickTarget) return;
      const target = this.pickTarget;
      this.setPickTarget(null);
      if (this.onMapPick) {
        this.onMapPick(target, e.latlng.lat, e.latlng.lng);
      }
    });
  }

  setPickTarget(target) {
    this.pickTarget = target;
  }

  setPlaces(places) {
    this.placesById = new Map(places.map((p) => [p.id, p]));
  }

  setShowAllHubs(show) {
    this.showAllHubs = show;
    if (this.lastRenderArgs) {
      this.renderRoutes(...this.lastRenderArgs, { refit: false });
    }
  }

  getLegCoordinates(leg) {
    if (Array.isArray(leg.geometry) && leg.geometry.length >= 2) {
      return leg.geometry;
    }

    const from = this.placesById.get(leg.fromPlaceId);
    const to = this.placesById.get(leg.toPlaceId);
    if (!from || !to) return null;

    const a = [from.latitude, from.longitude];
    const b = [to.latitude, to.longitude];
    const meta = MODE_META[leg.mode] || MODE_META.Bus;
    return meta.curved ? buildCurvedArc(a, b) : [a, b];
  }

  renderRoutes(journeys, selectedIndex, fromPoint, toPoint, { refit = true } = {}) {
    this.lastRenderArgs = [journeys, selectedIndex, fromPoint, toPoint];
    this.altRoutesLayer.clearLayers();
    this.activeRouteLayer.clearLayers();
    this.markersLayer.clearLayers();
    this.activeLegPolylines = [];

    if (fromPoint) this.placesById.set(fromPoint.id, fromPoint);
    if (toPoint) this.placesById.set(toPoint.id, toPoint);

    const fromId = fromPoint?.id;
    const toId = toPoint?.id;
    const selectedJourney = journeys[selectedIndex] || null;
    const activeStopIds = new Set();
    if (fromId) activeStopIds.add(fromId);
    if (toId) activeStopIds.add(toId);

    // 1. Faint alternative Pareto routes (click to switch)
    journeys.forEach((journey, idx) => {
      if (idx === selectedIndex) return;
      journey.legs.forEach((leg) => {
        const coords = this.getLegCoordinates(leg);
        if (!coords) return;
        const altLine = L.polyline(coords, {
          color: '#64748b',
          weight: 2.3,
          opacity: 0.24,
          dashArray: '5, 5',
        });
        altLine.on('click', () => {
          if (this.onSelectRoute) this.onSelectRoute(idx);
        });
        altLine.bindTooltip(
          `<strong>${journey.strategyLabel}</strong> · ${formatRupiah(journey.totalFareRupiah)} (${formatDuration(journey.totalMinutes)})<br><span style="font-size:11px;opacity:0.8">Klik untuk memilih rute ini</span>`,
          { sticky: true, direction: 'top' }
        );
        altLine.addTo(this.altRoutesLayer);
      });
    });

    // 2. Active route segments with crisp white casing + semantic mode stroke
    const boundsPoints = [];
    if (selectedJourney) {
      selectedJourney.legs.forEach((leg, legIdx) => {
        activeStopIds.add(leg.fromPlaceId);
        activeStopIds.add(leg.toPlaceId);

        const coords = this.getLegCoordinates(leg);
        if (!coords) return;
        boundsPoints.push(...coords);

        const meta = MODE_META[leg.mode] || MODE_META.Bus;
        const fromPlace = this.placesById.get(leg.fromPlaceId);
        const toPlace = this.placesById.get(leg.toPlaceId);

        const casing = L.polyline(coords, {
          color: '#ffffff',
          weight: meta.weight + 3,
          opacity: 0.92,
          interactive: false,
        }).addTo(this.activeRouteLayer);

        const stroke = L.polyline(coords, {
          color: meta.color,
          weight: meta.weight,
          opacity: 0.96,
          dashArray: meta.dashArray,
          lineCap: 'round',
          lineJoin: 'round',
        }).addTo(this.activeRouteLayer);

        const fromLbl = shortenLabel(fromPlace?.name, leg.fromPlaceId);
        const toLbl = shortenLabel(toPlace?.name, leg.toPlaceId);

        stroke.bindTooltip(
          `<div style="font-family:'Plus Jakarta Sans',sans-serif;font-size:12px">
            <strong style="color:${meta.color}">${meta.label}</strong> · ${fromLbl} → ${toLbl}<br>
            <span>${formatRupiah(leg.fareRupiah)} · ${formatDuration(leg.minutes)} · ${leg.fareQuality}</span>
          </div>`,
          { sticky: true, direction: 'top' }
        );

        stroke.on('mouseover', () => {
          this.highlightLeg(legIdx);
          if (this.onHoverLeg) this.onHoverLeg(legIdx);
        });
        stroke.on('mouseout', () => {
          this.highlightLeg(-1);
          if (this.onHoverLeg) this.onHoverLeg(-1);
        });

        this.activeLegPolylines.push({ legIdx, casing, stroke, meta, coords });
      });
    } else {
      if (fromPoint) boundsPoints.push([fromPoint.latitude, fromPoint.longitude]);
      if (toPoint) boundsPoints.push([toPoint.latitude, toPoint.longitude]);
    }

    // 3. Draw active stops (with crisp labels) + subtle dots for inactive network hubs
    for (const place of this.placesById.values()) {
      const isOrigin = place.id === fromId;
      const isDest = place.id === toId;
      const isActiveStop = activeStopIds.has(place.id);

      if (place.isCustom && !isOrigin && !isDest) continue;
      if (!this.showAllHubs && !isActiveStop) continue;

      const classes = ['rw-hub-marker'];
      if (isOrigin) classes.push('is-origin');
      else if (isDest) classes.push('is-dest');
      else if (isActiveStop) classes.push('is-active-stop');
      else classes.push('is-dimmed');

      // Show readable labels on Origin, Destination, and Active Route Transit Stops;
      // keep inactive network hubs as clean clickable dots so dense areas (Jakarta/Bandung) stay clutter-free!
      const showLabel = isOrigin || isDest || isActiveStop;
      const labelText = isOrigin || isDest
        ? shortenLabel(place.name, place.code)
        : shortenLabel(place.name, place.id);
      const labelHtml = showLabel ? `<span class="rw-hub-label">${labelText}</span>` : '';

      const icon = L.divIcon({
        className: '',
        html: `<div class="${classes.join(' ')}">
          <span class="rw-hub-dot"></span>
          ${labelHtml}
        </div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const marker = L.marker([place.latitude, place.longitude], {
        icon,
        zIndexOffset: isOrigin || isDest ? 900 : isActiveStop ? 600 : 100,
      });

      const typeBadge = HUB_TYPE_LABELS[place.hubType] || 'Hub Transit';
      const roleText = isOrigin
        ? 'Titik Berangkat'
        : isDest
          ? 'Titik Tujuan'
          : isActiveStop
            ? `Transit · ${typeBadge}`
            : typeBadge;

      marker.bindPopup(
        `<div style="min-width:185px">
          <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:#0f5c63;letter-spacing:0.04em">${roleText}</div>
          <div style="font-weight:700;font-size:13px;margin:2px 0">${place.name}</div>
          <div style="font-size:11.5px;color:#475563">${place.address || place.city || ''}</div>
          <div style="font-family:'IBM Plex Mono',monospace;font-size:10px;color:#738291;margin-top:4px">${place.latitude.toFixed(4)}, ${place.longitude.toFixed(4)}</div>
        </div>`
      );

      marker.addTo(this.markersLayer);
    }

    if (boundsPoints.length >= 2) {
      this.lastRouteBounds = L.latLngBounds(boundsPoints);
      if (refit) this.fitRoute();
    } else if (boundsPoints.length === 1 && refit) {
      this.map.setView(boundsPoints[0], 11, { animate: true });
    }
  }

  highlightLeg(legIdx) {
    this.activeLegPolylines.forEach((item) => {
      if (legIdx === -1) {
        item.stroke.setStyle({ weight: item.meta.weight, opacity: 0.96 });
        item.casing.setStyle({ weight: item.meta.weight + 3, opacity: 0.92 });
      } else if (item.legIdx === legIdx) {
        item.stroke.setStyle({ weight: item.meta.weight + 2.5, opacity: 1 });
        item.casing.setStyle({ weight: item.meta.weight + 6, opacity: 1 });
        item.stroke.bringToFront();
      } else {
        item.stroke.setStyle({ weight: item.meta.weight, opacity: 0.32 });
        item.casing.setStyle({ weight: item.meta.weight + 2, opacity: 0.32 });
      }
    });
  }

  focusLeg(legIdx) {
    const item = this.activeLegPolylines.find((p) => p.legIdx === legIdx);
    if (!item) return;
    this.highlightLeg(legIdx);
    this.map.fitBounds(L.latLngBounds(item.coords), {
      padding: [65, 65],
      maxZoom: 14,
      animate: true,
    });
  }

  fitRoute() {
    if (this.lastRouteBounds) {
      this.map.fitBounds(this.lastRouteBounds, {
        paddingTopLeft: [42, 92],
        paddingBottomRight: [42, 60],
        maxZoom: 13,
        animate: true,
      });
    }
  }

  invalidateSize() {
    this.map.invalidateSize();
  }
}
