from rest_framework.routers import DefaultRouter

from .views import ArticleViewSet, CategorieViewSet

router = DefaultRouter()
router.register("articles", ArticleViewSet, basename="article")
router.register("categories", CategorieViewSet, basename="categorie")

urlpatterns = router.urls
