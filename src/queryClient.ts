import { QueryClient } from '@tanstack/react-query';

/**
 * Cada client ganha um id sequencial só para o CacheInspector conseguir dizer
 * "este painel está olhando o client #2". É o que torna o cenário 3 legível.
 */
let seq = 0;
const ids = new WeakMap<QueryClient, number>();

export const makeClient = (): QueryClient => {
  const client = new QueryClient({
    defaultOptions: { queries: { refetchOnWindowFocus: false } },
  });
  ids.set(client, (seq += 1));
  return client;
};

export const getClientId = (client: QueryClient): number => ids.get(client) ?? 0;

/**
 * Singleton de módulo: fora do render por construção, então nenhuma montagem de
 * provider cria instância nova e o cache tem um dono só.
 */
export const queryClient = makeClient();

export const resetQueryCache = (): void => {
  queryClient.clear();
};
