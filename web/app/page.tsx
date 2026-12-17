import { RELEASE } from "../lib/release.generated";
import Dashboard from "../components/dashboard";

export default function Page() {
  return <>
    <link rel="preload" as="fetch" crossOrigin="anonymous" href={`/benchmarks/catalog.json?release=${RELEASE}`} />
    <link rel="preload" as="fetch" crossOrigin="anonymous" href={`/results/reports.json?release=${RELEASE}`} />
    <Dashboard />
  </>;
}
