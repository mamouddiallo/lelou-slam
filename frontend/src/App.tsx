import { lazy, Suspense, type ComponentType } from "react";
import { createBrowserRouter, RouterProvider } from "react-router";

import { Layout } from "./components/layout/Layout";
import { EnConstruction } from "./pages/EnConstruction";

// L'accueil est chargé à part : les autres pages ne ralentissent pas son affichage
const Accueil = lazy(() => import("./pages/accueil/Accueil"));
const Evenements = lazy(() => import("./pages/evenements/Evenements"));
const EvenementDetail = lazy(() => import("./pages/evenements/EvenementDetail"));
const Rejoindre = lazy(() => import("./pages/rejoindre/Rejoindre"));
const Talents = lazy(() => import("./pages/talents/Talents"));
const TalentDetail = lazy(() => import("./pages/talents/TalentDetail"));
const Articles = lazy(() => import("./pages/articles/Articles"));
const ArticleDetail = lazy(() => import("./pages/articles/ArticleDetail"));
const Annonces = lazy(() => import("./pages/annonces/Annonces"));
const QuiSommesNous = lazy(() => import("./pages/presentation/QuiSommesNous"));

// Espace admin : téléchargé seulement par l'équipe, jamais par les visiteurs du site
const EspaceAdmin = lazy(() => import("./admin/composants/AdminLayout"));
const MiseEnPageAdmin = lazy(() => import("./admin/composants/AdminLayout").then((m) => ({ default: m.MiseEnPageAdmin })));
const Connexion = lazy(() => import("./admin/pages/Connexion"));
const TableauDeBord = lazy(() => import("./admin/pages/TableauDeBord"));
const Adhesions = lazy(() => import("./admin/pages/Adhesions"));
const ListeEvenementsAdmin = lazy(() => import("./admin/pages/Inscrits").then((m) => ({ default: m.ListeEvenementsAdmin })));
const InscritsEvenement = lazy(() => import("./admin/pages/Inscrits").then((m) => ({ default: m.InscritsEvenement })));
const ListeRelecture = lazy(() => import("./admin/pages/ArticlesRelecture").then((m) => ({ default: m.ListeRelecture })));
const RelectureArticle = lazy(() => import("./admin/pages/ArticlesRelecture").then((m) => ({ default: m.RelectureArticle })));

/** Chaque page est téléchargée seulement quand on la visite (moins de données sur la 3G). */
const page = (Composant: ComponentType) => (
  <Suspense fallback={<div className="min-h-dvh" />}>
    <Composant />
  </Suspense>
);

const routeur = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { index: true, element: page(Accueil) },
      { path: "evenements", element: page(Evenements) },
      { path: "evenements/:slug", element: page(EvenementDetail) },
      { path: "rejoindre", element: page(Rejoindre) },
      { path: "talents", element: page(Talents) },
      { path: "talents/:slug", element: page(TalentDetail) },
      { path: "articles", element: page(Articles) },
      { path: "articles/:slug", element: page(ArticleDetail) },
      { path: "annonces", element: page(Annonces) },
      { path: "qui-sommes-nous", element: page(QuiSommesNous) },
      { path: "*", element: <EnConstruction titre="Page introuvable" texte="Cette page n'existe pas ou a été déplacée." introuvable /> },
    ],
  },
  {
    path: "admin",
    element: page(EspaceAdmin),
    children: [
      { path: "connexion", element: page(Connexion) },
      {
        element: page(MiseEnPageAdmin),
        children: [
          { index: true, element: page(TableauDeBord) },
          { path: "adhesions", element: page(Adhesions) },
          { path: "inscrits", element: page(ListeEvenementsAdmin) },
          { path: "inscrits/:slug", element: page(InscritsEvenement) },
          { path: "articles", element: page(ListeRelecture) },
          { path: "articles/:slug", element: page(RelectureArticle) },
        ],
      },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={routeur} />;
}
