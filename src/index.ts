import { ScraperService } from "./application/scraper.service.js";
import { PlaywrightScraper } from "./infrastructure/playwright-scraper.js";
import { logger } from "./utils/logger.js";

async function main(): Promise<void> {
  try {
    const scraper = new PlaywrightScraper();
    const service = new ScraperService(scraper);

    await service.execute();
    logger.success("Scraping terminé avec succès");
    process.exit(0);
  } catch (error) {
    logger.error(`Erreur: ${error instanceof Error ? error.message : "Unknown error"}`);
    process.exit(1);
  }
}

main();
