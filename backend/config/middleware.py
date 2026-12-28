from django.http import JsonResponse


class SanteMiddleware:
    """
    Répond à /api/sante/ avant tout le reste (contrôle du nom de domaine, redirection HTTPS, base).
    Les contrôles de santé de Render et le service de réveil n'échouent donc jamais pour une
    question d'adresse, et la base Neon n'est pas réveillée inutilement.
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if request.path == "/api/sante/":
            return JsonResponse({"statut": "ok"})
        return self.get_response(request)
