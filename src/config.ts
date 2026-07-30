/**
 * Toggles das variantes de fix.
 *
 * O valor do demo está em comparar variantes SEM editar código. Config em
 * localStorage (preservada no logout), lida de forma síncrona.
 */

export interface DemoConfig {
  clearOnLogout: boolean; // variante A: queryClient.clear() no logout
  scopeKeysByCompany: boolean; // variante B: companyId na query key
  stableClient: boolean; // variante C: client estável vs recriado no render
  splitProviders: boolean; // cenário 3: dois QueryProvider irmãos
}

const DEFAULT: DemoConfig = {
  clearOnLogout: false,
  scopeKeysByCompany: false,
  stableClient: true, // fiel ao comportamento efetivo do repo real
  splitProviders: false,
};

const CONFIG_KEY = 'demo-config';

export const getConfig = (): DemoConfig => {
  try {
    return { ...DEFAULT, ...JSON.parse(localStorage.getItem(CONFIG_KEY) ?? '{}') };
  } catch {
    return DEFAULT;
  }
};

export const setConfig = (patch: Partial<DemoConfig>): void => {
  localStorage.setItem(CONFIG_KEY, JSON.stringify({ ...getConfig(), ...patch }));
  window.location.reload(); // recarrega para o toggle valer desde o boot
};

export const resetDemo = (): void => {
  localStorage.clear();
  window.location.reload();
};
