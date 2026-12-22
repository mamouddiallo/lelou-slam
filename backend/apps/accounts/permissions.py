from rest_framework.permissions import SAFE_METHODS, BasePermission

from .models import User


def est_membre_equipe(user):
    """True si l'utilisateur fait partie de l'équipe (admin, secrétaire, rédacteur)."""
    return bool(
        user
        and user.is_authenticated
        and (user.is_superuser or user.role in User.Role.values)
    )


class EstEquipeOuLectureSeule(BasePermission):
    """
    Lecture : tout le monde (site public).
    Création / modification / suppression : membres de l'équipe uniquement.
    """

    message = "Seuls les membres de l'équipe Lelou Slam peuvent modifier ce contenu."

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        return est_membre_equipe(request.user)


class EstEquipe(BasePermission):
    """Réservé à l'équipe, même en lecture (listes d'inscrits, exports…)."""

    message = "Réservé aux membres de l'équipe Lelou Slam."

    def has_permission(self, request, view):
        return est_membre_equipe(request.user)


def est_administrateur(user):
    """True pour les administrateurs Lelou Slam (rôle admin ou superutilisateur)."""
    return bool(
        user
        and user.is_authenticated
        and (user.is_superuser or user.role == User.Role.ADMIN)
    )
