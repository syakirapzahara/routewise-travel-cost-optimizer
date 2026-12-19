# RouteWise — Indonesia Multimodal Door-to-Door Travel Cost Optimizer

A fullstack monorepo web application that discovers and compares **door-to-door** multimodal journeys across Indonesia — chaining urban transit (**MRT, KRL, LRT, TransJakarta**), intercity services (**Whoosh, Kereta KAI, Shuttle, Bus AKAP, Ferry, Flight**), and exact-address first/last-mile access (**Ojek Online GoRide/GrabBike estimate & Walk via OSRM**) — ranked by **total cost**, **total travel time (including boarding buffers)**, and **transfers**.

> **Pitch:** *"Enter any specific origin and destination in Indonesia (e.g. Blok M Square → Bandara CGK or Bundaran HI → Gedung Sate). Compare the cheapest, balanced, and fastest door-to-door combinations with honest fare transparency."*

---

## Key Engineering Highlights

- **Clear Monorepo Separation (`backend/` & `frontend/`):** Independent deployable units — ASP.NET Core Web API in `backend/` and React + TypeScript SPA in `frontend/`.
- **Strict Clean Architecture (.NET 10):** Dependencies strictly point inward (`Api → Application → Core ← Infrastructure`). `RouteWise.Core` has zero framework dependencies; outbound ports (`ITransportGraphRepository`, `IRoadRoutingService`) live in `Core/Ports`.
- **Multi-Criteria Pareto-Optimal Graph Engine:** Custom label-setting Pareto solver over `(Fare, TotalDuration, Transfers)` featuring:
  - **Integrated Fare-System Continuity** (TransJakarta flat Rp 3.500 across BRT corridors; continuous MRT rides without double base-fare billing)
  - **Leg Consolidation** (merges continuous same-system rides while preserving intermediate waypoints)
  - **Transparent Boarding/Transfer Buffers** per mode (`+5m` MRT to `+75m` Flight check-in)
  - **Calibrated First/Last-Mile Road Access** (thread-safe per-request OSRM snapping with GoRide/GrabBike consumer fare model)
- **Honest Data Quality Policy:** Every leg carries `Verified`, `Estimated`, or `Unavailable`. `FareRupiah` is nullable so unpriced legs are never falsely treated as Rp 0, and `Journey.OverallQuality` always reflects the weakest leg.
- **Modern Feature-Based React + TypeScript Frontend:** Built with React 19, TypeScript, Vite, Tailwind CSS v4, and Leaflet.js — featuring live **Nominatim + Photon OpenStreetMap** free-text specific place search, browser geolocation, `localStorage` recent searches, and a side-by-side 2-column + interactive map workspace.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Backend API** | C# · ASP.NET Core Web API (.NET 10) · RFC 7807 `ProblemDetails` · `/health` |
| **Database & ORM** | SQL Server · Entity Framework Core 9 |
| **Routing Engine** | Custom Multi-Criteria Pareto-Optimal & Dijkstra Graph Engine (`RouteWise.Core`) |
| **Geo & Road Data** | OpenStreetMap (Nominatim + Photon Geocoding, OSRM Road Routing) |
| **Frontend SPA** | React 19 · TypeScript · Vite · Tailwind CSS v4 · Leaflet.js · Lucide Icons |
| **Testing** | xUnit (`backend/tests/RouteWise.Core.Tests`) |

---

## Repository Structure

```text
routewise/
├─ backend/                             # ASP.NET Core (.NET 10) — Clean Architecture
│  ├─ Directory.Build.props
│  ├─ global.json
│  ├─ RouteWise.sln
│  ├─ src/
│  │  ├─ RouteWise.Core/                # Pure domain, Ports, Dijkstra & Pareto-optimal engine
│  │  ├─ RouteWise.Application/         # CachedGraphProvider, PlaceService, JourneyService
│  │  ├─ RouteWise.Infrastructure/      # EF Core SQL Server, Typed Seeder, OSRM HttpClient
│  │  └─ RouteWise.Api/                 # Thin HTTP Controllers, Contracts, ProblemDetails, /health
│  └─ tests/
│     └─ RouteWise.Core.Tests/          # xUnit tests for Dijkstra & Pareto routing rules
├─ frontend/                            # React 19 + TypeScript + Vite + Tailwind CSS v4 + Leaflet
│  ├─ index.html
│  ├─ package.json
│  ├─ vite.config.ts
│  └─ src/
│     ├─ components/                    # Shared UI primitives (QualityBadge, ModeIcon)
│     ├─ config/                        # Mode styles, boarding buffers, DataQuality rules
│     ├─ data/                          # Typed Indonesian hub & transit network dataset
│     ├─ engine/                        # Client-side Pareto fallback solver & GoRide/GrabBike fare model
│     ├─ features/
│     │  ├─ layout/                     # TopBar, DataPolicyModal
│     │  ├─ planner/                    # Specific free-text LocationSearchInput, SearchPanel
│     │  ├─ routes/                     # RouteCard, RouteListView, ItineraryDetailView
│     │  └─ map/                        # TransitMap (zoom-aware pins, OSRM polylines, flight arcs)
│     ├─ services/                      # Dual OSM geocoder, OSRM client, RouteWiseApi client
│     └─ types/                         # TypeScript contracts mirroring RouteWise.Api
├─ docs/
│  └─ architecture.md
└─ README.md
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
cd backend
dotnet test
dotnet run --project src/RouteWise.Api
```

### 2. Frontend (React + TypeScript + Vite)
```bash
cd frontend
npm install
npm run dev
```
Open `http://127.0.0.1:5173`. Vite proxies `/api/*` automatically to `http://localhost:5000` (and gracefully falls back to client-side Pareto planning + live OSRM road routing if the local SQL Server / API isn't running).
