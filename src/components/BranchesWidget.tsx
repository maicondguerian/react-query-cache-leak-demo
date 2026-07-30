import { useQueryClient } from '@tanstack/react-query';
import { useBranchesData } from '../hooks/useBranchesData';
import { ownerOfBranches } from '../fakeApi';
import { getEmployee } from '../session';
import { getClientId } from '../queryClient';

/**
 * Simula um widget de topbar: mesma query ['branches'], montado fora da página.
 *
 * Com splitProviders ligado ele vive num QueryProvider irmão, com client próprio —
 * então o clear() disparado pelo botão Sair (que está na outra árvore) não o alcança.
 */
export const BranchesWidget = ({ title }: { title: string }) => {
  const client = useQueryClient();
  const employee = getEmployee();
  const { data, isFetching } = useBranchesData();

  const owner = ownerOfBranches(data);
  const leaking = !!owner && !!employee && owner !== employee.companyName;

  return (
    <aside className={`widget${leaking ? ' widget--leak' : ''}`}>
      <header className="panel__head">
        <h2>{title}</h2>
        <span className="tag">client #{getClientId(client)}</span>
      </header>

      {!employee ? (
        <p className="muted">sem sessão</p>
      ) : (
        <>
          <ul className="list">
            {(data ?? []).map((branch) => (
              <li key={branch}>{branch}</li>
            ))}
            {!data && <li className="muted">carregando…</li>}
          </ul>
          <p className={leaking ? 'alert' : 'muted'}>
            {owner ? `dado de: ${owner}${leaking ? ' ⚠️ vazou' : ''}` : '—'}
            {isFetching ? ' · revalidando' : ''}
          </p>
        </>
      )}
    </aside>
  );
};
