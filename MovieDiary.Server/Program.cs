using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Npgsql;

var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

var connectionString = BuildConnectionString(Environment.GetEnvironmentVariable("MOVIEDIARY_DATABASE_URL"));
var accessKey = Environment.GetEnvironmentVariable("MOVIEDIARY_ACCESS_KEY");

if (string.IsNullOrWhiteSpace(accessKey) || accessKey.Length < 16)
    throw new InvalidOperationException("Set MOVIEDIARY_ACCESS_KEY to a secret with at least 16 characters before starting Movie Diary.");

try
{
    await EnsureSchema(connectionString);
}
catch (NpgsqlException ex)
{
    app.Logger.LogWarning(ex, "Database is unavailable during startup. Archive requests will retry the connection.");
}

app.UseDefaultFiles();
app.UseStaticFiles();

app.MapGet("/api/health", () => Results.Ok(new { status = "ok" }));
app.MapPost("/api/login", (LoginRequest request) =>
{
    var presented = Encoding.UTF8.GetBytes(request.AccessKey ?? "");
    var expected = Encoding.UTF8.GetBytes(accessKey);
    return presented.Length == expected.Length && CryptographicOperations.FixedTimeEquals(presented, expected)
        ? Results.Ok(new { authenticated = true })
        : Results.Unauthorized();
});

var api = app.MapGroup("/api").AddEndpointFilter(async (context, next) =>
{
    var header = context.HttpContext.Request.Headers.Authorization.ToString();
    var prefix = "Bearer ";
    if (!header.StartsWith(prefix, StringComparison.OrdinalIgnoreCase)) return Results.Unauthorized();
    var presented = Encoding.UTF8.GetBytes(header[prefix.Length..]);
    var expected = Encoding.UTF8.GetBytes(accessKey);
    if (presented.Length != expected.Length || !CryptographicOperations.FixedTimeEquals(presented, expected))
        return Results.Unauthorized();
    return await next(context);
});

api.MapGet("/archive", async () =>
{
    try { await EnsureSchema(connectionString); return Results.Ok(await ReadArchive(connectionString)); }
    catch (NpgsqlException) { return Results.Problem("The database is unavailable. Resume the database project and try again.", statusCode: 503); }
});
api.MapPut("/archive", async (ArchiveDto archive) =>
{
    if (archive.Movies.Count > 10000 || archive.Logs.Count > 100000 || archive.Playlists.Count > 2000)
        return Results.BadRequest(new { error = "Archive exceeds allowed size." });
    if (archive.Movies.Any(m => string.IsNullOrWhiteSpace(m.Id) || string.IsNullOrWhiteSpace(m.Title)) ||
        archive.Logs.Any(l => !archive.Movies.Any(m => m.Id == l.MovieId)) ||
        archive.Playlists.Any(p => p.MovieIds.Any(mid => !archive.Movies.Any(m => m.Id == mid))))
        return Results.BadRequest(new { error = "Archive contains invalid or unrelated entries." });

    await EnsureSchema(connectionString);
    await using var db = new NpgsqlConnection(connectionString);
    await db.OpenAsync();
    using var tx = db.BeginTransaction();
    await Execute(db, tx, "DELETE FROM PlaylistMovies; DELETE FROM WatchLogs; DELETE FROM Playlists; DELETE FROM Movies;");
    foreach (var m in archive.Movies)
        await Execute(db, tx, "INSERT INTO Movies VALUES (@id,@title,@year,@director,@runtime,@genres,@synopsis,@poster,@status,@favorite,@created,@spoiler,@recap,@review)",
            ("@id",m.Id),("@title",m.Title),("@year",m.Year),("@director",m.Director),("@runtime",m.Runtime),
            ("@genres",JsonSerializer.Serialize(m.Genres)),("@synopsis",m.Synopsis),("@poster",m.Poster),("@status",m.Status),
            ("@favorite",m.Favorite),("@created",m.Created),("@spoiler",m.Spoiler),("@recap",m.Recap),("@review",m.Review));
    foreach (var l in archive.Logs)
        await Execute(db, tx, "INSERT INTO WatchLogs VALUES (@id,@movieId,@date,@rating,@review,@recap,@spoiler,@rewatch)",
            ("@id",l.Id),("@movieId",l.MovieId),("@date",l.Date),("@rating",l.Rating),("@review",l.Review),
            ("@recap",l.Recap),("@spoiler",l.Spoiler),("@rewatch",l.Rewatch));
    foreach (var p in archive.Playlists)
    {
        await Execute(db, tx, "INSERT INTO Playlists VALUES (@id,@name,@description,@created)",
            ("@id",p.Id),("@name",p.Name),("@description",p.Description),("@created",p.Created));
        foreach (var movieId in p.MovieIds.Distinct())
            await Execute(db, tx, "INSERT INTO PlaylistMovies VALUES (@playlistId,@movieId)", ("@playlistId",p.Id),("@movieId",movieId));
    }
    await tx.CommitAsync();
    return Results.Ok(new { saved = true });
});

app.MapFallbackToFile("index.html");
app.Run();

static async Task EnsureSchema(string connectionString)
{
    await using var db = new NpgsqlConnection(connectionString);
    await db.OpenAsync();
    var cmd = db.CreateCommand();
    cmd.CommandText = """
        CREATE TABLE IF NOT EXISTS Movies (
            Id TEXT PRIMARY KEY, Title TEXT NOT NULL, Year TEXT, Director TEXT, Runtime TEXT,
            GenresJson TEXT NOT NULL, Synopsis TEXT, Poster TEXT, Status TEXT NOT NULL,
            Favorite BOOLEAN NOT NULL, Created TEXT NOT NULL, Spoiler BOOLEAN NOT NULL,
            Recap TEXT, Review TEXT
        );
        CREATE TABLE IF NOT EXISTS WatchLogs (
            Id TEXT PRIMARY KEY, MovieId TEXT NOT NULL REFERENCES Movies(Id) ON DELETE CASCADE,
            WatchDate TEXT NOT NULL, Rating DOUBLE PRECISION NOT NULL, Review TEXT, Recap TEXT,
            Spoiler BOOLEAN NOT NULL, Rewatch BOOLEAN NOT NULL
        );
        CREATE INDEX IF NOT EXISTS IX_WatchLogs_Date ON WatchLogs(WatchDate DESC);
        CREATE TABLE IF NOT EXISTS Playlists (
            Id TEXT PRIMARY KEY, Name TEXT NOT NULL, Description TEXT, Created TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS PlaylistMovies (
            PlaylistId TEXT NOT NULL REFERENCES Playlists(Id) ON DELETE CASCADE,
            MovieId TEXT NOT NULL REFERENCES Movies(Id) ON DELETE CASCADE,
            PRIMARY KEY (PlaylistId, MovieId)
        );
        """;
    await cmd.ExecuteNonQueryAsync();
}

static async Task<ArchiveDto> ReadArchive(string cs)
{
    var result = new ArchiveDto();
    await using var db = new NpgsqlConnection(cs);
    await db.OpenAsync();
    await using (var cmd = db.CreateCommand())
    {
        cmd.CommandText = "SELECT * FROM Movies ORDER BY Created DESC";
        await using var r = await cmd.ExecuteReaderAsync();
        while (await r.ReadAsync()) result.Movies.Add(new MovieDto {
            Id=r.GetString(0),Title=r.GetString(1),Year=Text(r,2),Director=Text(r,3),Runtime=Text(r,4),
            Genres=JsonSerializer.Deserialize<List<string>>(Text(r,5)??"[]")??[],Synopsis=Text(r,6),Poster=Text(r,7),
            Status=r.GetString(8),Favorite=r.GetBoolean(9),Created=r.GetString(10),Spoiler=r.GetBoolean(11),Recap=Text(r,12),Review=Text(r,13)
        });
    }
    await using (var cmd = db.CreateCommand())
    {
        cmd.CommandText = "SELECT Id,MovieId,WatchDate,Rating,Review,Recap,Spoiler,Rewatch FROM WatchLogs ORDER BY WatchDate DESC";
        await using var r = await cmd.ExecuteReaderAsync();
        while (await r.ReadAsync()) result.Logs.Add(new LogDto { Id=r.GetString(0),MovieId=r.GetString(1),Date=r.GetString(2),Rating=r.GetDouble(3),Review=Text(r,4),Recap=Text(r,5),Spoiler=r.GetBoolean(6),Rewatch=r.GetBoolean(7) });
    }
    await using (var cmd = db.CreateCommand())
    {
        cmd.CommandText = "SELECT Id,Name,Description,Created FROM Playlists";
        await using var r = await cmd.ExecuteReaderAsync();
        while (await r.ReadAsync()) result.Playlists.Add(new PlaylistDto { Id=r.GetString(0),Name=r.GetString(1),Description=Text(r,2),Created=r.GetString(3) });
    }
    foreach (var p in result.Playlists)
        await using (var cmd = db.CreateCommand())
        {
            cmd.CommandText = "SELECT MovieId FROM PlaylistMovies WHERE PlaylistId=@id";
            cmd.Parameters.AddWithValue("@id",p.Id);
            await using var r = await cmd.ExecuteReaderAsync();
            while (await r.ReadAsync()) p.MovieIds.Add(r.GetString(0));
        }
    return result;
}

static string BuildConnectionString(string? raw)
{
    if (string.IsNullOrWhiteSpace(raw))
        throw new InvalidOperationException("Set MOVIEDIARY_DATABASE_URL to your PostgreSQL connection string.");
    if (Uri.TryCreate(raw, UriKind.Absolute, out var uri) &&
        (uri.Scheme == "postgres" || uri.Scheme == "postgresql"))
    {
        var credentials = uri.UserInfo.Split(':', 2);
        var builder = new NpgsqlConnectionStringBuilder
        {
            Host = uri.Host,
            Port = uri.IsDefaultPort ? 5432 : uri.Port,
            Database = Uri.UnescapeDataString(uri.AbsolutePath.Trim('/')),
            Username = Uri.UnescapeDataString(credentials[0]),
            Password = credentials.Length > 1 ? Uri.UnescapeDataString(credentials[1]) : "",
            SslMode = SslMode.Require,
            Timeout = 20
        };
        return builder.ConnectionString;
    }
    var cs = new NpgsqlConnectionStringBuilder(raw);
    if (cs.SslMode == SslMode.Prefer) cs.SslMode = SslMode.Require;
    return cs.ConnectionString;
}
static string? Text(NpgsqlDataReader reader, int index) => reader.IsDBNull(index) ? null : reader.GetString(index);
static async Task Execute(NpgsqlConnection db, NpgsqlTransaction tx, string sql, params (string Key, object? Value)[] values)
{
    await using var cmd = db.CreateCommand();
    cmd.Transaction = tx;
    cmd.CommandText = sql;
    foreach (var (key,value) in values) cmd.Parameters.AddWithValue(key,value ?? DBNull.Value);
    await cmd.ExecuteNonQueryAsync();
}

record LoginRequest(string? AccessKey);
sealed class ArchiveDto { public List<MovieDto> Movies {get;set;}=[]; public List<LogDto> Logs {get;set;}=[]; public List<PlaylistDto> Playlists {get;set;}=[]; }
sealed class MovieDto { public string Id {get;set;}=""; public string Title {get;set;}=""; public string? Year {get;set;} public string? Director {get;set;} public string? Runtime {get;set;} public List<string> Genres {get;set;}=[]; public string? Synopsis {get;set;} public string? Poster {get;set;} public string Status {get;set;}="Want to Watch"; public bool Favorite {get;set;} public string Created {get;set;}=DateTimeOffset.UtcNow.ToString("O"); public bool Spoiler {get;set;} public string? Recap {get;set;} public string? Review {get;set;} }
sealed class LogDto { public string Id {get;set;}=""; public string MovieId {get;set;}=""; public string Date {get;set;}=""; public double Rating {get;set;} public string? Review {get;set;} public string? Recap {get;set;} public bool Spoiler {get;set;} public bool Rewatch {get;set;} }
sealed class PlaylistDto { public string Id {get;set;}=""; public string Name {get;set;}=""; public string? Description {get;set;} public string Created {get;set;}=DateTimeOffset.UtcNow.ToString("O"); public List<string> MovieIds {get;set;}=[]; }

