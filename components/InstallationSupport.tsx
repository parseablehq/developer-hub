import { Callout } from "fumadocs-ui/components/callout";

const email = "hello@parseable.com";
const slack = "https://logg.ing/community";
const discussions = "https://github.com/parseablehq/parseable/discussions";

export function InstallationSupport({ position }: { position: "top" | "bottom" }) {
  const contact = (
    <>
      Email <a href={`mailto:${email}`}>{email}</a> or ask in the{" "}
      <a href={slack}>Parseable Slack community</a>
    </>
  );

  if (position === "top") {
    return (
      <aside
        aria-label="Installation help"
        className="my-4 rounded-lg border border-fd-border bg-fd-muted/40 px-3 py-2 text-sm leading-relaxed text-fd-muted-foreground"
      >
        <strong className="text-fd-foreground">Need help with setup?</strong>{" "}
        {contact}.
      </aside>
    );
  }

  return (
    <Callout
      title="Still need help?"
      type="info"
      className="mt-8"
      role="complementary"
      aria-label="Contact Parseable for installation support"
    >
      {contact} or <a href={discussions}>GitHub Discussions</a>. Include the
      installation method and version you’re using.
    </Callout>
  );
}
