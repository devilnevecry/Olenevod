# Публикация на GitHub

В задании имя репозитория было задано как `<REPO_NAME>` (плейсхолдер), поэтому
автоматический `push` не выполнялся: создать репозиторий с буквальным именем
`<REPO_NAME>` нельзя. `gh auth status` на машине сборки успешен
(аккаунт `devilnevecry`), репозиторий уже инициализирован локально (`main`,
коммиты — Conventional Commits). Чтобы опубликовать, замените `<REPO_NAME>`
на реальное имя и выполните:

```bash
cd olenevod
git status
git log --oneline -5
gh repo create <REPO_NAME> --private --source=. --remote=origin --push
gh repo view --json url,visibility
```

Проверка перед пушем:

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

В репозиторий не должны попадать: `.env` (в `.gitignore`), `node_modules`,
`.next`, `dist`, `test-results`. Скрипты `scripts/*.sh` и CI workflow уже в репозитории.
