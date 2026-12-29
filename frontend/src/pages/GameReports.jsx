import { ChartNoAxesCombined } from "lucide-react";

export default function GameReports() {
  return (
    <div className="page-content">
      <div className="page-intro">
        <span className="section-eyebrow">PERFORMANCE INSIGHTS</span>
        <h1>Game Reports</h1>
        <p>Understand your decisions and track your chess performance.</p>
      </div>

      <section className="placeholder-panel">
        <ChartNoAxesCombined size={34} />
        <h2>Your Performance Reports</h2>
        <p>
          We'll connect your existing game report and evaluation
          graph here while preserving its analysis features.
        </p>
      </section>
    </div>
  );
}