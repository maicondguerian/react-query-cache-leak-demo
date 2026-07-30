import { useSyncExternalStore } from 'react';
import {
  getRequestCount,
  getRequestLog,
  resetRequestCount,
  subscribeRequests,
} from '../fakeApi';

/**
 * ⭐ É o que prova que a conta B não fez requisição nenhuma.
 *
 * O contador é uma variável de módulo: sobrevive à navegação SPA e só zera num
 * reload de verdade. Se ele não zerar no logout, o heap sobreviveu — e o cache junto.
 */
export const RequestCounter = () => {
  const count = useSyncExternalStore(subscribeRequests, getRequestCount);
  const log = useSyncExternalStore(subscribeRequests, getRequestLog);

  return (
    <section className="panel">
      <header className="panel__head">
        <h2>Requisições de rede</h2>
        <button type="button" className="btn btn--ghost" onClick={resetRequestCount}>
          zerar
        </button>
      </header>

      <p className="counter">{count}</p>

      {log.length === 0 ? (
        <p className="muted">nenhuma chamada registrada</p>
      ) : (
        <ol className="log">
          {log.map((entry) => (
            <li key={entry.n}>
              <span className="log__n">#{entry.n}</span>
              <span className="log__endpoint">{entry.endpoint}</span>
              <span className="muted">
                token={entry.companyId ?? '—'} · {entry.at}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
};
