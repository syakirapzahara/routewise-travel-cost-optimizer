# RouteWise — Architecture Notes

## Layering

RouteWise follows a clean, dependency-inward layout:

```
RouteWise.Api  ──▶  RouteWise.Core  ◀──  RouteWise.Infrastructure
     (HTTP)           (domain + algorithm)      (data sources)
```

- **Core** has no framework or web dependencies. It holds the domain model
  (`Place`, `Connection`, `Journey`) and the routing algorithm. It is the part
  that must be genuinely understood and is the easiest to unit-test.
- **Infrastructure** builds the transport graph from data sources. Today that is
  a hand-written seed slice; tomorrow it is GTFS + OpenStreetMap feeds, behind
  the same interface.
- **Api** is a thin HTTP layer. It maps domain objects to response contracts so
  the wire format can change without touching the engine.

Dependencies point **inward**: Api and Infrastructure both depend on Core; Core
depends on nothing. This keeps the algorithm portable and testable.

## Data-quality policy (a first-class rule)

Every fare carries a `DataQuality` tag:

| Tag          | Meaning                                              |
|--------------|------------------------------------------------------|
| `Verified`   | From an official feed (e.g. GTFS). Trustworthy.      |
| `Estimated`  | Computed from distance + a published fare model.     |
| `Unavailable`| No reliable source. Shown, but never priced as fact. |

A journey's overall quality is its **worst** leg. The app must never present an
invented number as if it were live data.

## Routing

The first planner, `CheapestJourneyPlanner`, runs **Dijkstra's shortest-path
algorithm** with fare as the edge weight. It is single-criterion by design:
easy to explain, easy to test.

The next step is a **multi-criteria (Pareto-optimal) planner** that keeps routes
where no alternative is both cheaper *and* faster, so the UI can offer
cheapest / fastest / balanced from one search.
