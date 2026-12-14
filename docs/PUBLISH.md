# Публикация на GitHub

Репозиторий создан и запушен 2026-12-14 от аккаунта владельца:

- **https://github.com/devilnevecry/olenevod-store** (публичный, ветка `main`)

Код распространяется по проприетарной лицензии `LICENSE` (all rights reserved): публичная видимость — только для просмотра и аудита, коммерческое использование без письменного разрешения ПСК «Оленевод» запрещено.

Повторная публикация / обновление:

```bash
git status
git log --oneline -5
git push origin main
gh repo view --json url,visibility,nameWithOwner
```

Проверка перед пушем:

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

В репозиторий не должны попадать: `.env` (в `.gitignore` и `.dockerignore`), `node_modules`, `.next`, `dist`, `test-results`. Перед каждым пушем — быстрый скан секретов по дереву.
