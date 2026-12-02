FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY fixtures.json .
COPY csharp csharp
RUN dotnet publish csharp/WebApi.csproj -c Release -o /app
FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /app .
ENV ASPNETCORE_URLS=http://+:5088
USER $APP_UID
ENTRYPOINT ["dotnet", "WebApi.dll"]
