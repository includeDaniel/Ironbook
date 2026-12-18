# Ironbook

Caderno de treino para celular: monte suas fichas, registre séries e repetições em cada sessão e acompanhe sua evolução com dados. No futuro, também corrida e dieta.

## Stack

- [Expo](https://expo.dev) (React Native) + TypeScript strict
- Expo Router para navegação
- SQLite + Drizzle (offline-first) — em breve
- Jest + React Native Testing Library
- EAS Update e EAS Build para distribuição

## Rodando localmente

Pré-requisito: Node 22+ (veja `.nvmrc`).

```bash
npm install
npm start          # abre o Metro; leia o QR code com o app Expo Go
```

| Comando             | O que faz                                 |
| ------------------- | ----------------------------------------- |
| `npm run typecheck` | Checagem de tipos                         |
| `npm run lint`      | ESLint                                    |
| `npm run format`    | Formata com Prettier                      |
| `npm test`          | Testes                                    |
| `npm run validate`  | Tudo o que o CI roda (exceto Expo Doctor) |

## Estrutura

```
src/
  app/                 rotas (Expo Router) — só telas e layouts
  features/<feature>/  código por funcionalidade
    domain/            regras de negócio em TS puro, com testes
  theme/               tokens de design
```

## Fluxo de trabalho

- **Trunk-based:** `main` é sempre publicável. Cada mudança nasce numa branch curta (`feat/...`, `fix/...`) e entra por PR.
- **Commits** seguem [Conventional Commits](https://www.conventionalcommits.org/) (verificado por commitlint). PRs são integrados com squash merge.
- **Hooks locais (Husky):** `pre-commit` roda ESLint + Prettier nos arquivos alterados; `commit-msg` valida a mensagem.

## CI/CD (GitHub Actions)

| Evento               | Workflow                 | O que acontece                                                               |
| -------------------- | ------------------------ | ---------------------------------------------------------------------------- |
| PR aberto/atualizado | `ci.yml`                 | typecheck, lint, formatação, testes com cobertura, Expo Doctor               |
| PR aberto/atualizado | `preview.yml`            | EAS Update no branch `pr-<n>` e comentário com QR code para abrir no Expo Go |
| Merge na `main`      | `deploy-staging.yml`     | CI + EAS Update no canal `staging`                                           |
| Tag `vX.Y.Z`         | `release-production.yml` | CI + aprovação manual + EAS Build de produção + GitHub Release               |

### Configuração necessária no GitHub

1. **Secret** `EXPO_TOKEN` (Settings → Secrets and variables → Actions), criado em [expo.dev/settings/access-tokens](https://expo.dev/settings/access-tokens).
2. **Environments** `staging` e `production` (Settings → Environments). Em `production`, marque _Required reviewers_ para exigir aprovação antes do build.
3. **Proteção da `main`** (Settings → Rules): exigir PR, exigir os checks do CI e permitir só squash merge.

### Publicando uma versão

```bash
npm version minor   # atualiza package.json e cria a tag vX.Y.Z
git push --follow-tags
```

Atualize também `version` em `app.json` quando a mudança exigir um novo binário (o `runtimeVersion` segue a versão do app).
