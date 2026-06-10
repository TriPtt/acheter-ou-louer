// lib/calculs.ts

export interface ParamsSimulateur {
  prixBien: number;          // Prix d'achat du bien
  apport: number;            // Apport personnel
  tauxCredit: number;        // Taux annuel en % (ex: 3.5)
  dureeCredit: number;       // Durée en années (ex: 20)
  loyerMensuel: number;      // Loyer actuel mensuel
  taxeFonciere: number;      // Taxe foncière annuelle
  chargesAnnuelles: number;  // Charges copro / entretien annuel
  rendementEpargne: number;  // Rendement annuel épargne en % (ex: 5)
  revalorisation: number;    // Revalorisation annuelle du bien en % (ex: 2)
  dureeSimulation: number;   // Durée de la simulation en années (ex: 10)
  revalorisationLoyer: number; // Revalorisation annuelle du loyer en % (ex: 1.5)
}

export interface ResultatAnnee {
  annee: number;
  patrimoineAcheteur: number;
  patrimoineLocataire: number;
  difference: number;         // positif = achat gagne, négatif = location gagne
}

export interface ResultatSimulateur {
  mensualiteCredit: number;
  fraisNotaire: number;
  coutTotalAchat: number;
  patrimoineAcheteurFinal: number;
  patrimoineLocataireFinal: number;
  difference: number;
  achatGagnant: boolean;
  anneeBasculement: number | null; // Année où l'achat devient rentable
  evolutionAnnuelle: ResultatAnnee[];
}

// -------------------------------------------
// CALCUL DE LA MENSUALITÉ DE CRÉDIT
// Formule : M = K × t / (1 - (1+t)^-n)
// K = capital emprunté, t = taux mensuel, n = nombre de mensualités
// -------------------------------------------
export function calculerMensualite(
  capital: number,
  tauxAnnuel: number,
  dureeAnnees: number
): number {
  if (tauxAnnuel === 0) return capital / (dureeAnnees * 12);

  const tauxMensuel = tauxAnnuel / 100 / 12;
  const nbMensualites = dureeAnnees * 12;

  return (
    (capital * tauxMensuel) /
    (1 - Math.pow(1 + tauxMensuel, -nbMensualites))
  );
}

// -------------------------------------------
// CAPITAL RESTANT DÛ À UNE DATE DONNÉE
// Ce que tu dois encore à la banque à l'année N
// -------------------------------------------
export function capitalRestantDu(
  capital: number,
  tauxAnnuel: number,
  dureeAnnees: number,
  anneeEcoulee: number
): number {
  if (tauxAnnuel === 0) {
    return capital - (capital / (dureeAnnees * 12)) * anneeEcoulee * 12;
  }

  const tauxMensuel = tauxAnnuel / 100 / 12;
  const nbMensualitesPaye = anneeEcoulee * 12;
  const nbMensualitesTotal = dureeAnnees * 12;
  const mensualite = calculerMensualite(capital, tauxAnnuel, dureeAnnees);

  // Formule du capital restant dû
  return (
    mensualite *
    ((1 - Math.pow(1 + tauxMensuel, -(nbMensualitesTotal - nbMensualitesPaye))) /
      tauxMensuel)
  );
}

// -------------------------------------------
// FRAIS DE NOTAIRE
// Approximation réaliste pour un bien ancien en France
// ~7.5% pour l'ancien, ~2.5% pour le neuf
// On part sur de l'ancien par défaut
// -------------------------------------------
export function calculerFraisNotaire(prixBien: number): number {
  return prixBien * 0.075;
}

// -------------------------------------------
// PATRIMOINE DE L'ACHETEUR À L'ANNÉE N
//
// = Valeur du bien revalorisé
// - Capital restant dû
// - Frais de notaire (dépense sèche, non récupérable)
// - Entretien cumulé (dépense sèche)
//
// Note : on ne déduit PAS la taxe foncière du patrimoine,
// c'est une charge annuelle prise en compte dans le flux
// -------------------------------------------
export function patrimoineAcheteur(
  params: ParamsSimulateur,
  annee: number
): number {
  const {
    prixBien,
    apport,
    tauxCredit,
    dureeCredit,
    taxeFonciere,
    chargesAnnuelles,
    revalorisation,
  } = params;

  const capitalEmprunte = prixBien - apport;
  const fraisNotaire = calculerFraisNotaire(prixBien);

  // Valeur du bien après revalorisation
  const valeurBien = prixBien * Math.pow(1 + revalorisation / 100, annee);

  // Capital encore dû à la banque (0 si crédit remboursé)
  const anneeEffective = Math.min(annee, dureeCredit);
  const creditRestant =
    annee >= dureeCredit
      ? 0
      : capitalRestantDu(capitalEmprunte, tauxCredit, dureeCredit, anneeEffective);

  // Charges cumulées sur N années (dépenses sèches)
  const chargesCumulees = (taxeFonciere + chargesAnnuelles) * annee;

  return valeurBien - creditRestant - fraisNotaire;
}

// -------------------------------------------
// PATRIMOINE DU LOCATAIRE À L'ANNÉE N
//
// Le locataire a investi son apport dès le départ.
// Chaque mois, il place la différence entre la mensualité
// du crédit et son loyer (si positive).
//
// C'est ce que la plupart des simulateurs ignorent.
// -------------------------------------------
export function patrimoineLocataire(
  params: ParamsSimulateur,
  annee: number
): number {
  const {
    prixBien,
    apport,
    tauxCredit,
    dureeCredit,
    loyerMensuel,
    rendementEpargne,
    taxeFonciere,
    chargesAnnuelles,
    revalorisationLoyer,
  } = params;

  const capitalEmprunte = prixBien - apport;
  const fraisNotaire = calculerFraisNotaire(prixBien);
  const mensualite = calculerMensualite(capitalEmprunte, tauxCredit, dureeCredit);
  const chargesMensuelles = (taxeFonciere + chargesAnnuelles) / 12;
  const rendementMensuel = rendementEpargne / 100 / 12;
  const revaloMensuelle = Math.pow(1 + revalorisationLoyer / 100, 1 / 12) - 1;

  // Capital initial du locataire = son apport placé
  let patrimoine = apport;

  for (let mois = 1; mois <= annee * 12; mois++) {
    // Croissance du patrimoine ce mois
    patrimoine *= 1 + rendementMensuel;

    // Loyer ce mois (revalorisé)
    const loyerCeMois =
      loyerMensuel * Math.pow(1 + revaloMensuelle, mois - 1);

    // Ce que l'acheteur aurait payé ce mois
    const depenseAcheteur = mensualite + chargesMensuelles;

    // Épargne supplémentaire = différence
    const epargne = depenseAcheteur - loyerCeMois;

    // On place cette épargne (positive ou négative)
    patrimoine += epargne;
  }

  // On déduit les frais de notaire économisés (jamais payés par le locataire)
  // → Déjà dans le capital initial via apport, pas besoin de les rajouter

  return patrimoine;
}

// -------------------------------------------
// FONCTION PRINCIPALE
// Lance tous les calculs et retourne tout ce dont
// l'interface a besoin
// -------------------------------------------
export function lancerSimulation(
  params: ParamsSimulateur
): ResultatSimulateur {
  const { dureeSimulation, prixBien, apport, tauxCredit, dureeCredit } = params;

  const capitalEmprunte = prixBien - apport;
  const mensualiteCredit = calculerMensualite(capitalEmprunte, tauxCredit, dureeCredit);
  const fraisNotaire = calculerFraisNotaire(prixBien);
  const coutTotalAchat = apport + fraisNotaire;

  // Calcul année par année
  const evolutionAnnuelle: ResultatAnnee[] = [];
  let anneeBasculement: number | null = null;

  for (let annee = 1; annee <= dureeSimulation; annee++) {
    const patAcheteur = patrimoineAcheteur(params, annee);
    const patLocataire = patrimoineLocataire(params, annee);
    const difference = patAcheteur - patLocataire;

    if (anneeBasculement === null && difference > 0) {
      anneeBasculement = annee;
    }

    evolutionAnnuelle.push({
      annee,
      patrimoineAcheteur: Math.round(patAcheteur),
      patrimoineLocataire: Math.round(patLocataire),
      difference: Math.round(difference),
    });
  }

  const patrimoineAcheteurFinal =
    evolutionAnnuelle[dureeSimulation - 1].patrimoineAcheteur;
  const patrimoineLocataireFinal =
    evolutionAnnuelle[dureeSimulation - 1].patrimoineLocataire;
  const difference = patrimoineAcheteurFinal - patrimoineLocataireFinal;

  return {
    mensualiteCredit: Math.round(mensualiteCredit),
    fraisNotaire: Math.round(fraisNotaire),
    coutTotalAchat: Math.round(coutTotalAchat),
    patrimoineAcheteurFinal: Math.round(patrimoineAcheteurFinal),
    patrimoineLocataireFinal: Math.round(patrimoineLocataireFinal),
    difference: Math.round(difference),
    achatGagnant: difference > 0,
    anneeBasculement,
    evolutionAnnuelle,
  };
}
