import chalk from "chalk";

export const logger = {
  info: (message: string): void => {
    console.log(chalk.blue("ℹ"), chalk.blue(message));
  },

  success: (message: string): void => {
    console.log(chalk.green("✓"), chalk.green(message));
  },

  warning: (message: string): void => {
    console.log(chalk.yellow("⚠"), chalk.yellow(message));
  },

  error: (message: string): void => {
    console.log(chalk.red("✗"), chalk.red(message));
  },

  step: (message: string): void => {
    console.log(chalk.cyan("→"), chalk.cyan(message));
  },

  progress: (current: number, total: number, label: string): void => {
    const percentage = Math.round((current / total) * 100);
    console.log(
      chalk.magenta(`[${current}/${total}]`),
      chalk.magenta(`${percentage}%`),
      chalk.gray(label)
    );
  },
};
