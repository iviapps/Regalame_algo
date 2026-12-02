using FluentValidation;
using MakeAWish.Application.Common;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace MakeAWish.Api.Infrastructure;

/// <summary>Convierte las excepciones de la aplicación en respuestas ProblemDetails coherentes.</summary>
public sealed class AppExceptionHandler(IProblemDetailsService problemDetails, ILogger<AppExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext http, Exception exception, CancellationToken ct)
    {
        ProblemDetails problem;
        switch (exception)
        {
            case ValidationException ve:
                var errors = ve.Errors
                    .GroupBy(e => ToCamelCase(e.PropertyName))
                    .ToDictionary(g => g.Key, g => g.Select(e => e.ErrorMessage).ToArray());
                problem = new ValidationProblemDetails(errors)
                {
                    Status = StatusCodes.Status400BadRequest,
                    Title = "Revisa los datos enviados.",
                };
                break;
            case AppException ae:
                problem = new ProblemDetails { Status = ae.StatusCode, Title = ae.Message };
                break;
            case BadHttpRequestException bre:
                problem = new ProblemDetails { Status = bre.StatusCode, Title = "Petición no válida." };
                break;
            default:
                logger.LogError(exception, "Error no controlado");
                // Nunca devolvemos detalles internos al cliente.
                problem = new ProblemDetails { Status = StatusCodes.Status500InternalServerError, Title = "Error inesperado." };
                break;
        }

        http.Response.StatusCode = problem.Status!.Value;
        return await problemDetails.TryWriteAsync(new ProblemDetailsContext { HttpContext = http, ProblemDetails = problem, Exception = exception });
    }

    private static string ToCamelCase(string s) =>
        string.IsNullOrEmpty(s) ? s : char.ToLowerInvariant(s[0]) + s[1..];
}
