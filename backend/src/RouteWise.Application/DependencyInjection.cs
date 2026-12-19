using Microsoft.Extensions.DependencyInjection;
using RouteWise.Application.Caching;
using RouteWise.Application.Services;
using RouteWise.Core.Routing;

namespace RouteWise.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddSingleton<CachedGraphProvider>();
        services.AddSingleton<IJourneyPlanner, CheapestJourneyPlanner>();
        services.AddSingleton<IParetoJourneyPlanner, ParetoJourneyPlanner>();
        services.AddScoped<IPlaceService, PlaceService>();
        services.AddScoped<IJourneyService, JourneyService>();
        return services;
    }
}
