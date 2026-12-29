import { highlight } from "fumadocs-core/highlight";
import { CodeBlock, Pre } from "fumadocs-ui/components/codeblock";

type InstallLanguage = "bash" | "dotenv" | "ini" | "json" | "nginx" | "yaml";

export async function InstallExample({ children, lang = "bash" }: {
  children: string;
  lang?: InstallLanguage;
}) {
  const code = await highlight(children.trim(), {
    lang,
    components: { pre: ({ children }) => <Pre>{children}</Pre> },
  });
  return <CodeBlock data-language={lang}>{code}</CodeBlock>;
}
