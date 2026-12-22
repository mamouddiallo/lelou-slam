from datetime import timedelta

from django.core.management.base import BaseCommand
from django.utils import timezone

from apps.analytics.models import PageVue


class Command(BaseCommand):
    help = "Supprime les pages vues plus anciennes que N jours (défaut : 400), pour garder une base légère."

    def add_arguments(self, parser):
        parser.add_argument("--jours", type=int, default=400)

    def handle(self, *args, **options):
        limite = timezone.localdate() - timedelta(days=options["jours"])
        supprimees, _ = PageVue.objects.filter(date__lt=limite).delete()
        self.stdout.write(self.style.SUCCESS(f"{supprimees} page(s) vue(s) d'avant le {limite:%d/%m/%Y} supprimée(s)."))
