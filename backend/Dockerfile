# syntax=docker/dockerfile:1
# --- Compilación ---
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# Primero solo los .csproj para cachear el restore.
COPY MakeAWish.slnx ./
COPY src/MakeAWish.Domain/*.csproj src/MakeAWish.Domain/
COPY src/MakeAWish.Application/*.csproj src/MakeAWish.Application/
COPY src/MakeAWish.Infrastructure/*.csproj src/MakeAWish.Infrastructure/
COPY src/MakeAWish.Api/*.csproj src/MakeAWish.Api/
RUN dotnet restore src/MakeAWish.Api/MakeAWish.Api.csproj

COPY src/ src/
RUN dotnet publish src/MakeAWish.Api/MakeAWish.Api.csproj -c Release -o /app --no-restore

# --- Ejecución ---
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
COPY --from=build /app ./

ENV ASPNETCORE_HTTP_PORTS=8080 \
    DOTNET_RUNNING_IN_CONTAINER=true
EXPOSE 8080

# Usuario sin privilegios que ya trae la imagen oficial.
USER $APP_UID
ENTRYPOINT ["dotnet", "MakeAWish.Api.dll"]
