import { AppelRejoindre } from "./AppelRejoindre";
import { BentoActivites } from "./BentoActivites";
import { Chiffres } from "./Chiffres";
import { DerniersArticles } from "./DerniersArticles";
import { Hero } from "./Hero";
import { ProchainsEvenements } from "./ProchainsEvenements";
import { TalentsEnAvant } from "./TalentsEnAvant";

export default function Accueil() {
  return (
    <>
      <Hero />
      <Chiffres />
      <BentoActivites />
      <ProchainsEvenements />
      <TalentsEnAvant />
      <DerniersArticles />
      <AppelRejoindre />
    </>
  );
}
