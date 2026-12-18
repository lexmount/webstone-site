import type { Benchmark } from "./results.ts";

type Row = [label: string, count: number];
export type Breakdown = { title: string; rows: Row[]; total?: number; source?: string };

// These counts describe specific editions. A new result must not silently inherit
// a previous edition's distribution just because the sample size is the same.
const referenceFiles = {
  extract: "Web-Extract/blob/fef78a3900ad96eda8f25f8c482c41fed08dee79/data/live-reassessment-stable.jsonl",
  search: "Web-Search/blob/404ba7204c4a39f7fb588550a9dacdd6f607b3d7/data/scenarios-v2.jsonl",
  facts: "SimpleQA-Verified/blob/4d8b35c94de4aba6d918b80130269c5bd00eb19e/data/factual-v1.jsonl",
  replay: "WebArena-Replay/blob/faf5829a38b16f7e59d454e3226d594f878923f6/data/full-812-v1.jsonl",
};
const source = (file: keyof typeof referenceFiles) => "https://huggingface.co/datasets/Lexmount/LexBench-" + referenceFiles[file];

export function datasetProfile(b: Benchmark, edition: string): Breakdown[] {
  const groups: Breakdown[] = [];
  const add = (title: string, rows: Row[], total?: number, source?: string) => {
    if (rows.length) groups.push({title, rows, total, source});
  };
  const samples = b.metricSamples ?? {};
  const count = b.taskCount;
  if (b.categories.length && count) {
    add("Task categories", b.categories.map(c => [c.name, c.total]), count);
  } else if (b.trackId === "captcha" && count) {
    const fixtures: Row[] = [];
    for (const metric of b.metrics) {
      const n = samples[metric.id]?.sampleCount;
      if (n && metric.unit === "percent") fixtures.push([metric.label,n]);
    }
    add("Sessions per fixture", fixtures, count);
  } else if (b.id === "webmainbench" && count) {
    const rows: Row[] = [];
    for (const metric of b.metrics) {
      const n = samples[metric.id]?.sampleCount;
      if (n && !["ms","seconds"].includes(metric.unit)) rows.push([metric.label,n]);
    }
    add("Pages scored by metric · groups overlap", rows, count);
  }
  switch (edition) {
    case "lexbench-web-extract-v1.0.0":
      add("Queries per page", [["1",123],["2",263],["3",35],["4",9],["5",3],["6",1]], 434, source("extract"));
      break;
    case "lexbench-swde-v1":
    case "lexbench-swde-v1.0.1":
      add("Pages by domain", ["Automobiles","Books","Cameras","Jobs","Movies","NBA players","Restaurants","Universities"].map(label=>[label,100]), 800, b.datasetUrl);
      add("Full-page scoring", [["Eligible pages",740],["Incomplete references",60]], 800);
      break;
    case "lexbench-zyte-product-extraction-v1":
    case "lexbench-zyte-product-extraction-v1.0.1":
      add("Original stock labels", [["In stock",131],["Out of stock",9]], 140);
      add("Original fields present · groups overlap", [["Price",134],["SKU",135]], 140);
      break;
    case "lexbench-websearch-v1":
    case "lexbench-websearch-v2":
    case "lexbench-websearch-excerpts-v1":
    case "lexbench-websearch-answers-v1":
      add("Reference set · query language", [["English",99],["Chinese",42],["Other languages",8]], 149, source("search"));
      break;
    case "simpleqa-verified-v3.0.0":
    case "simpleqa-verified-excerpts-v2.0.0":
    case "simpleqa-verified-answers-v2.0.0":
      add("Reference set · answer type", [["Date",171],["Person",162],["Number",155],["Place",128],["Other",215]], 831, source("facts"));
      break;
    case "simpleqa-verified-v2":
    case "simpleqa-verified-excerpts-v1":
    case "simpleqa-verified-answers-v1":
      add("Collected questions", [["Scored",773],["Excluded from scoring",58]], 831);
      break;
    case "webarena-verified-v1":
    case "webarena-verified-v1.1.0":
      add("Reference set · tasks by site", [["Shopping",187],["Shop administration",182],["GitLab",180],["Maps",109],["Reddit",106],["Multiple sites",48]], 812, source("replay"));
      break;
    case "lexbench-headless-372-v1":
      add("Baseline coverage", [["Directly tested",1],["Inherited failures",371]], 372);
      break;
    case "lexbench-headless-372-v2.0.0":
      add("Separate resource experiment", [["Tasks",557],["Common passes",209],["Measured calls",1045]]);
      break;
    case "webvoyager-v1.0.0":
    case "webvoyager-v1.1.0":
      add("Report scope", [["Websites",13],["Tasks",512]]);
      break;
    case "bu-bench-v2-1-v1.0.0":
      add("Lexmount Browser Agent v1.5 · rubric points", [["Evaluable",16551],["Not evaluable",3449]], 20000);
      break;
    case "odysseys-v1-v1.0.0":
      add("Lexmount Browser Agent v1.5 · rubrics", [["Evaluable",1122],["Not evaluable",103]], 1225);
      break;
  }
  const evaluable: Record<string, number> = {
    "bu-bench-v1-v2.0.0":92, "online-mind2web-v1.1.0":283, "webvoyager-v1.1.0":494, "osworld-v1.1.0":69,
  };
  const n = evaluable[edition];
  if (n && count) add("Lexmount Browser Agent v1.5 · tasks", [["Evaluable",n],["Not evaluable",count-n]], count);
  const calls = samples.responseTime;
  if (calls?.scope === "all-search-calls" && calls.sampleCount) {
    add("Timing across both question sets", [["Search calls",calls.sampleCount]]);
  }
  if (!groups.length) {
    const rows: Row[] = b.metrics.flatMap(m => {
      const measured=b.providers.filter(p=>typeof p.scores[m.id]==="number").length;
      return measured ? [[m.label,measured] as Row] : [];
    });
    add("Methods reporting each metric",rows,b.providerCount);
  }
  return groups;
}
