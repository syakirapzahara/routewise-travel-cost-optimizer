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
│  ├─ RouteWise.Api/        # ASP.NET Core Web API (HTTP layer)
│  ├─ RouteWise.Core/       # Domain models + routing algorithm (no framework deps)
│  └─ RouteWise.Infrastructure/  # EF Core, data sources, repositories
├─ tests/
│  └─ RouteWise.Core.Tests/ # Unit tests for the routing engine
├─ frontend/                # Static HTML/Bootstrap/Leaflet client
└─ docs/                    # Architecture notes, data-quality policy
```

## Status

Early scaffold. Project structure, domain model, and static UI are in place.
The routing engine and real data integration come next, built incrementally.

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
