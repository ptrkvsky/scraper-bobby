import type { Article } from "../types/article.js";

export class ArticleEntity {
  private readonly _title: string;
  private readonly _categories: string[];

  constructor(title: string, categories: string[]) {
    if (!title || title.trim().length === 0) {
      throw new Error("Article title cannot be empty");
    }

    if (!Array.isArray(categories)) {
      throw new Error("Article categories must be an array");
    }

    this._title = title.trim();
    this._categories = categories
      .filter((cat) => cat && cat.trim().length > 0)
      .map((cat) => cat.trim());
  }

  get title(): string {
    return this._title;
  }

  get categories(): string[] {
    return [...this._categories];
  }

  toJSON(): Article {
    return {
      title: this._title,
      categories: this._categories,
    };
  }
}
