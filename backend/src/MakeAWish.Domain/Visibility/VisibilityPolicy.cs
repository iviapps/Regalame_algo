using MakeAWish.Domain.Entities;

namespace MakeAWish.Domain.Visibility;

/// <summary>
/// Datos del visitante respecto a una lista concreta. Los rellena la capa de
/// aplicación a partir de amistades, círculos y reglas de acceso.
/// </summary>
public sealed record ViewerContext(
    bool IsOwner,
    bool IsFriend = false,
    bool IsExplicitlyAllowed = false,
    bool IsExplicitlyDenied = false);

public static class VisibilityPolicy
{
    /// <summary>
    /// Regla única de visibilidad de listas. La exclusión (DENY) siempre gana
    /// salvo para el dueño.
    /// </summary>
    public static bool CanView(ListVisibility visibility, ViewerContext viewer)
    {
        if (viewer.IsOwner) return true;
        if (viewer.IsExplicitlyDenied) return false;

        return visibility switch
        {
            ListVisibility.Public => true,
            ListVisibility.Friends => viewer.IsFriend,
            ListVisibility.Custom => viewer.IsExplicitlyAllowed,
            _ => false,
        };
    }
}
