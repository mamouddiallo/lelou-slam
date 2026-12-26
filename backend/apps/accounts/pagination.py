from rest_framework.pagination import PageNumberPagination


class PaginationStandard(PageNumberPagination):
    """12 éléments par page ; l'espace admin peut en demander jusqu'à 100 avec ?taille=…"""

    page_size = 12
    page_size_query_param = "taille"
    max_page_size = 100
