/**
 * API fake em memória.
 *
 * Duas regras não negociáveis, senão o demo não reproduz o bug de verdade:
 *
 * 1. A empresa é resolvida DENTRO da função, lendo o storage — nunca por parâmetro.
 *    É isso que faz o desenvolvedor não ter motivo natural para colocar companyId
 *    na query key, que é exatamente de onde nasce a colisão.
 * 2. Toda chamada incrementa um contador observável. É assim que se prova
 *    "nenhuma requisição foi feita".
 */

export interface Tire {
  id: number;
  fireNumber: string;
  companyName: string; // aparece na linha: é o que denuncia o vazamento
}

export interface Vehicle {
  id: number;
  plate: string;
  companyName: string;
}

const DB: Record<
  number,
  { companyName: string; tires: Tire[]; branches: string[]; vehicles: Vehicle[] }
> = {
  1: {
    companyName: 'Frota Alpha',
    tires: Array.from({ length: 15 }, (_, i) => ({
      id: 100 + i,
      fireNumber: `ALPHA-${String(i + 1).padStart(3, '0')}`,
      companyName: 'Frota Alpha',
    })),
    branches: ['Alpha Matriz', 'Alpha Filial Sul'],
    vehicles: Array.from({ length: 6 }, (_, i) => ({
      id: 1000 + i,
      plate: `ALP-${String(i + 1).padStart(4, '0')}`,
      companyName: 'Frota Alpha',
    })),
  },
  2: {
    companyName: 'Frota Beta',
    tires: Array.from({ length: 4 }, (_, i) => ({
      id: 200 + i,
      fireNumber: `BETA-${String(i + 1).padStart(3, '0')}`,
      companyName: 'Frota Beta',
    })),
    branches: ['Beta Central'],
    vehicles: Array.from({ length: 2 }, (_, i) => ({
      id: 2000 + i,
      plate: `BET-${String(i + 1).padStart(4, '0')}`,
      companyName: 'Frota Beta',
    })),
  },
};

/* ------------------------------------------------------------------ *
 * Contador de requisições (store observável — o RequestCounter faz
 * subscribe via useSyncExternalStore)
 * ------------------------------------------------------------------ */

export interface RequestLogEntry {
  n: number;
  endpoint: string;
  companyId: number | null;
  at: string;
}

let requestCount = 0;
let requestLog: RequestLogEntry[] = [];
const listeners = new Set<() => void>();

export const getRequestCount = (): number => requestCount;
export const getRequestLog = (): RequestLogEntry[] => requestLog;

export const subscribeRequests = (fn: () => void): (() => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};

const emit = () => listeners.forEach((fn) => fn());

const bumpRequests = (endpoint: string, companyId: number | null) => {
  requestCount += 1;
  requestLog = [
    { n: requestCount, endpoint, companyId, at: new Date().toLocaleTimeString() },
    ...requestLog,
  ].slice(0, 24);
  emit();
};

export const resetRequestCount = (): void => {
  requestCount = 0;
  requestLog = [];
  emit();
};

/* ------------------------------------------------------------------ */

const LATENCY_MS = 700; // suficiente para VER o dado errado na tela
const PAGE_SIZE = 5;

/** "O backend resolve a empresa pelo token": lê o storage no momento da chamada. */
const resolveCompanyIdFromToken = (): number | null => {
  const raw = localStorage.getItem('demo-token');
  return raw ? Number(raw) : null;
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const authenticate = (endpoint: string): number => {
  const companyId = resolveCompanyIdFromToken();
  bumpRequests(endpoint, companyId);
  if (!companyId || !DB[companyId]) throw new Error('401');
  return companyId;
};

export const getTires = async (
  pageNumber: number,
): Promise<{ content: Tire[]; pageNumber: number }> => {
  const companyId = authenticate(`GET /tires?page=${pageNumber}`);
  await sleep(LATENCY_MS);

  const all = DB[companyId].tires;
  const start = pageNumber * PAGE_SIZE;
  return { content: all.slice(start, start + PAGE_SIZE), pageNumber };
};

export const getBranches = async (): Promise<string[]> => {
  const companyId = authenticate('GET /branches');
  await sleep(LATENCY_MS);

  return DB[companyId].branches;
};

export const getVehicles = async (): Promise<Vehicle[]> => {
  const companyId = authenticate('GET /vehicles');
  await sleep(LATENCY_MS);

  return DB[companyId].vehicles;
};

/**
 * As unidades voltam como string[], então o dono é derivado do prefixo do nome.
 * Serve só para o cabeçalho de contradição.
 */
export const ownerOfBranches = (branches: string[] | undefined): string | undefined => {
  if (!branches?.length) return undefined;
  return branches[0].startsWith('Alpha') ? 'Frota Alpha' : 'Frota Beta';
};
