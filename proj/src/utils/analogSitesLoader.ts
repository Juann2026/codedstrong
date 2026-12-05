import { useCallback, useEffect, useState } from 'react';
import type { AnalogSite } from '../types/space';

let cachedSites: AnalogSite[] | null = null;
let inflightPromise: Promise<AnalogSite[]> | null = null;

export function getCachedAnalogSites(): AnalogSite[] | null {
  return cachedSites;
}

export function clearAnalogSitesCache(): void {
  cachedSites = null;
  inflightPromise = null;
}

export async function loadAnalogSites(): Promise<AnalogSite[]> {
  if (cachedSites) return cachedSites;
  if (inflightPromise) return inflightPromise;

  inflightPromise = fetch('/data/analogSites.json', { cache: 'force-cache' })
    .then(async (res) => {
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} al cargar sitios análogos`);
      }
      const data = (await res.json()) as AnalogSite[];
      if (!Array.isArray(data) || data.length === 0) {
        throw new Error('Formato de sitios análogos inválido');
      }
      cachedSites = data;
      return data;
    })
    .catch((err) => {
      inflightPromise = null;
      throw err;
    });

  return inflightPromise;
}

export function useAnalogSites(): {
  sites: AnalogSite[];
  loading: boolean;
  error: string | null;
  reload: () => void;
} {
  const [sites, setSites] = useState<AnalogSite[]>(() => cachedSites || []);
  const [loading, setLoading] = useState<boolean>(() => !cachedSites);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const reload = useCallback(() => {
    clearAnalogSitesCache();
    setLoading(true);
    setError(null);
    setTick((n) => n + 1);
  }, []);

  useEffect(() => {
    let active = true;
    if (cachedSites) {
      setSites(cachedSites);
      setLoading(false);
      return;
    }
    setLoading(true);
    loadAnalogSites()
      .then((data) => {
        if (!active) return;
        setSites(data);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Error cargando datos de terrenos');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [tick]);

  return { sites, loading, error, reload };
}
