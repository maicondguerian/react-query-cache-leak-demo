import { getConfig, resetDemo, setConfig } from '../config';
import type { DemoConfig } from '../config';

const TOGGLES: {
  key: keyof DemoConfig;
  label: string;
  hint: string;
}[] = [
  {
    key: 'clearOnLogout',
    label: 'clearOnLogout',
    hint: 'Variante A — queryClient.clear() no logout. Camada 1: descartar o cache junto com a sessão.',
  },
  {
    key: 'scopeKeysByCompany',
    label: 'scopeKeysByCompany',
    hint: 'Variante B — companyId na query key de tires/branches. Camada 2: escopar por identidade. Não alcança ["vehicles"].',
  },
  {
    key: 'stableClient',
    label: 'stableClient',
    hint: 'Variante C — client singleton (ligado) vs. new QueryClient() no corpo do render (desligado). Desligado, o cache morre a cada navegação e o bug "some" por acidente.',
  },
  {
    key: 'splitProviders',
    label: 'splitProviders',
    hint: 'Cenário 3 — dois QueryProvider irmãos, um client cada. O clear() do logout só alcança a árvore do botão. Ignora stableClient.',
  },
];

const VARIANTS: Record<string, string> = {
  'false|false': 'Variante 1 — BUG. Alpha na tela para o usuário Beta, e branches nunca corrige.',
  'true|false': 'Variante 2 — CORRIGIDO. clear() sozinho resolve, sem mudar nenhuma query key.',
  'false|true':
    'Variante 3 — CORRIGIDO só nos hooks escopados. ["vehicles"] continua vazando: é a cobertura de ~4%.',
  'true|true': 'Variante 4 — CORRIGIDO, redundante. As duas camadas ligadas ao mesmo tempo.',
};

export const ControlPanel = () => {
  const config = getConfig();
  const variant = VARIANTS[`${config.clearOnLogout}|${config.scopeKeysByCompany}`];

  return (
    <section className="panel">
      <header className="panel__head">
        <h2>Variantes de fix</h2>
        <button type="button" className="btn btn--ghost" onClick={resetDemo}>
          resetar demo
        </button>
      </header>

      <p className="variant">{variant}</p>

      <ul className="toggles">
        {TOGGLES.map(({ key, label, hint }) => (
          <li key={key}>
            <label>
              <input
                type="checkbox"
                checked={config[key]}
                onChange={(event) => setConfig({ [key]: event.target.checked })}
              />
              <code>{label}</code>
            </label>
            <p className="muted">{hint}</p>
          </li>
        ))}
      </ul>

      <p className="muted">Trocar um toggle recarrega a página (e zera o contador).</p>
    </section>
  );
};
