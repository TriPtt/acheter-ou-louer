// app/page.tsx
"use client";

import { useState } from "react";
import { lancerSimulation, ParamsSimulateur, ResultatSimulateur } from "./lib/calculs";
import GraphiquePatrimoine from "./components/GraphiquePatrimoine";
import TableauSensibilite from "./components/TableauSensibilite";

const defaultParams: ParamsSimulateur = {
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
};

export default function Home() {
  const [params, setParams] = useState<ParamsSimulateur>(defaultParams);
  const [resultat, setResultat] = useState<ResultatSimulateur | null>(null);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setResultat(null);
    setParams((prev) => ({
      ...prev,
      [e.target.name]: parseFloat(e.target.value) || 0,
    }));
  }

  function handleCalculer() {
    const res = lancerSimulation(params);
    setResultat(res);
  }

  return (
    <main className="max-w-2xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-bold mb-2">Acheter ou Louer ?</h1>
      <p className="text-gray-500 mb-8">
        Comparez votre patrimoine dans les deux scénarios sur la durée de votre choix.
      </p>

      {/* FORMULAIRE */}
      <div className="grid grid-cols-1 gap-4 mb-8">

        <Section titre="Le bien">
          <Champ label="Prix du bien (€)" name="prixBien" value={params.prixBien} onChange={handleChange} />
          <Champ label="Apport personnel (€)" name="apport" value={params.apport} onChange={handleChange} />
          <Champ label="Revalorisation annuelle du bien (%)" name="revalorisation" value={params.revalorisation} onChange={handleChange} step={0.1} />
        </Section>

        <Section titre="Le crédit">
          <Champ label="Taux du crédit (%)" name="tauxCredit" value={params.tauxCredit} onChange={handleChange} step={0.1} />
          <Champ label="Durée du crédit (années)" name="dureeCredit" value={params.dureeCredit} onChange={handleChange} />
        </Section>

        <Section titre="Les charges">
          <Champ label="Loyer mensuel actuel (€)" name="loyerMensuel" value={params.loyerMensuel} onChange={handleChange} />
          <Champ label="Taxe foncière annuelle (€)" name="taxeFonciere" value={params.taxeFonciere} onChange={handleChange} />
          <Champ label="Charges annuelles / entretien (€)" name="chargesAnnuelles" value={params.chargesAnnuelles} onChange={handleChange} />
          <Champ
            label="Revalorisation annuelle du loyer (%)"
            name="revalorisationLoyer"
            value={params.revalorisationLoyer}
            onChange={handleChange}
            step={0.1}
          />
        </Section>

        <Section titre="L'épargne et la simulation">
          <Champ label="Rendement épargne annuel (%)" name="rendementEpargne" value={params.rendementEpargne} onChange={handleChange} step={0.1} />
          <Champ label="Durée de simulation (années)" name="dureeSimulation" value={params.dureeSimulation} onChange={handleChange} />
        </Section>

      </div>

      <button
        onClick={handleCalculer}
        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition"
      >
        Calculer
      </button>

      {/* RÉSULTATS */}
      {resultat && (
        <div className="mt-10">
          <h2 className="text-xl font-bold mb-6">Résultats après {params.dureeSimulation} ans</h2>

          {/* Verdict */}
          <div
            className={`rounded-lg p-5 mb-6 text-white ${
              resultat.achatGagnant ? "bg-green-600" : "bg-orange-500"
            }`}
          >
            <p className="text-lg font-bold">
              {resultat.achatGagnant
                ? "✅ Acheter est plus rentable"
                : "🏠 Louer et investir est plus rentable"}
            </p>
            <p className="text-sm mt-1 opacity-90">
              Différence de patrimoine :{" "}
              <strong>{formatEuro(Math.abs(resultat.difference))}</strong> en faveur de{" "}
              {resultat.achatGagnant ? "l'achat" : "la location"}
            </p>
            {resultat.anneeBasculement && resultat.achatGagnant && (
              <p className="text-sm mt-1 opacity-90">
                L'achat devient rentable à partir de l'année{" "}
                <strong>{resultat.anneeBasculement}</strong>
              </p>
            )}
          </div>

          {/* Tableau comparatif */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <CartePatrimoine
              titre="Patrimoine acheteur"
              valeur={resultat.patrimoineAcheteurFinal}
              couleur="blue"
            />
            <CartePatrimoine
              titre="Patrimoine locataire"
              valeur={resultat.patrimoineLocataireFinal}
              couleur="gray"
            />
          </div>

          {/* Détails */}
          <div className="bg-gray-50 rounded-lg p-4 mb-6 text-sm text-gray-700 space-y-2">
            <p>Mensualité crédit : <strong>{formatEuro(resultat.mensualiteCredit)}/mois</strong></p>
            <p>Frais de notaire estimés : <strong>{formatEuro(resultat.fraisNotaire)}</strong></p>
            <p>Capital total mobilisé au départ : <strong>{formatEuro(resultat.coutTotalAchat)}</strong></p>
          </div>

          {/* Tableau année par année */}
          <h3 className="font-semibold mb-3">Évolution année par année</h3>
          <GraphiquePatrimoine data={resultat.evolutionAnnuelle} />
          {/* SENSIBILITÉ */}
          <TableauSensibilite params={params} />
        </div>
      )}
    </main>
  );
}

// -------------------------------------------
// COMPOSANTS UTILITAIRES
// -------------------------------------------

function Section({
  titre,
  children,
}: {
  titre: string;
  children: React.ReactNode;
}) {
  return (
    <div className="border rounded-lg p-4">
      <h2 className="font-semibold text-gray-700 mb-3">{titre}</h2>
      <div className="grid grid-cols-1 gap-3">{children}</div>
    </div>
  );
}

function Champ({
  label,
  name,
  value,
  onChange,
  step = 1,
}: {
  label: string;
  name: string;
  value: number;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  step?: number;
}) {
  return (
    <div>
      <label className="block text-sm text-gray-600 mb-1">{label}</label>
      <input
        type="number"
        name={name}
        value={value}
        onChange={onChange}
        step={step}
        className="w-full border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
    </div>
  );
}

function CartePatrimoine({
  titre,
  valeur,
  couleur,
}: {
  titre: string;
  valeur: number;
  couleur: "blue" | "gray";
}) {
  return (
    <div
      className={`rounded-lg p-4 border ${
        couleur === "blue" ? "border-blue-200 bg-blue-50" : "border-gray-200 bg-gray-50"
      }`}
    >
      <p className="text-sm text-gray-500 mb-1">{titre}</p>
      <p
        className={`text-xl font-bold ${
          couleur === "blue" ? "text-blue-700" : "text-gray-700"
        }`}
      >
        {formatEuro(valeur)}
      </p>
    </div>
  );
}

// -------------------------------------------
// UTILITAIRE FORMAT
// -------------------------------------------
function formatEuro(valeur: number): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(valeur);
}
