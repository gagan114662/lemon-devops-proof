import fs from "node:fs";
import path from "node:path";

const services = [
  {
    name: "checkout-api",
    change: "Node runtime upgrade plus feature flag cleanup",
    deploysToday: 7,
    failedDeploys30d: 1,
    p95LatencyMs: 280,
    errorRatePct: 0.22,
    coveragePct: 87,
    terraformDrift: []
  },
  {
    name: "worker-queue",
    change: "Queue concurrency increase for async lead enrichment",
    deploysToday: 3,
    failedDeploys30d: 3,
    p95LatencyMs: 740,
    errorRatePct: 1.9,
    coveragePct: 73,
    terraformDrift: ["autoscaling max capacity differs from IaC", "missing alarm on dead-letter queue depth"]
  },
  {
    name: "internal-admin",
    change: "Admin audit-log export",
    deploysToday: 1,
    failedDeploys30d: 0,
    p95LatencyMs: 410,
    errorRatePct: 0.05,
    coveragePct: 91,
    terraformDrift: []
  }
];

function scoreDeployment(service) {
  let risk = 0;
  const reasons = [];
  const add = (points, reason) => { risk += points; reasons.push(reason); };

  if (service.failedDeploys30d >= 3) add(28, "recent deploy failures");
  if (service.errorRatePct > 1) add(22, "elevated error rate");
  if (service.p95LatencyMs > 500) add(14, "latency regression risk");
  if (service.coveragePct < 80) add(12, "test coverage below release gate");
  if (service.terraformDrift.length) add(24, "infrastructure drift present");
  if (service.deploysToday > 5) add(8, "high release frequency today");

  const severity = risk >= 70 ? "block" : risk >= 40 ? "manual_review" : risk >= 20 ? "watch" : "ship";
  const requiredAction = severity === "block"
    ? "Block deploy, reconcile IaC drift, add missing alarm, and run a rollback rehearsal."
    : severity === "manual_review"
      ? "Require senior review, confirm rollback path, and watch SLO dashboard for 60 minutes."
      : severity === "watch"
        ? "Ship with canary and alert owner in release channel."
        : "Ship normally and archive evidence.";

  return {
    ...service,
    risk,
    severity,
    reasons: reasons.length ? reasons : ["within normal deployment limits"],
    requiredAction
  };
}

function buildReport() {
  const evaluated = services.map(scoreDeployment);
  const qa = {
    service_count: evaluated.length,
    has_blocking_case: evaluated.some((service) => service.severity === "block"),
    all_have_required_actions: evaluated.every((service) => service.requiredAction.length > 20),
    all_have_numeric_risk: evaluated.every((service) => Number.isFinite(service.risk)),
    drift_findings: evaluated.reduce((sum, service) => sum + service.terraformDrift.length, 0),
    release_gate_count: evaluated.filter((service) => ["block", "manual_review"].includes(service.severity)).length
  };

  return {
    buyer: "Lemon.io",
    role: "Senior DevOps Engineer",
    route: "https://remotive.com/remote-jobs/devops/senior-devops-engineer-2090002",
    proof: "DevOps release-risk and IaC drift control plane",
    first_paid_milestone: "Review one service deployment path, add release-risk scoring, IaC drift checks, and rollback evidence for a fixed paid pilot.",
    evaluated,
    qa
  };
}

function writeOutputs(report) {
  const outDir = path.resolve("out");
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "lemon-devops-proof-report.json"), JSON.stringify(report, null, 2));
  fs.writeFileSync(path.join(outDir, "lemon-devops-proof-brief.md"), [
    "# Lemon.io Senior DevOps Proof",
    "",
    "Buyer: Lemon.io",
    "Target route: Senior DevOps Engineer",
    "Source: " + report.route,
    "",
    "## What This Proves",
    "",
    "- Deployment risk scoring across latency, error rate, failed deploys, test coverage, and IaC drift.",
    "- Release gate output that separates normal ship, watch, manual review, and block decisions.",
    "- Buyer-readable incident actions that can become a paid first milestone.",
    "",
    "## Service Results",
    "",
    ...report.evaluated.flatMap((service) => [
      "### " + service.name,
      "",
      "- Change: " + service.change,
      "- Severity: " + service.severity,
      "- Risk score: " + service.risk,
      "- Reasons: " + service.reasons.join(", "),
      "- Required action: " + service.requiredAction,
      ""
    ]),
    "## QA",
    "",
    "```json",
    JSON.stringify(report.qa, null, 2),
    "```",
    ""
  ].join("\n"));
}

const report = buildReport();
writeOutputs(report);

if (process.argv.includes("--assert")) {
  const failures = [];
  if (report.qa.service_count !== 3) failures.push("service_count");
  if (!report.qa.has_blocking_case) failures.push("blocking_case");
  if (!report.qa.all_have_required_actions) failures.push("required_actions");
  if (!report.qa.all_have_numeric_risk) failures.push("numeric_risk");
  if (report.qa.drift_findings < 2) failures.push("drift_findings");
  if (report.qa.release_gate_count < 1) failures.push("release_gate_count");
  if (failures.length) {
    console.error(JSON.stringify({ status: "FAIL", failures }, null, 2));
    process.exit(1);
  }
}

console.log(JSON.stringify({
  status: "PASS",
  output: "out/lemon-devops-proof-report.json",
  brief: "out/lemon-devops-proof-brief.md",
  highestSeverity: report.evaluated.map((item) => item.severity).join(",")
}, null, 2));
