import { useTiresData } from '../hooks/useTiresData';
import { useBranchesData } from '../hooks/useBranchesData';
import { useVehiclesData } from '../hooks/useVehiclesData';
import { useLogout } from '../hooks/useLogout';
import { getEmployee } from '../session';
import { ownerOfBranches } from '../fakeApi';
import { CacheInspector } from '../components/CacheInspector';

/** Uma célula do cabeçalho de contradição: pinta vermelho quando diverge. */
const OwnerCell = ({
  label,
  owner,
  expected,
  fetching,
}: {
  label: string;
  owner?: string;
  expected?: string;
  fetching: boolean;
}) => {
  const leaking = !!owner && !!expected && owner !== expected;
  return (
    <div className={`cell${leaking ? ' cell--leak' : ''}`}>
      <span className="cell__label">{label}</span>
      <span className="cell__value">
        {owner ?? '—'}
        {leaking ? ' ⚠️' : ''}
      </span>
      {fetching ? <span className="cell__hint">revalidando…</span> : null}
    </div>
  );
};

export const TireListPage = () => {
  const employee = getEmployee();
  const logout = useLogout();

  const tires = useTiresData();
  const branches = useBranchesData();
  const vehicles = useVehiclesData();

  const rows = tires.data?.pages.flatMap((page) => page.content) ?? [];
  const pagesLoaded = tires.data?.pages.length ?? 0;

  return (
    <div className="page">
      {/* ⭐ Cabeçalho de contradição — é o print que se cola no PR */}
      <header className="contradiction">
        <div className="contradiction__who">
          Logado como <strong>{employee?.userName}</strong> ({employee?.companyName})
        </div>
        <div className="contradiction__cells">
          <OwnerCell
            label="Pneus"
            owner={rows[0]?.companyName}
            expected={employee?.companyName}
            fetching={tires.isFetching}
          />
          <OwnerCell
            label="Unidades (staleTime 5 min)"
            owner={ownerOfBranches(branches.data)}
            expected={employee?.companyName}
            fetching={branches.isFetching}
          />
          <OwnerCell
            label="Veículos (key nunca escopada)"
            owner={vehicles.data?.[0]?.companyName}
            expected={employee?.companyName}
            fetching={vehicles.isFetching}
          />
        </div>
        <button type="button" className="btn btn--ghost" onClick={logout}>
          Sair
        </button>
      </header>

      <div className="columns">
        <section className="panel">
          <header className="panel__head">
            <h2>Pneus</h2>
            <span className="tag">
              {rows.length} itens · {pagesLoaded} página(s)
            </span>
          </header>

          {tires.isPending ? (
            <p className="muted">carregando…</p>
          ) : (
            <ul className="list">
              {rows.map((tire) => (
                <li key={tire.id}>
                  <code>{tire.fireNumber}</code>
                  <span className="muted">{tire.companyName}</span>
                </li>
              ))}
            </ul>
          )}

          <button
            type="button"
            className="btn"
            disabled={!tires.hasNextPage || tires.isFetchingNextPage}
            onClick={() => tires.fetchNextPage()}
          >
            {tires.isFetchingNextPage ? 'carregando…' : 'Carregar mais'}
          </button>
        </section>

        <section className="panel">
          <header className="panel__head">
            <h2>Unidades</h2>
            <span className="tag">staleTime 5 min</span>
          </header>
          <ul className="list">
            {(branches.data ?? []).map((branch) => (
              <li key={branch}>{branch}</li>
            ))}
            {branches.isPending && <li className="muted">carregando…</li>}
          </ul>
          <p className="muted">
            Com <code>staleTime</code> de 5 min não há nem revalidação: o dado errado fica
            indefinidamente, sem uma única requisição.
          </p>
        </section>

        <section className="panel">
          <header className="panel__head">
            <h2>Veículos</h2>
            <span className="tag">key ['vehicles'] crua</span>
          </header>
          <ul className="list">
            {(vehicles.data ?? []).map((vehicle) => (
              <li key={vehicle.id}>
                <code>{vehicle.plate}</code>
                <span className="muted">{vehicle.companyName}</span>
              </li>
            ))}
            {vehicles.isPending && <li className="muted">carregando…</li>}
          </ul>
          <p className="muted">
            Este hook nunca é escopado, nem com <code>scopeKeysByCompany</code> ligado. É o hook
            que ninguém lembrou de tocar.
          </p>
        </section>
      </div>

      <CacheInspector expectedCompany={employee?.companyName} />
    </div>
  );
};
