/**
 * Espelha um hook de autenticação típico: identidade em localStorage, lida de
 * forma síncrona durante o render, sem reatividade.
 *
 * O ponto central: o logout é navigate('/login'), navegação SPA sem reload.
 * Se você usar window.location.href, o heap zera e o bug desaparece — é por isso
 * que o mesmo código pode vazar em dev e parecer saudável em produção, quando os
 * dois ambientes deslogam de formas diferentes.
 */

export interface Employee {
  companyId: number;
  companyName: string;
  userName: string;
}

const EMPLOYEE_KEY = 'demo-employee';
const TOKEN_KEY = 'demo-token';

/** Espelha o getEmployee() real: lê localStorage, sem reatividade. */
export const getEmployee = (): Employee | undefined => {
  const raw = localStorage.getItem(EMPLOYEE_KEY);
  if (!raw) return undefined;
  try {
    return JSON.parse(raw) as Employee;
  } catch {
    return undefined;
  }
};

export const loginAs = (companyId: 1 | 2): void => {
  const employee: Employee =
    companyId === 1
      ? { companyId: 1, companyName: 'Frota Alpha', userName: 'ana.alpha' }
      : { companyId: 2, companyName: 'Frota Beta', userName: 'bruno.beta' };

  localStorage.setItem(TOKEN_KEY, String(companyId));
  localStorage.setItem(EMPLOYEE_KEY, JSON.stringify(employee));
};

/** Preserva as flags do painel, como o código real preserva 'language'. */
const KEYS_TO_KEEP = ['demo-config'];

export const clearSessionStorage = (): void => {
  Object.keys(localStorage)
    .filter((key) => !KEYS_TO_KEEP.includes(key))
    .forEach((key) => localStorage.removeItem(key));
};
