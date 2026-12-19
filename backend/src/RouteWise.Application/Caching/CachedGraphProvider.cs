using RouteWise.Core.Ports;
using RouteWise.Core.Routing;

namespace RouteWise.Application.Caching;

/// <summary>
/// Thread-safe in-memory snapshot cache for <see cref="TransportGraph"/>.
/// Avoids rebuilding the entire SQL Server graph on every HTTP request.
/// </summary>
public sealed class CachedGraphProvider
{
    private static readonly TimeSpan CacheTtl = TimeSpan.FromMinutes(10);

    private readonly SemaphoreSlim _lock = new(1, 1);
    private TransportGraph? _cachedGraph;
    private DateTimeOffset _expiresAtUtc = DateTimeOffset.MinValue;

    public async Task<TransportGraph> GetOrLoadAsync(
        ITransportGraphRepository repository,
        CancellationToken ct = default)
    {
        if (_cachedGraph is not null && DateTimeOffset.UtcNow < _expiresAtUtc)
            return _cachedGraph;

        await _lock.WaitAsync(ct);
        try
        {
            if (_cachedGraph is not null && DateTimeOffset.UtcNow < _expiresAtUtc)
                return _cachedGraph;

            _cachedGraph = await repository.LoadGraphAsync(ct);
            _expiresAtUtc = DateTimeOffset.UtcNow.Add(CacheTtl);
            return _cachedGraph;
        }
        finally
        {
            _lock.Release();
        }
    }

    public void Invalidate()
    {
        _expiresAtUtc = DateTimeOffset.MinValue;
    }
}
