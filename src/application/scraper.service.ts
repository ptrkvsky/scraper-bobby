import type { IScraper } from "../interfaces/scraper.interface.js";
import { saveToJson } from "../utils/file-writer.js";
import { logger } from "../utils/logger.js";

export class ScraperService {
  private readonly scraper: IScraper;
  private readonly outputPath: string;

  constructor(scraper: IScraper, outputPath = "output.json") {
    if (!scraper) {
      throw new Error("Scraper cannot be null or undefined");
    }

    this.scraper = scraper;
    this.outputPath = outputPath;
  }

  async execute(): Promise<void> {
    try {
      logger.info("Démarrage du scraping...");
      const startTime = Date.now();

      const articles = await this.scraper.scrape();

      const duration = ((Date.now() - startTime) / 1000).toFixed(2);
      logger.success(`${articles.length} articles extraits en ${duration}s`);

      logger.step(`Sauvegarde dans ${this.outputPath}...`);
      await saveToJson(articles, this.outputPath);
      logger.success(`Résultats sauvegardés dans ${this.outputPath}`);
    } catch (error) {
      logger.error(
        `Échec du scraping: ${error instanceof Error ? error.message : "Unknown error"}`
      );
      throw new Error(
        `Scraper service failed: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }
}
