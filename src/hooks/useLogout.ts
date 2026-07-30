import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { getConfig } from '../config';
import { clearSessionStorage } from '../session';

/**
 * O clear() sai do client do CONTEXTO (useQueryClient()), e não do singleton
 * importado — é o jeito mais natural de escrever, e é justamente o que torna o
 * cenário 3 observável: com dois providers irmãos, o clear() só alcança a árvore
 * de onde foi chamado.
 */
export const useLogout = () => {
  const navigate = useNavigate();
  const client = useQueryClient();

  return () => {
    if (getConfig().clearOnLogout) client.clear(); // variante A
    clearSessionStorage();
    navigate('/login'); // ⭐ SPA. Nunca window.location.href aqui.
  };
};
