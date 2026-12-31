import { Callout } from "fumadocs-ui/components/callout";

const email = "hello@parseable.com";
const slack = "https://logg.ing/community";
const discussions = "https://github.com/parseablehq/parseable/discussions";

export function InstallationSupport() {
  return (
    <Callout
      title="Need help with setup?"
      type="info"
      className="mt-8"
      role="complementary"
      aria-label="Contact Parseable for installation support"
    >
      Email <a href={`mailto:${email}`}>{email}</a> or ask in the{" "}
      <a href={slack}>Parseable Slack community</a> or{" "}
      <a href={discussions}>GitHub Discussions</a>. Include the installation method and version you’re using.
    </Callout>
  );
}
