# Scraper Bobbyhadz.com

Scraper Node.js TypeScript utilisant Playwright pour extraire les titres et catégories de tous les articles du blog bobbyhadz.com.

## Installation

```bash
pnpm install
```

## Installation de Playwright

Après l'installation des dépendances, vous devez installer les navigateurs Playwright :

```bash
pnpm exec playwright install
```

## Utilisation

### Compiler le projet

```bash
pnpm build
```

### Lancer le scraper

```bash
pnpm start
```

### Compiler et lancer en une commande

```bash
pnpm scrape
```

### Linter et formater le code

```bash
# Vérifier le code
pnpm lint

# Corriger automatiquement les erreurs
pnpm lint:fix

# Formater le code
pnpm format
```

## Résultat

Le scraper génère un fichier `output.json` contenant un tableau d'articles au format suivant :

```json
[
  {
    "title": "What is a Token in AWS CDK",
    "categories": ["aws", "cdk"]
  }
]
```

## Architecture

Le projet suit une architecture en couches respectant les principes SOLID, DRY et KISS :

- **config/** : Configuration (URLs, sélecteurs CSS)
- **domain/** : Entités métier (Article)
- **infrastructure/** : Implémentation Playwright
- **interfaces/** : Contrats (IScraper)
- **application/** : Services applicatifs (orchestration)
- **utils/** : Helpers réutilisables
- **types/** : Types TypeScript partagés

## Technologies

- Node.js
- TypeScript
- Playwright
- Biome (linter & formatter)
- pnpm

