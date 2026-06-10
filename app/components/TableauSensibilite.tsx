// app/components/TableauSensibilite.tsx
"use client";

import { ParamsSimulateur, lancerSimulation } from "../lib/calculs";

const SCENARIOS_REVALORISATION = [0, 1, 2, 3, 4];

interface Props {
  params: ParamsSimulateur;
}

function formatEuro(valeur: number): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(valeur);
}

export default function TableauSensibilite({ params }: Props) {
  const lignes = SCENARIOS_REVALORISATION.map((revalorisation) => {
    const p = { ...params, revalorisation };
    const res = lancerSimulation(p);
    return {
      revalorisation,
      patrimoineAcheteur: res.patrimoineAcheteurFinal,
      patrimoineLocataire: res.patrimoineLocataireFinal,
      difference: res.difference,
      achatGagnant: res.achatGagnant,
      anneeBascule: res.anneeBasculement,
    };
  });

  return (
    <div className="mt-8">
      <h3 className="font-semibold mb-1">Sensibilité à la revalorisation du bien</h3>
      <p className="text-sm text-gray-500 mb-3">
        Tous les autres paramètres restent identiques.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="bg-gray-100 text-left text-gray-600">
              <th className="p-3 rounded-tl-lg">Revalorisation</th>
              <th className="p-3">Pat. Acheteur</th>
              <th className="p-3">Pat. Locataire</th>
              <th className="p-3">Différence</th>
              <th className="p-3">Verdict</th>
              <th className="p-3 rounded-tr-lg">Bascule</th>
            </tr>
          </thead>
          <tbody>
            {lignes.map((l, i) => {
              const isActif = l.revalorisation === params.revalorisation;
              return (
                <tr
                  key={i}
                  className={`border-t transition ${
                    isActif
                      ? "bg-blue-50 font-semibold"
                      : "hover:bg-gray-50"
                  }`}
                >
                  <td className="p-3">
                    {l.revalorisation}%/an
                    {isActif && (
                      <span className="ml-2 text-xs text-blue-500">(actuel)</span>
                    )}
                  </td>
                  <td className="p-3 text-blue-700">{formatEuro(l.patrimoineAcheteur)}</td>
                  <td className="p-3 text-gray-600">{formatEuro(l.patrimoineLocataire)}</td>
                  <td
                    className={`p-3 font-medium ${
                      l.achatGagnant ? "text-green-600" : "text-orange-500"
                    }`}
                  >
                    {l.achatGagnant ? "+" : "-"}
                    {formatEuro(Math.abs(l.difference))}
                  </td>
                  <td className="p-3">
                    {l.achatGagnant ? "✅ Achat" : "🏠 Location"}
                  </td>
                  <td className="p-3 text-gray-500">
                    {l.anneeBascule ? `Année ${l.anneeBascule}` : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
