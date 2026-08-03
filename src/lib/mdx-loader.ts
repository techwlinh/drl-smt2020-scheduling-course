import type { ComponentType } from "react";
import type { MDXProps } from "mdx/types";

const modules = import.meta.glob<{ default: ComponentType<MDXProps> }>(
  "/src/content/modules/**/*.mdx",
  { eager: false }
);

export function resolveModuleMdx(mdxPath: string) {
  const key = `/src/content/modules/${mdxPath}`;
  const importer = modules[key];
  return importer ?? null;
}
