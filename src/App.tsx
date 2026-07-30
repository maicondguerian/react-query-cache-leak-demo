import type { PropsWithChildren } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import './App.css';
import { getConfig } from './config';
import { getEmployee } from './session';
import { QueryProvider } from './providers/QueryProvider';
import { ControlPanel } from './components/ControlPanel';
import { RequestCounter } from './components/RequestCounter';
import { CacheInspector } from './components/CacheInspector';
import { BranchesWidget } from './components/BranchesWidget';
import { LoginPage } from './pages/LoginPage';
import { TireListPage } from './pages/TireListPage';

/**
 * A checagem roda dentro de <Routes>, que re-renderiza a cada navegação —
 * por isso lê getEmployee() fresco em vez de fechar sobre o valor do App.
 */
const RequireSession = ({ children }: PropsWithChildren) =>
  getEmployee() ? <>{children}</> : <Navigate to="/login" replace />;

/**
 * Cenário 3: árvore irmã com QueryProvider próprio, simulando um widget montado
 * fora da página (topbar, sidebar, um remote de microfrontend).
 * useLocation() aqui é o que faz o widget reagir ao login/logout, já que o App
 * não re-renderiza na navegação.
 */
const SiblingTree = () => {
  useLocation();
  const employee = getEmployee();

  return (
    <div className="sibling">
      <p className="sibling__note">
        Árvore irmã, <code>QueryProvider</code> próprio, client próprio — simula o{' '}
        widget de topbar. O botão <strong>Sair</strong> vive na outra árvore, então o{' '}
        <code>clear()</code> não chega aqui.
      </p>
      <BranchesWidget title="Unidades (árvore irmã)" />
      <CacheInspector expectedCompany={employee?.companyName} />
    </div>
  );
};

const App = () => {
  const { splitProviders } = getConfig();

  return (
    <div className="layout">
      <div className="layout__main">
        <QueryProvider devtools>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/"
              element={
                <RequireSession>
                  <TireListPage />
                </RequireSession>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </QueryProvider>

        {splitProviders ? (
          <QueryProvider sibling>
            <SiblingTree />
          </QueryProvider>
        ) : null}
      </div>

      <aside className="layout__side">
        <h1 className="brand">
          React Query <span className="muted">· vazamento de cache no logout</span>
        </h1>
        <ControlPanel />
        <RequestCounter />
      </aside>
    </div>
  );
};

export default App;
