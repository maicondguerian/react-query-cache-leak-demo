import { useNavigate } from 'react-router-dom';
import { loginAs } from '../session';
import { CacheInspector } from '../components/CacheInspector';

export const LoginPage = () => {
  const navigate = useNavigate();

  const enter = (companyId: 1 | 2) => {
    loginAs(companyId);
    navigate('/'); // ⭐ SPA, sem reload — o heap (e o cache) atravessa o login
  };

  return (
    <div className="page">
      <h1>Login</h1>
      <p className="muted">
        Sem reload em lugar nenhum: login e logout são <code>navigate()</code>. É a
        condição que faz o cache do React Query atravessar a troca de conta.
      </p>

      <div className="row">
        <button type="button" className="btn btn--alpha" onClick={() => enter(1)}>
          Entrar como Frota Alpha
        </button>
        <button type="button" className="btn btn--beta" onClick={() => enter(2)}>
          Entrar como Frota Beta
        </button>
      </div>

      <CacheInspector />
    </div>
  );
};
