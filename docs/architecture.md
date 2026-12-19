# RouteWise — Architecture Notes

## Monorepo Layout

The repository is split into two top-level deployable units:
- **`backend/`** — ASP.NET Core (.NET 10) REST API following strict Clean Architecture.
- **`frontend/`** — React 19 + TypeScript + Vite + Tailwind CSS v4 + Leaflet.js single-page app.

## Strict Clean Architecture (`backend/`)

```text
RouteWise.Api ──▶ RouteWise.Application ──▶ RouteWise.Core ◀── RouteWise.Infrastructure
   (HTTP)          (Use Cases + Cache)      (Domain + Ports      (EF Core + OSRM HTTP)
                                             + Algorithms)
```

- **RouteWise.Core**: Zero framework/web packages. Houses immutable domain records (`Place`, `Connection`, `Journey`, `HubType`, `TransportMode`, `DataQuality`), outbound ports (`ITransportGraphRepository`, `IRoadRoutingService`), and both `CheapestJourneyPlanner` and `ParetoJourneyPlanner`.
- **RouteWise.Application**: Depends strictly on `RouteWise.Core` (never `Infrastructure`). Orchestrates thread-safe in-memory `TransportGraph` caching (`CachedGraphProvider`), lightweight `PlaceService`, and exact-location door-to-door `JourneyService` with category-aware nearest-hub OSRM snapping.
- **RouteWise.Infrastructure**: Implements `ITransportGraphRepository` (EF Core + SQL Server with foreign keys on both `FromPlaceId` and `ToPlaceId`), `OsrmRoadRoutingService` (with Haversine × 1.35 fallback), and the typed Indonesian hub `DatabaseSeeder`.
- **RouteWise.Api**: Thin HTTP layer exposing `GET /api/places`, `GET /api/journeys/cheapest`, `POST /api/journeys/plan`, `/health`, and RFC 7807 `ProblemDetails` via `GlobalExceptionHandler`.

## Frontend Architecture (`frontend/`)

Feature-based React 19 + TypeScript + Vite + Tailwind CSS v4 architecture:
- `features/planner`: Live Nominatim + Photon OpenStreetMap free-text specific place search, browser geolocation, and click-on-map reverse geocoding.
- `features/routes`: Side-by-side 2-column workspace pairing Pareto comparison cards (`RouteListView`) with collapsible Door-to-Door segment breakdown (`ItineraryDetailView`), plus `localStorage` recent searches.
- `features/map`: Leaflet cartographic canvas with zoom-aware numbered transfer nodes (`1, 2, 3`), real OSRM street polylines, and curved Bezier flight arcs.
- `services/routeWiseApi.ts`: Consumes `POST /api/journeys/plan` when the ASP.NET Core backend is live, with transparent client-side Pareto fallback.

## First-Class Data Quality Policy

| Tag | Meaning |
|---|---|
| `Verified` | Official fixed tariff (MRT, KRL, TransJakarta flat Rp 3.500, Whoosh, KAI PSO, Walk Rp 0). |
| `Estimated` | Computed from real road distance (OSRM) + GoRide/GrabBike consumer fare model & published operator reference fares. |
| `Unavailable` | No reliable fare source. Never priced as Rp 0 by the optimizer. |

`Journey.OverallQuality` always equals its least-trusted leg.
