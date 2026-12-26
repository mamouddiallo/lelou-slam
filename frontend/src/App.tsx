import { lazy, Suspense } from "react";
import { createBrowserRouter, RouterProvider } from "react-router";

import { Layout } from "./components/layout/Layout";
import { EnConstruction } from "./pages/EnConstruction";

// L'accueil est chargé à part : les autres pages ne ralentissent pas son affichage
const Accueil = lazy(() => import("./pages/accueil/Accueil"));

const pageProvisoire = (titre: string, texte: string) => <EnConstruction titre={titre} texte={texte} />;

const routeur = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      {
        index: true,
        element: (
          <Suspense fallback={<div className="min-h-dvh" />}>
            <Accueil />
          </Suspense>
        ),
      },
      { path: "evenements/*", element: pageProvisoire("Événements", "L'agenda complet et les inscriptions arrivent très bientôt.") },
      { path: "talents/*", element: pageProvisoire("Talents", "Les fiches de nos slameurs arrivent très bientôt.") },
      { path: "articles/*", element: pageProvisoire("Articles", "Le blog de Lelou Slam arrive très bientôt.") },
      { path: "annonces", element: pageProvisoire("Annonces", "Toutes les annonces de la structure arrivent très bientôt.") },
      { path: "qui-sommes-nous", element: pageProvisoire("Qui sommes-nous", "L'histoire, les valeurs et l'équipe de Lelou Slam arrivent très bientôt.") },
      { path: "rejoindre", element: pageProvisoire("Nous rejoindre", "Le formulaire d'inscription arrive très bientôt.") },
      { path: "*", element: <EnConstruction titre="Page introuvable" texte="Cette page n'existe pas ou a été déplacée." introuvable /> },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={routeur} />;
}
