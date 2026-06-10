"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { ResultatAnnee } from "@/app/lib/calculs";

interface Props {
  data: ResultatAnnee[];
}

function formatEuroShort(value: number): string {
  if (Math.abs(value) >= 1000000) return `${(value / 1000000).toFixed(1)}M€`;
  if (Math.abs(value) >= 1000) return `${(value / 1000).toFixed(0)}k€`;
  return `${value}€`;
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;

  return (
    <div className="bg-white border rounded-lg shadow-md p-3 text-sm">
      <p className="font-semibold mb-2 text-gray-700">Année {label}</p>
      {payload.map((entry: any) => (
        <p key={entry.name} style={{ color: entry.color }}>
          {entry.name} :{" "}
          <strong>
            {new Intl.NumberFormat("fr-FR", {
              style: "currency",
              currency: "EUR",
              maximumFractionDigits: 0,
            }).format(entry.value)}
          </strong>
        </p>
      ))}
    </div>
  );
}

export default function GraphiquePatrimoine({ data }: Props) {
  return (
    <div className="w-full h-72">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis
            dataKey="annee"
            tickFormatter={(v) => `A${v}`}
            tick={{ fontSize: 12 }}
          />
          <YAxis
            tickFormatter={formatEuroShort}
            tick={{ fontSize: 12 }}
            width={55}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend />
          <Line
            type="monotone"
            dataKey="patrimoineAcheteur"
            name="Acheteur"
            stroke="#2563eb"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 5 }}
          />
          <Line
            type="monotone"
            dataKey="patrimoineLocataire"
            name="Locataire"
            stroke="#6b7280"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 5 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
