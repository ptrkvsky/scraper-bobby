import type { Article } from "../types/article.js";

export function validateArticle(article: unknown): Article {
  if (!article || typeof article !== "object") {
    throw new Error("Article must be an object");
  }

  const articleObj = article as Record<string, unknown>;

  if (typeof articleObj.title !== "string" || articleObj.title.trim().length === 0) {
    throw new Error("Article title must be a non-empty string");
  }

  if (!Array.isArray(articleObj.categories)) {
    throw new Error("Article categories must be an array");
  }

  const categories = articleObj.categories.filter(
    (cat): cat is string => typeof cat === "string" && cat.trim().length > 0
  );

  return {
    title: articleObj.title.trim(),
    categories,
  };
}
