import type { Article } from "../types/article.js";

export interface IScraper {
  scrape(): Promise<Article[]>;
}
