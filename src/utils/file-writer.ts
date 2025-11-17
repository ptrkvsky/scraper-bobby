import { writeFile } from "node:fs/promises";
import type { Article } from "../types/article.js";

export async function saveToJson(articles: Article[], filePath: string): Promise<void> {
  if (!filePath || filePath.trim().length === 0) {
    throw new Error("File path cannot be empty");
  }

  if (!Array.isArray(articles)) {
    throw new Error("Articles must be an array");
  }

  const jsonContent = JSON.stringify(articles, null, 2);

  try {
    await writeFile(filePath, jsonContent, "utf-8");
  } catch (error) {
    throw new Error(
      `Failed to save JSON file: ${error instanceof Error ? error.message : "Unknown error"}`
    );
  }
}
