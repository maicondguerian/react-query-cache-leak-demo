import { useState } from 'react';
import type { PropsWithChildren } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { useLocation } from 'react-router-dom';
import { getConfig } from '../config';
import { makeClient, queryClient } from '../queryClient';

interface QueryProviderProps {
  /** Quando true, este provider sempre usa um client próprio (cenário 3). */
  sibling?: boolean;
  devtools?: boolean;
}

export const QueryProvider = ({
  children,
  sibling = false,
  devtools = false,
}: PropsWithChildren<QueryProviderProps>) => {
  // ⭐ Num app real o QueryProvider costuma ficar acima do router e praticamente
  // nunca re-renderizar — por isso, na prática, existe um client por sessão e o
  // anti-pattern do `new QueryClient()` no corpo do componente passa batido.
  // Aqui o provider assina a location de propósito: sem re-render, o toggle
  // `stableClient: false` seria invisível.
  useLocation();

  const { stableClient, splitProviders } = getConfig();

  // Cada instância de provider tem o seu (cenário 3: `const [c] = useState(makeClient)`).
  const [ownClient] = useState(makeClient);

  const client = splitProviders || sibling
    ? ownClient
    : stableClient
      ? queryClient // singleton de módulo: um client para a app inteira
      : makeClient(); // ⭐ anti-pattern: instância nova a cada render

  return (
    <QueryClientProvider client={client}>
      {children}
      {devtools ? <ReactQueryDevtools initialIsOpen={false} /> : null}
    </QueryClientProvider>
  );
};
