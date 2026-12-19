using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using RouteWise.Core.Ports;
using RouteWise.Infrastructure.External;
using RouteWise.Infrastructure.Persistence;
using RouteWise.Infrastructure.Persistence.Repositories;

namespace RouteWise.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("RouteWise")
            ?? "Server=(localdb)\\MSSQLLocalDB;Database=RouteWise;Trusted_Connection=True;TrustServerCertificate=True;";

        services.AddDbContext<RouteWiseDbContext>(options =>
            options.UseSqlServer(connectionString));

        services.AddScoped<ITransportGraphRepository, TransportGraphRepository>();

        services.AddHttpClient<IRoadRoutingService, OsrmRoadRoutingService>(client =>
        {
            client.BaseAddress = new Uri("https://router.project-osrm.org/");
            client.Timeout = TimeSpan.FromSeconds(2.5);
            client.DefaultRequestHeaders.UserAgent.ParseAdd("RouteWise/1.0");
        });

        return services;
    }
}
