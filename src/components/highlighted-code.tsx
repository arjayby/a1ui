import { DynamicCodeBlock } from "fumadocs-ui/components/dynamic-codeblock";

import { codeColors } from "@/lib/code-colors";

export function HighlightedCode({ lang, code }: { lang: string; code: string }) {
  return <DynamicCodeBlock lang={lang} code={code} options={codeColors} />;
}
