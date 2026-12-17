import { readFileSync } from "node:fs";
import { RELEASE } from "../lib/release.generated";
import type { Catalog, ReportFile } from "../lib/results";
import metadata from "../../reports/metadata.json";
import Dashboard from "../components/dashboard";

// Export a navigable home page without shipping scores or past editions in HTML.
export default function Page() {
  const source: Catalog = JSON.parse(readFileSync("public/benchmarks/catalog.json", "utf8"));
  const files: ReportFile[] = JSON.parse(readFileSync("public/results/reports.json", "utf8"));
  const catalog: Catalog = {
    schemaVersion: source.schemaVersion, tracks: source.tracks, navigationGroups: source.navigationGroups,
    translations: source.translations, methods: [], productNames: {}, providerUrls: {},
    benchmarks: source.benchmarks.map(bench => ({...bench, definitions: []})),
  };
  const reports = files.filter(({report})=>Object.hasOwn(metadata.reports,report.id)).map(({report}) => ({
    id: report.id, benchmarks: report.benchmarks.map(({reportUrl}) => ({reportUrl})),
  }));
  return <>
    <script dangerouslySetInnerHTML={{__html: `{
      const params = new URLSearchParams(location.search);
      if (params.get("track") || params.get("benchmark")) {
        document.documentElement.dataset.results = "";
        for (const path of ["/benchmarks/catalog.json", "/results/reports.json"]) {
          const link = document.createElement("link");
          link.rel = "preload";
          link.as = "fetch";
          link.crossOrigin = "anonymous";
          link.href = path + "?release=${RELEASE}";
          document.head.append(link);
        }
      }
    }`}} />
    <Dashboard home={{catalog,reports}} />
  </>;
}
