.PHONY: help install typecheck lint build test clean setup-hooks

EXPO_ENV := EXPO_NO_TELEMETRY=1
BUILD_DIR := dist

help:
	@echo "Commandes disponibles :"
	@echo "  make install      - Installe les dépendances (npm ci)"
	@echo "  make typecheck    - Vérifie les types TypeScript (tsc --noEmit)"
	@echo "  make lint         - Lance le linter Expo (si ESLint est configuré)"
	@echo "  make build        - Vérifie la compilation/bundling Expo (export web)"
	@echo "  make test         - Vérifie tout (typecheck + lint + compilation)"
	@echo "  make setup-hooks  - Active le hook git pre-push local"
	@echo "  make clean        - Supprime les artefacts de build temporaires"

install:
	npm ci

typecheck:
	@echo "==> Vérification TypeScript..."
	@[ -f expo-env.d.ts ] || printf '/// <reference types="expo/types" />\n' > expo-env.d.ts
	npx tsc --noEmit

lint:
	@if [ -f eslint.config.js ] || [ -f eslint.config.mjs ] || [ -f eslint.config.cjs ] || [ -f .eslintrc.js ] || [ -f .eslintrc.json ]; then \
		echo "==> Vérification ESLint..."; \
		$(EXPO_ENV) npx expo lint; \
	else \
		echo "==> ESLint non configuré (ignoré). Lancez 'npx expo lint' pour l'initialiser."; \
	fi

build:
	@echo "==> Vérification de la compilation (Expo export)..."
	rm -rf $(BUILD_DIR)
	$(EXPO_ENV) npx expo export --platform web --output-dir $(BUILD_DIR)
	rm -rf $(BUILD_DIR)

test: typecheck lint build
	@echo "✅ Toutes les vérifications sont passées sans erreur !"

setup-hooks:
	git config core.hooksPath .githooks
	chmod +x .githooks/pre-push
	@echo "✅ Hook git pre-push activé (.githooks/pre-push)."

clean:
	rm -rf $(BUILD_DIR) .expo/web-build
