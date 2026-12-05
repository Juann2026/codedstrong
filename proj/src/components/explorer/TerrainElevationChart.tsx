import type { AnalogSite } from '../../types/space';

interface TerrainElevationChartProps {
  site: AnalogSite;
}

export function TerrainElevationChart({ site }: TerrainElevationChartProps) {
  const maxElev = Math.max(...site.elevationProfile.samples.map((s) => s.elevationM));
  const minElev = Math.min(...site.elevationProfile.samples.map((s) => s.elevationM));
  const elevSpan = Math.max(10, maxElev - minElev);

  const pts = site.elevationProfile.samples.map((s, idx) => {
    const x = 60 + (idx / (site.elevationProfile.samples.length - 1)) * 660;
    const y = 200 - ((s.elevationM - minElev) / elevSpan) * 170;
    return { ...s, x, y };
  });
  const polyPoints = pts.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPoints = `60,200 ${polyPoints} 720,200`;

  return (
    <div className="rounded-lg border border-slate-800 bg-[#0B101A] p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-white">
            Perfil de Elevación y Relieve · {site.name}
          </h2>
          <p className="text-xs text-slate-400">
            {site.elevationProfile.sourceNote} ({site.elevationProfile.dataConfidence})
          </p>
        </div>
        <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
          <span className="text-slate-300">Mín: {minElev} m</span>
          <span className="text-sky-300">Máx: {maxElev} m</span>
          <span className="text-amber-300">Tramo: {site.elevationProfile.totalSpanKm} km</span>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox="0 0 760 260"
          className="w-full min-w-[540px] h-64 rounded border border-slate-800/80 bg-[#07090E]"
          role="img"
          aria-label={`Perfil topográfico de ${site.name}`}
        >
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const y = 30 + t * 170;
            const elevVal = Math.round(maxElev - t * elevSpan);
            return (
              <g key={t}>
                <line x1="60" y1={y} x2="720" y2={y} stroke="#1E293B" strokeDasharray="3 3" />
                <text x="12" y={y + 4} fill="#94A3B8" fontSize="10" fontFamily="monospace">
                  {elevVal} m
                </text>
              </g>
            );
          })}

          <polygon points={areaPoints} fill="rgba(56, 189, 248, 0.16)" />
          <polyline points={polyPoints} fill="none" stroke="#38BDF8" strokeWidth="2.5" />
          {pts.map((p) => (
            <g key={p.label}>
              <circle cx={p.x} cy={p.y} r="4.5" fill="#F59E0B" stroke="#07090E" strokeWidth="1.5" />
              <text x={p.x} y={222} textAnchor="middle" fill="#CBD5E1" fontSize="9.5">
                {p.distanceKm} km
              </text>
              <text x={p.x} y={238} textAnchor="middle" fill="#64748B" fontSize="9">
                {p.label.slice(0, 18)}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}
