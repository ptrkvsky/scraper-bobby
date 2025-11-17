export const SCRAPER_CONFIG = {
  baseUrl: "https://bobbyhadz.com/",
  articlesPerPage: 18,
  selectors: {
    // Sélecteur simplifié : cartes avec padding et fond blanc
    articleCard: '[class*="p-6"][class*="bg-white"]',
    // Utiliser directement les liens d'articles (plus fiable)
    articleLink: 'a[href^="/blog/"]',
    // Titre via le lien ou h3
    title: "h3",
    // Catégories simplifiées
    categories: 'span[class*="inline-flex"]',
    nextPageButton: 'button:has-text("Next Page")',
  },
  playwright: {
    headless: true,
    timeout: 30000,
  },
} as const;
