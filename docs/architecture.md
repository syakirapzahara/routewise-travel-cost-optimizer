# RouteWise — Architecture Notes

## Strict Clean Architecture (Backend)

```text
RouteWise.Api ──▶ RouteWise.Application ──▶ RouteWise.Core ◀── RouteWise.Infrastructure
   (HTTP)          (Use Cases + Cache)      (Domain + Ports      (EF Core + OSRM HTTP)
                                             + Algorithms)
```

- **RouteWise.Core**: Zero framework/web packages. Houses immutable domain records (`Place`, `Connection`, `Journey`, `HubType`, `TransportMode`, `DataQuality`), outbound ports (`ITransportGraphRepository`, `IRoadRoutingService`), and both `CheapestJourneyPlanner` and `ParetoJourneyPlanner`.
- **RouteWise.Application**: Depends strictly on `RouteWise.Core` (never `Infrastructure`). Orchestrates thread-safe in-memory `TransportGraph` caching (`CachedGraphProvider`), lightweight `PlaceService`, and exact-location door-to-door `JourneyService` with category-aware nearest-hub OSRM snapping.
- **RouteWise.Infrastructure**: Implements `ITransportGraphRepository` (EF Core + SQL Server with foreign keys on both `FromPlaceId` and `ToPlaceId`), `OsrmRoadRoutingService` (with Haversine × 1.35 fallback), and the typed Indonesian hub `DatabaseSeeder`.
- **RouteWise.Api**: Thin HTTP layer exposing `GET /api/places`, `GET /api/journeys/cheapest`, `POST /api/journeys/plan`, `/health`, and RFC 7807 `ProblemDetails` via `GlobalExceptionHandler`.

## Frontend Architecture (`client/`)

Feature-based React 19 + TypeScript + Vite + Tailwind CSS v4 architecture:
- `features/planner`: Live Nominatim + Photon OpenStreetMap free-text specific place search + click-on-map reverse geocoding.
- `features/routes`: Spacious 2-pane UX switching cleanly between Pareto comparison cards (`RouteListView`) and focused Door-to-Door breakdown (`ItineraryDetailView`).
- `features/map`: Leaflet cartographic canvas with zoom-aware numbered transfer nodes (`1, 2, 3`), real OSRM street polylines, and curved Bezier flight arcs.
- `services/routeWiseApi.ts`: Consumes `POST /api/journeys/plan` when the ASP.NET Core backend is live, with transparent fallback to Offline Preview mode.

## First-Class Data Quality Policy

| Tag | Meaning |
|---|---|
| `Verified` | Official fixed tariff (MRT, KRL, TransJakarta flat Rp 3.500, Whoosh, KAI PSO, Walk Rp 0). |
| `Estimated` | Computed from real road distance (OSRM) + published reference fare models. |
| `Unavailable` | No reliable fare source. Never priced as Rp 0 by the optimizer. |

`Journey.OverallQuality` always equals its least-trusted leg.
