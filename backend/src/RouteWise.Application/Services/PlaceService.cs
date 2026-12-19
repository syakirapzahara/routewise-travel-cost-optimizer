using RouteWise.Core.Domain;
using RouteWise.Core.Ports;

namespace RouteWise.Application.Services;

public interface IPlaceService
{
    Task<IReadOnlyList<Place>> GetAllAsync(CancellationToken ct = default);
}

public sealed class PlaceService : IPlaceService
{
    private readonly ITransportGraphRepository _repository;

    public PlaceService(ITransportGraphRepository repository)
    {
        _repository = repository;
    }

    public Task<IReadOnlyList<Place>> GetAllAsync(CancellationToken ct = default) =>
        _repository.GetPlacesAsync(ct);
}
