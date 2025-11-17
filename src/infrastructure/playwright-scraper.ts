import { type Browser, type Locator, type Page, chromium } from "playwright";
import { SCRAPER_CONFIG } from "../config/scraper.config.js";
import { ArticleEntity } from "../domain/article.entity.js";
import type { IScraper } from "../interfaces/scraper.interface.js";
import type { Article } from "../types/article.js";
import { logger } from "../utils/logger.js";

export class PlaywrightScraper implements IScraper {
  private browser: Browser | null = null;
  private currentPageNumber = 0;

  async scrape(): Promise<Article[]> {
    const articles: Article[] = [];

    try {
      logger.step("Lancement du navigateur...");
      this.browser = await chromium.launch({
        headless: SCRAPER_CONFIG.playwright.headless,
      });

      const page = await this.browser.newPage();
      logger.step(`Navigation vers ${SCRAPER_CONFIG.baseUrl}...`);
      await page.goto(SCRAPER_CONFIG.baseUrl, {
        waitUntil: "networkidle",
        timeout: SCRAPER_CONFIG.playwright.timeout,
      });

      // Accepter le dialog de cookies s'il existe
      await this.handleCookieDialog(page);

      let hasMorePages = true;
      this.currentPageNumber = 1;

      while (hasMorePages) {
        logger.info(
          `Page ${this.currentPageNumber} - Extraction des articles...`
        );
        const pageArticles = await this.extractArticlesFromPage(page);
        articles.push(...pageArticles);

        logger.success(
          `Page ${this.currentPageNumber} - ${pageArticles.length} articles extraits (Total: ${articles.length})`
        );

        logger.step("Vérification de la page suivante...");
        hasMorePages = await this.hasNextPage(page);

        if (hasMorePages) {
          this.currentPageNumber++;
          await this.navigateToNextPage(page);
        } else {
          logger.info("Aucune page suivante - Scraping terminé");
        }
      }

      return articles;
    } catch (error) {
      throw new Error(
        `Scraping failed: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    } finally {
      if (this.browser) {
        await this.browser.close();
      }
    }
  }

  private async extractArticlesFromPage(page: Page): Promise<Article[]> {
    const articles: Article[] = [];
    const maxArticles = SCRAPER_CONFIG.articlesPerPage;

    try {
      // Attendre que les liens d'articles soient chargés
      await page.waitForSelector(SCRAPER_CONFIG.selectors.articleLink, {
        timeout: SCRAPER_CONFIG.playwright.timeout,
      });

      // Utiliser les cartes d'articles directement
      const articleCards = page.locator(SCRAPER_CONFIG.selectors.articleCard);
      const totalCount = await articleCards.count();

      logger.info(
        `${totalCount} articles détectés sur la page (limite: ${maxArticles} par page)`
      );

      // Limiter à maxArticles par page
      const count = Math.min(totalCount, maxArticles);

      // Faire défiler seulement les articles nécessaires (18 premiers)
      logger.step(`Chargement des ${count} premiers articles...`);
      await this.scrollToLoadArticles(page, count);

      for (let i = 0; i < count; i++) {
        try {
          const card = articleCards.nth(i);

          // Faire défiler jusqu'à la carte pour le charger si nécessaire
          await card.scrollIntoViewIfNeeded();
          // Attendre que la carte soit visible et chargée
          await card
            .waitFor({ state: "visible", timeout: 5000 })
            .catch(() => {});
          await page.waitForTimeout(500);

          // Trouver le lien d'article dans la carte
          const link = card
            .locator(SCRAPER_CONFIG.selectors.articleLink)
            .first();
          const href = await link.getAttribute("href").catch(() => null);

          // Exclure le lien "Book" qui n'est pas un article
          if (href?.includes("/blog/all-in-programming")) {
            continue;
          }

          const title = await this.extractTitle(link, card);
          const categories = await this.extractCategories(card);

          const articleEntity = new ArticleEntity(title, categories);
          articles.push(articleEntity.toJSON());

          logger.progress(i + 1, count, title);
        } catch (error) {
          // Ignorer les articles qui ne peuvent pas être extraits et continuer
          logger.warning(
            `Article ${i + 1}/${count} ignoré: ${
              error instanceof Error ? error.message : "Unknown error"
            }`
          );
        }
      }

      return articles;
    } catch (error) {
      throw new Error(
        `Failed to extract articles from page: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  private async extractTitle(
    linkElement: Locator,
    cardElement: Locator
  ): Promise<string> {
    try {
      // Attendre que le lien soit attaché au DOM
      await linkElement
        .waitFor({ state: "attached", timeout: 5000 })
        .catch(() => {});

      // Essayer d'abord via le lien (plus fiable)
      let title = await linkElement
        .textContent({ timeout: 3000 })
        .catch(() => null);

      // Si le lien ne contient pas de texte, essayer le h3 dans la carte
      if (!title || title.trim().length === 0) {
        const h3Element = cardElement
          .locator(SCRAPER_CONFIG.selectors.title)
          .first();
        await h3Element
          .waitFor({ state: "attached", timeout: 5000 })
          .catch(() => {});
        title = await h3Element
          .textContent({ timeout: 3000 })
          .catch(() => null);
      }

      // Si toujours pas de titre, essayer tous les liens dans la carte
      if (!title || title.trim().length === 0) {
        const allLinks = cardElement.locator("a");
        const linkCount = await allLinks.count();
        for (let i = 0; i < linkCount; i++) {
          const link = allLinks.nth(i);
          const linkText = await link
            .textContent({ timeout: 1000 })
            .catch(() => null);
          if (
            linkText &&
            linkText.trim().length > 0 &&
            !linkText.includes("Book")
          ) {
            title = linkText;
            break;
          }
        }
      }

      // Dernier recours : extraire depuis l'URL
      if (!title || title.trim().length === 0) {
        const href = await linkElement.getAttribute("href").catch(() => null);
        if (href) {
          // Extraire le titre depuis l'URL (ex: /blog/what-is-aws-cdk-token -> What is AWS CDK Token)
          const urlParts = href.split("/").filter(Boolean);
          const slug = urlParts[urlParts.length - 1];
          if (slug) {
            title = slug
              .split("-")
              .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
              .join(" ");
          }
        }
      }

      if (!title || title.trim().length === 0) {
        throw new Error("Title element is empty");
      }

      return title.trim();
    } catch (error) {
      throw new Error(
        `Failed to extract title: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  private async extractCategories(element: Locator): Promise<string[]> {
    const categories: string[] = [];

    try {
      const categoryElements = element.locator(
        SCRAPER_CONFIG.selectors.categories
      );
      const count = await categoryElements.count();

      for (let i = 0; i < count; i++) {
        const categoryElement = categoryElements.nth(i);
        const categoryText = await categoryElement.textContent();

        if (categoryText && categoryText.trim().length > 0) {
          categories.push(categoryText.trim());
        }
      }

      return categories;
    } catch (error) {
      throw new Error(
        `Failed to extract categories: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  private async hasNextPage(page: Page): Promise<boolean> {
    try {
      const nextButton = page
        .locator(SCRAPER_CONFIG.selectors.nextPageButton)
        .first();
      const isVisible = await nextButton
        .isVisible({ timeout: 3000 })
        .catch(() => false);

      if (!isVisible) {
        logger.info("Bouton 'Next Page' non visible");
        return false;
      }

      const isEnabled = await nextButton.isEnabled().catch(() => false);
      if (!isEnabled) {
        logger.info("Bouton 'Next Page' désactivé");
        return false;
      }

      logger.success("Page suivante disponible");
      return true;
    } catch (_error) {
      logger.warning("Erreur lors de la vérification de la page suivante");
      return false;
    }
  }

  private async navigateToNextPage(page: Page): Promise<void> {
    try {
      logger.step(`Navigation vers la page ${this.currentPageNumber}...`);

      // Fermer le dialog de cookies s'il existe avant de cliquer
      await this.handleCookieDialog(page);

      // Attendre un peu pour que le dialog se ferme complètement
      await page.waitForTimeout(500);

      // Masquer le dialog de cookies s'il bloque encore
      await page.evaluate(() => {
        // @ts-expect-error - document existe dans le contexte du navigateur
        const cmpWrapper = document.getElementById("cmpwrapper");
        if (cmpWrapper) {
          cmpWrapper.style.display = "none";
        }
      });

      const nextButton = page
        .locator(SCRAPER_CONFIG.selectors.nextPageButton)
        .first();

      // Attendre que le bouton soit visible et stable
      await nextButton.waitFor({ state: "visible", timeout: 5000 });

      // Récupérer le premier article de la page actuelle pour vérifier le changement
      const firstArticleBefore = await page
        .locator(SCRAPER_CONFIG.selectors.articleLink)
        .first()
        .getAttribute("href")
        .catch(() => null);

      // Utiliser force: true pour contourner l'interception si nécessaire
      await nextButton.click({ force: true, timeout: 10000 });

      // Attendre que le contenu change (vérifier que le premier article a changé)
      if (firstArticleBefore) {
        await page
          .waitForFunction(
            (previousHref) => {
              // @ts-expect-error - document existe dans le contexte du navigateur
              const firstLink = document.querySelector('a[href^="/blog/"]');
              if (!firstLink) return false;
              const currentHref = firstLink.getAttribute("href");
              return currentHref !== previousHref;
            },
            firstArticleBefore,
            { timeout: 15000 }
          )
          .catch(() => {
            logger.warning(
              "Le contenu de la page n'a pas changé, continuation..."
            );
          });
      }

      // Attendre que la page soit chargée (domcontentloaded est plus rapide que networkidle)
      await page.waitForLoadState("domcontentloaded", {
        timeout: 10000,
      });

      // Attendre un peu pour que les articles se chargent
      await page.waitForTimeout(1500);

      // Gérer le dialog de cookies si nécessaire après le chargement
      await this.handleCookieDialog(page);
      logger.success(`Page ${this.currentPageNumber} chargée`);
    } catch (error) {
      throw new Error(
        `Failed to navigate to next page: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  private async handleCookieDialog(page: Page): Promise<void> {
    try {
      // Chercher le bouton "Accept all" dans le dialog de cookies
      const acceptButton = page
        .locator('button:has-text("Accept all"), button:has-text("Accept All")')
        .first();
      const isVisible = await acceptButton
        .isVisible({ timeout: 2000 })
        .catch(() => false);

      if (isVisible) {
        logger.step("Acceptation du dialog de cookies...");
        await acceptButton
          .click({ force: true, timeout: 5000 })
          .catch(() => {});
        await page.waitForTimeout(500);

        // Masquer le dialog s'il ne se ferme pas automatiquement
        await page.evaluate(() => {
          // @ts-expect-error - document existe dans le contexte du navigateur
          const cmpWrapper = document.getElementById("cmpwrapper");
          if (cmpWrapper) {
            cmpWrapper.style.display = "none";
          }
        });

        logger.success("Dialog de cookies accepté");
      }
    } catch (_error) {
      // Ignorer si le dialog n'existe pas ou n'est pas cliquable
      // Masquer quand même le dialog au cas où
      await page
        .evaluate(() => {
          // @ts-expect-error - document existe dans le contexte du navigateur
          const cmpWrapper = document.getElementById("cmpwrapper");
          if (cmpWrapper) {
            cmpWrapper.style.display = "none";
          }
        })
        .catch(() => {});
    }
  }

  private async scrollToLoadArticles(
    page: Page,
    maxArticles: number
  ): Promise<void> {
    try {
      // Faire défiler progressivement seulement les articles nécessaires
      const articleCards = page.locator(SCRAPER_CONFIG.selectors.articleCard);
      const count = Math.min(await articleCards.count(), maxArticles);

      // Faire défiler progressivement les articles (par groupes de 3)
      for (let i = 0; i < count; i += 3) {
        const card = articleCards.nth(i);
        await card.scrollIntoViewIfNeeded();
        await page.waitForTimeout(400);
      }

      // Faire défiler jusqu'au dernier article nécessaire et attendre
      if (count > 0) {
        const lastCard = articleCards.nth(count - 1);
        await lastCard.scrollIntoViewIfNeeded();
        await page.waitForTimeout(1000);
      }
    } catch (_error) {
      // Ignorer les erreurs de scroll
    }
  }
}
