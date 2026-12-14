.PHONY: install build lint typecheck test e2e dev docker-up docker-down seed screenshots prod backup restore
install:
	npm install
build:
	npm run build
lint:
	npm run lint
typecheck:
	npm run typecheck
test:
	npm test
e2e:
	npm run e2e
dev:
	npm run dev
docker-up:
	docker compose up -d --build
docker-down:
	docker compose down
seed:
	npm run seed
screenshots:
	npm run screenshots
prod:
	bash scripts/deploy.sh
backup:
	bash scripts/backup.sh
restore:
	bash scripts/restore.sh $(FILE)
