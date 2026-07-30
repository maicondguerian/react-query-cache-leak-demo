import { useEffect, useReducer } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getClientId } from '../queryClient';

const firstItem = (data: unknown): unknown => {
  if (!data) return undefined;
  if (Array.isArray(data)) return data[0];
  if (typeof data === 'object' && 'pages' in data) {
    const { pages } = data as { pages: { content?: unknown[] }[] };
    for (const page of pages) {
      if (page?.content?.length) return page.content[0];
    }
  }
  return undefined;
};

const countRows = (data: unknown): number | string => {
  if (!data) return '—';
  if (Array.isArray(data)) return data.length;
  if (typeof data === 'object' && 'pages' in data) {
    const { pages } = data as { pages: { content?: unknown[] }[] };
    return pages.reduce((acc, page) => acc + (page?.content?.length ?? 0), 0);
  }
  return '—';
};

/** De quem é o dado que está nesta entrada de cache. É a coluna que denuncia. */
const ownerOf = (data: unknown): string | undefined => {
  const item = firstItem(data);
  if (typeof item === 'string') {
    return item.startsWith('Alpha') ? 'Frota Alpha' : 'Frota Beta';
  }
  if (item && typeof item === 'object' && 'companyName' in item) {
    return String((item as { companyName: unknown }).companyName);
  }
  return undefined;
};

interface CacheInspectorProps {
  /** Empresa da sessão atual — para pintar de vermelho o que diverge. */
  expectedCompany?: string;
}

/**
 * ⭐ É onde você vê ["tires"] com 15 itens da Alpha enquanto está logado como Beta.
 */
export const CacheInspector = ({ expectedCompany }: CacheInspectorProps) => {
  const client = useQueryClient();
  const [, force] = useReducer((x: number) => x + 1, 0);

  useEffect(() => {
    // O cache emite 'added' enquanto o useQuery de outro componente ainda está
    // renderizando, então o re-render é adiado para fora da fase de render.
    let queued = 0;
    const schedule = () => {
      if (queued) return;
      queued = window.setTimeout(() => {
        queued = 0;
        force();
      }, 0);
    };

    const unsubscribe = client.getQueryCache().subscribe(schedule);
    const timer = setInterval(force, 500);
    return () => {
      unsubscribe();
      clearInterval(timer);
      clearTimeout(queued);
    };
  }, [client]);

  const entries = client
    .getQueryCache()
    .getAll()
    .map((query) => ({
      key: JSON.stringify(query.queryKey),
      owner: ownerOf(query.state.data),
      rows: countRows(query.state.data),
      updatedAt: query.state.dataUpdatedAt
        ? new Date(query.state.dataUpdatedAt).toLocaleTimeString()
        : '—',
      status: query.state.fetchStatus === 'fetching' ? 'revalidando' : query.state.status,
    }));

  return (
    <section className="panel">
      <header className="panel__head">
        <h2>Cache vivo</h2>
        <span className="tag">client #{getClientId(client)}</span>
      </header>

      {entries.length === 0 ? (
        <p className="muted">cache vazio</p>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>query key</th>
              <th>dono do dado</th>
              <th>itens</th>
              <th>carimbado às</th>
              <th>estado</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => {
              const leaking = !!entry.owner && !!expectedCompany && entry.owner !== expectedCompany;
              return (
                <tr key={entry.key} className={leaking ? 'row--leak' : undefined}>
                  <td>
                    <code>{entry.key}</code>
                  </td>
                  <td>{entry.owner ? `${entry.owner}${leaking ? ' ⚠️' : ''}` : '—'}</td>
                  <td>{entry.rows}</td>
                  <td>{entry.updatedAt}</td>
                  <td>{entry.status}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
};
