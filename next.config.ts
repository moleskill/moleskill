import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");
export default withNextIntl({
  agentRules: false,
  experimental: { useTypeScriptCli: false, cpus: 1, agentUpgrade: false, agentFeedback: false },
});
