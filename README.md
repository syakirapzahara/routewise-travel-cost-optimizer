# RouteWise — Indonesia Multimodal Door-to-Door Travel Cost Optimizer

A fullstack web application that discovers and compares **door-to-door** multimodal journeys across Indonesia — chaining urban transit (**MRT, KRL, LRT, TransJakarta**), intercity services (**Whoosh, Kereta KAI, Shuttle, Bus AKAP, Ferry, Flight**), and exact-address first/last-mile access (**Ojek, Walk via OSRM**) — ranked by **total cost**, **total travel time (including boarding buffers)**, and **transfers**.

> **Pitch:** *"Enter any specific origin and destination in Indonesia (e.g. BINUS Kemanggisan → UNPAD Jatinangor or Ubud). Compare the cheapest, balanced, and fastest door-to-door combinations with honest fare transparency."*

---

## Key Engineering Highlights

- **Strict Clean Architecture (.NET 10):** Dependencies strictly point inward (`Api → Application → Core ← Infrastructure`). `RouteWise.Core` has zero framework dependencies; outbound ports (`ITransportGraphRepository`, `IRoadRoutingService`) live in `Core/Ports`.
- **Multi-Criteria Pareto-Optimal Graph Engine:** Custom label-setting Pareto solver over `(Fare, TotalDuration, Transfers)` featuring:
  - **Integrated Fare-System Continuity** (TransJakarta flat Rp 3.500 across BRT corridors; continuous MRT rides without double base-fare billing)
  - **Leg Consolidation** (merges continuous same-system rides while preserving intermediate waypoints)
  - **Transparent Boarding/Transfer Buffers** per mode (`+5m` MRT to `+75m` Flight check-in)
  - **Virtual Exact-Location Augmentation** (thread-safe per-request OSRM first/last-mile snapping over a cached `TransportGraph`)
- **Honest Data Quality Policy:** Every leg carries `Verified`, `Estimated`, or `Unavailable`. `FareRupiah` is nullable so unpriced legs are never falsely treated as Rp 0, and `Journey.OverallQuality` always reflects the weakest leg.
- **Modern Feature-Based React + TypeScript Client:** Built with React 19, TypeScript, Vite, Tailwind CSS v4, and Leaflet.js — featuring live **Nominatim + Photon OpenStreetMap** free-text specific place search, click-on-map reverse geocoding, and a spacious 2-pane spatial UI.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Backend API** | C# · ASP.NET Core Web API (.NET 10) · RFC 7807 `ProblemDetails` · `/health` |
| **Database & ORM** | SQL Server · Entity Framework Core 9 |
| **Routing Engine** | Custom Multi-Criteria Pareto-Optimal & Dijkstra Graph Engine (`RouteWise.Core`) |
| **Geo & Road Data** | OpenStreetMap (Nominatim + Photon Geocoding, OSRM Road Routing) |
| **Frontend Client** | React 19 · TypeScript · Vite · Tailwind CSS v4 · Leaflet.js · Lucide Icons |
| **Testing** | xUnit (`tests/RouteWise.Core.Tests`) |

---

## Repository Structure

```text
routewise/
├─ Directory.Build.props
├─ global.json
├─ RouteWise.sln
├─ docs/
│  └─ architecture.md
├─ src/
│  ├─ RouteWise.Core/                   # Pure domain, Ports, Dijkstra & Pareto-optimal engine
│  ├─ RouteWise.Application/            # CachedGraphProvider, PlaceService, JourneyService
│  ├─ RouteWise.Infrastructure/         # EF Core SQL Server, Typed Seeder, OSRM HttpClient
│  └─ RouteWise.Api/                    # Thin HTTP Controllers, Contracts, ProblemDetails, /health
├─ tests/
│  └─ RouteWise.Core.Tests/             # xUnit tests for Dijkstra & Pareto routing rules
└─ client/                              # React + TypeScript + Vite + Tailwind CSS v4 + Leaflet
   └─ src/
      ├─ components/                    # Shared UI primitives (QualityBadge, ModeIcon)
      ├─ config/                        # Mode styles, boarding buffers, DataQuality rules
      ├─ data/                          # Offline preview mirror of the typed hub network
      ├─ engine/                        # Client-side preview fallback solver & fare models
      ├─ features/
      │  ├─ layout/                     # TopBar, DataPolicyModal
      │  ├─ planner/                    # Specific free-text LocationSearchInput, SearchPanel
      │  ├─ routes/                     # RouteCard, RouteListView, ItineraryDetailView
      │  └─ map/                        # TransitMap (zoom-aware pins, OSRM polylines, flight arcs)
      ├─ services/                      # Dual OSM geocoder, OSRM client, RouteWiseApi client
      └─ types/                         # TypeScript contracts mirroring RouteWise.Api
```

---

## API Endpoints

| Method | Route | Description |
|---|---|---|
| `GET` | `/health` | Service health check |
| `GET` | `/api/places` | All typed transit hubs (stations, shuttle pools, terminals, airports, ports) |
| `GET` | `/api/journeys/cheapest?from=JKT&to=DPS` | Single-criterion cheapest hub-to-hub route (Dijkstra) |
| `POST` | `/api/journeys/plan` | Multi-criteria Pareto door-to-door planning (hub IDs or exact custom coordinates) |

---

## Running Locally

### 1. Backend (ASP.NET Core .NET 10)
```bash
dotnet test
dotnet run --project src/RouteWise.Api
```

### 2. Frontend (React + TypeScript + Vite)
```bash
cd client
npm install
npm run dev
```
Open `http://localhost:5173`. Vite proxies `/api/*` automatically to `http://localhost:5000` (and gracefully enters **Offline Preview** mode with live OSRM road routing if the local SQL Server / API isn't running).
