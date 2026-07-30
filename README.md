# react-query-cache-leak-demo

Reprodução isolada de um vazamento de cache do React Query no logout: **o usuário
entra com outra conta e vê os dados da conta anterior.** Cada correção candidata é um
toggle, para comparar o efeito sem editar código.

```bash
npm install
npm run dev
```

---

## O bug em uma frase

Se o logout é `navigate('/login')` — SPA, sem reload — o heap sobrevive, e o cache do
React Query junto. Na próxima conta, uma query key genérica como `['tires']` acerta o
cache da conta anterior e serve o dado errado.

Duas condições precisam valer ao mesmo tempo, e as duas são o default de muita app:

1. **A `queryFn` não recebe a identidade como argumento.** O backend resolve a empresa
   pelo token, então não existe motivo natural para colocar `companyId` na key. Se a API
   fosse `/companies/:id/tires`, ninguém erraria.
2. **O logout não recarrega a página.** Com `window.location.href` o heap zera e o bug
   desaparece — é por isso que o mesmo código pode vazar em dev e parecer saudável em
   produção, quando os dois ambientes deslogam de formas diferentes.

`fakeApi.ts` reproduz a condição 1 literalmente: `resolveCompanyIdFromToken()` lê o
`localStorage` no momento da chamada, nunca por parâmetro. É API fake em memória porque
nenhuma API pública tem escopo por credencial — e porque um contador de chamadas
determinístico é o que prova "nenhuma requisição foi feita".

---

## Roteiro (30 s)

Baseline: todos os toggles em `false`, exceto `stableClient`.

1. `/login` → **Entrar como Frota Alpha**
2. **Carregar mais** duas vezes → 15 pneus `ALPHA-*`, contador em **5** requisições
3. **Sair** → cai em `/login` sem reload (o contador **não** zera: o heap sobreviveu)
4. **Entrar como Frota Beta**

No instante do login como Beta:

```
Logado como bruno.beta (Frota Beta)
Pneus: Frota Alpha ⚠️ | Unidades: Frota Alpha ⚠️ | Veículos: Frota Alpha ⚠️
```

As 15 linhas `ALPHA-*` aparecem instantaneamente, e o `CacheInspector` mostra
`["tires"]` com dado da Alpha carimbado no horário do login anterior.

Depois de ~1,4 s os pneus trocam para as 4 linhas `BETA-*` — `staleTime: 0` serve o
cache e revalida em background, então o dado errado fica visível pelo tempo real do
refetch. **Unidades e veículos continuam Alpha indefinidamente:** ambos com `staleTime`
de 5 min, então não há nem revalidação. O contador para em **7** — as duas únicas
chamadas com `token=2` foram `/tires`. Zero requisições de `/branches` e `/vehicles`
enquanto o dado errado está na tela.

Esse último caso é o pior dos dois: não é "demorou pra carregar", é dado de outra conta
parado na tela sem nenhuma chance de se corrigir sozinho.

---

## Matriz de variantes

| # | `clearOnLogout` | `scopeKeysByCompany` | Resultado observado |
|---|---|---|---|
| 1 | ❌ | ❌ | **Bug.** Alpha na tela para o usuário Beta; `branches` e `vehicles` nunca corrigem. |
| 2 | ✅ | ❌ | **Corrigido.** Cache vazio no logout; no login de Beta tudo entra em `carregando…`. Nenhuma query key mudou. |
| 3 | ❌ | ✅ | **Corrigido só nos hooks tocados.** `["tires",2]`/`["branches",2]` dão miss e buscam do zero; **`["vehicles"]` continua servindo Alpha.** |
| 4 | ✅ | ✅ | Corrigido, redundante. |

### O que a variante 3 mostra

Escopar key por identidade **funciona** — no hook em que você lembrou de fazer. É uma
correção manual, hook a hook: `useVehiclesData` nunca é escopado, e continua vazando
alegremente ao lado dos dois que foram corrigidos. Num app com centenas de call sites de
`useQuery`, escopar as keys não é garantia estrutural, é cobertura pontual.

O `CacheInspector` também mostra as duas gerações vivas ao mesmo tempo —
`["tires",1]` + `["tires",2]`, `["branches",1]` + `["branches",2]`. Cache que antes era
compartilhado passa a ocupar duas entradas e a ser buscado duas vezes na mesma sessão.

Detalhe que aparece se você trocar de conta várias vezes: key não escopada vaza nas
**duas** direções. Se `["vehicles"]` for semeado pela Beta, a sessão da Alpha recebe dado
da Beta na sequência.

---

## Cenário 3 — por que `clear()` precisa de um client só

Ligue `splitProviders` (ele ignora `stableClient`). A tela passa a montar duas árvores
irmãs, cada uma com `QueryProvider` próprio fazendo `const [c] = useState(makeClient)` —
o cenário de uma app que monta o provider em vários pontos (topbar, sidebar, remotes de
microfrontend) em vez de um só.

Com `clearOnLogout` **também ligado**: login como Alpha, Sair, login como Beta.

- a árvore principal corrige (o `clear()` saiu de lá);
- a árvore irmã (`client #4`) continua exibindo **Alpha Matriz / Alpha Filial Sul**,
  marcada como `dado de: Frota Alpha ⚠️ vazou`.

Desligue `splitProviders` e repita: com o singleton de módulo (`queryClient.ts`), um
`clear()` corrige as duas.

**É a conclusão que vale levar:** `clear()` no logout é a correção certa, mas ela só é
suficiente se o client for único. Instância estável *por montagem* não é o mesmo que
client único — e `new QueryClient()` no corpo de um provider montado em N lugares dá N
caches, onde o `clear()` alcança só a árvore de onde foi chamado.

O `useLogout` daqui chama `useQueryClient().clear()` — o client do **contexto**, que é o
jeito mais natural de escrever. É isso que torna a falha observável.

---

## Instrumentação

Sem isso o bug passa como "demorou pra carregar".

| Componente | O que prova |
|---|---|
| `RequestCounter` | Contador + log das últimas chamadas com o `token` usado. **É o que prova que a conta B não fez requisição nenhuma.** Variável de módulo: sobrevive à navegação SPA, só zera em reload. |
| `CacheInspector` | Query keys vivas, dono do dado, nº de itens, horário do carimbo e qual client. Pinta vermelho o que diverge da sessão. |
| Cabeçalho de contradição | `Logado como X / Dados exibidos: Y` lado a lado, vermelho quando divergem. |
| `ReactQueryDevtools` | Conferência independente (`initialIsOpen={false}`). |

---

## Notas

- **`stableClient` é `true` por default.** É comum o `QueryProvider` criar o client no
  corpo do componente, mas ficar acima do router e quase nunca re-renderizar — então na
  prática existe um client por sessão e o anti-pattern passa batido. Para o toggle
  `false` ser observável, o `QueryProvider` daqui assina `useLocation()` de propósito:
  assim cada navegação re-renderiza o provider, o cache é descartado e o bug "some" por
  acidente. Está comentado no código.
- **Trocar um toggle enquanto logado suja o teste.** O reload repopula o cache com o
  usuário atual. Para um teste limpo de variante, troque os toggles **em `/login`** e só
  depois entre.

## Stack

Vite + React 19 + TypeScript, React Query v5 (`initialPageParam`, `isPending`),
React Router v7. Sem Tailwind, sem design system, sem axios — o visual não importa, a
observabilidade importa.
