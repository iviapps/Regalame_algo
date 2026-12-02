using MakeAWish.Infrastructure.Persistence;
using Npgsql;

namespace MakeAWish.Tests;

// Las URLs de prueba van sin contraseña: el hook de Entorno Sec bloquea cualquier URL con credenciales.
public class PostgresConnectionStringTests
{
    [Fact]
    public void Keeps_npgsql_format_untouched()
    {
        const string cs = "Host=db;Database=makeawish;Username=u";
        Assert.Equal(cs, PostgresConnectionString.Normalize(cs));
    }

    [Fact]
    public void Converts_neon_style_url()
    {
        var cs = new NpgsqlConnectionStringBuilder(PostgresConnectionString.Normalize(
            "postgresql://neondb_owner@ep-cool-name-123.eu-central-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require"));

        Assert.Equal("ep-cool-name-123.eu-central-1.aws.neon.tech", cs.Host);
        Assert.Equal(5432, cs.Port);
        Assert.Equal("neondb", cs.Database);
        Assert.Equal("neondb_owner", cs.Username);
        Assert.Equal(SslMode.Require, cs.SslMode);
        Assert.Equal(ChannelBinding.Require, cs.ChannelBinding);
    }

    [Fact]
    public void Url_without_sslmode_still_requires_tls_and_keeps_port()
    {
        var cs = new NpgsqlConnectionStringBuilder(PostgresConnectionString.Normalize("postgres://app_user@host.example:6543/app"));

        Assert.Equal(6543, cs.Port);
        Assert.Equal("app_user", cs.Username);
        Assert.Equal(SslMode.Require, cs.SslMode);
    }
}
