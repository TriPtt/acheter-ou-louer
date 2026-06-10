import { lancerSimulation } from "./lib/calculs";

const resultat = lancerSimulation({
  prixBien: 300000,
  apport: 60000,
  tauxCredit: 3.5,
  dureeCredit: 20,
  loyerMensuel: 900,
  taxeFonciere: 1200,
  chargesAnnuelles: 1500,
  rendementEpargne: 5,
  revalorisation: 2,
  dureeSimulation: 20,
  revalorisationLoyer: 1.5,
});

console.log(resultat);