# RouteWise — Multimodal Travel Cost Optimizer

A web application that finds and ranks every way to travel between two places in
Indonesia — train, bus, ferry, flight, ojek, or walking — ordered by total
door-to-door **cost**, **travel time**, or **number of transfers**.

> **Pitch:** "Want to go from Jakarta to Bali? Here are the 3 cheapest ways,
> with the real total cost — door to door."

## Why this is not just another route finder

- **Multimodal.** One trip can chain several modes (walk → KRL → train → ferry).
- **Multi-criteria ranking.** A multi-criteria shortest-path algorithm surfaces
  **Pareto-optimal** routes: options where no alternative is both cheaper *and*
  faster at the same time.
- **Honest data.** Every price is labelled **verified** (from an official GTFS
  feed), **estimated** (computed from distance + a published fare model), or
  **unavailable**. The app never invents a number.

## Tech stack

| Layer     | Choice                                             |
|-----------|----------------------------------------------------|
| Backend   | C# · ASP.NET Core Web API (.NET 10)                |
| Data      | SQL Server · Entity Framework Core                 |
| Algorithm | Custom graph engine (Dijkstra / multi-criteria)    |
| Geo data  | OpenStreetMap · GTFS feeds                          |
| Frontend  | HTML · Bootstrap 5 · Leaflet.js                    |

## Repository layout

```
routewise/
├─ src/
│  ├─ RouteWise.Api/            # ASP.NET Core MVC controllers (HTTP layer)
│  ├─ RouteWise.Application/    # Services the API calls (thin orchestration)
│  ├─ RouteWise.Core/           # Domain model + routing algorithm (no framework deps)
│  └─ RouteWise.Infrastructure/ # EF Core DbContext, entities, repositories, seed
├─ tests/
│  └─ RouteWise.Core.Tests/     # Unit tests for the routing engine
├─ frontend/                    # Static HTML/Bootstrap/Leaflet client (planned)
└─ docs/                        # Architecture notes, data-quality policy
```

## Layered architecture

- **Core** — domain records + Dijkstra planner. No framework. Fully testable.
- **Infrastructure** — EF Core `Place`/`Connection` tables, a repository that
  builds the graph from SQL Server, and a one-time seeder.
- **Application** — `JourneyService` loads the graph and runs the planner.
- **Api** — MVC controllers (`PlacesController`, `JourneysController`) map
  domain objects to response contracts.

Dependencies point inward: Api → Application → Core, Infrastructure → Core.

## API endpoints

| Method | Route | Returns |
|--------|-------|---------|
| GET | `/api/places` | All places (map markers, origin/destination picks) |
| GET | `/api/journeys/cheapest?from=JKT&to=DPS` | Cheapest journey with legs + fare tags |

## Status

Backend in place: SQL Server + EF Core data layer, repository/service/controller
layers, a Dijkstra cheapest-path planner, and an honest seed network
(Jakarta → Bali). Multi-criteria (Pareto) planner and the Leaflet frontend come next.

## Build (once the backend is implemented)

```bash
dotnet build
dotnet run --project src/RouteWise.Api
```

## Design decisions I own

- Separated **Core** (algorithm, no framework) from **Api** (HTTP) and
  **Infrastructure** (data) so the routing logic stays testable and portable.
- Data-quality tagging is a first-class domain concept, not an afterthought.
- Started with the national-graph model so expanding from Java to other islands
  does not require re-architecting.
