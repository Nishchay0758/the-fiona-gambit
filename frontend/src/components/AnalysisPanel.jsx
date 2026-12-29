
import { useEffect, useRef, useState } from "react";

const API_BASE = import.meta.env.DEV
  ? "http://127.0.0.1:8000"
  : "";

// Format large engine counts for readability.
function formatCount(value) {
  if (value == null || !Number.isFinite(Number(value))) {
    return "—";
  }

  return new Intl.NumberFormat("en-US").format(Number(value));
}

function formatCompactCount(value) {
  if (value == null || !Number.isFinite(Number(value))) {
    return "—";
  }

  const number = Number(value);

  if (number >= 1_000_000) {
    return `${(number / 1_000_000).toFixed(2)}M`;
  }

  if (number >= 1_000) {
    return `${(number / 1_000).toFixed(1)}K`;
  }

  return String(number);
}

function formatSearchTime(value) {
  if (value == null || !Number.isFinite(Number(value))) {
    return "—";
  }

  return `${Number(value).toFixed(2)}s`;
}

// Stockfish returns its evaluation from White's perspective.
function getEvaluationDisplay(rawEvaluation) {
  const value = String(rawEvaluation ?? "0").trim();

  if (value.includes("#")) {
    const mateMatch = value.match(/#\s*([+-]?\d+)/);
    const mateMoves = mateMatch
      ? Math.abs(Number(mateMatch[1]))
      : null;

    const blackWins =
      value.startsWith("-#") || /#-\d+/.test(value);

    const winningSide = blackWins ? "Black" : "White";

    return {
      score: value,
      summary: mateMoves !== null
        ? `${winningSide} has a forced mate in ${mateMoves}.`
        : `${winningSide} has a forced mate.`,
      whitePercentage: blackWins ? 0 : 100,
    };
  }

  const centipawns = Number(value);

  if (!Number.isFinite(centipawns)) {
    return {
      score: "—",
      summary: "Evaluation unavailable.",
      whitePercentage: 50,
    };
  }

  const pawns = centipawns / 100;
  const score =
    `${pawns > 0 ? "+" : ""}${pawns.toFixed(2)}`;

  const whitePercentage = Math.max(
    2,
    Math.min(
      98,
      50 + 50 * Math.tanh(centipawns / 400)
    )
  );

  let summary = "The position is approximately equal.";

  if (pawns > 0.05) {
    summary = `White is better by approximately ${pawns.toFixed(2)} pawns.`;
  } else if (pawns < -0.05) {
    summary = `Black is better by approximately ${Math.abs(pawns).toFixed(2)} pawns.`;
  }

  return {
    score,
    summary,
    whitePercentage,
  };
}

export default function AnalysisPanel({
  fen,
  onAnalysis,
  enabled = true,
}) {
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const onAnalysisRef = useRef(onAnalysis);

  useEffect(() => {
    onAnalysisRef.current = onAnalysis;
  }, [onAnalysis]);

  useEffect(() => {
    const controller = new AbortController();
    let timer = null;

    setAnalysis(null);
    setError("");
    setLoading(false);

    onAnalysisRef.current?.(null);

    if (!enabled) {
      return () => controller.abort();
    }

    setLoading(true);

    timer = setTimeout(async () => {
      try {
        const response = await fetch(`${API_BASE}/analyze`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            fen,
            time_limit: 2,
          }),
          signal: controller.signal,
        });

        const data = await response.json().catch(() => ({}));

        if (controller.signal.aborted) return;

        if (!response.ok) {
          throw new Error(
            data.detail || "Stockfish analysis failed."
          );
        }

        const result = {
          ...data,
          analyzedFen: fen,
        };

        setAnalysis(result);
        onAnalysisRef.current?.(result);

      } catch (err) {
        if (
          err.name !== "AbortError" &&
          !controller.signal.aborted
        ) {
          setError(
            err.message || "Could not connect to Stockfish."
          );
        }

      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 300);

    return () => {
      if (timer !== null) {
        clearTimeout(timer);
      }

      controller.abort();
    };
  }, [fen, enabled]);

  const evaluation = analysis
    ? getEvaluationDisplay(analysis.evaluation)
    : null;

  const engineStatus = !enabled
    ? "Disabled"
    : loading
      ? "Thinking"
      : error
        ? "Unavailable"
        : analysis
          ? "Ready"
          : "Idle";

  if (!enabled) {
    return (
      <section
        className="analysis-panel stockfish-panel"
        aria-labelledby="stockfish-panel-title"
      >
        <div className="stockfish-panel-inner">
          <header className="stockfish-header">
            <div className="stockfish-heading">
              <p className="stockfish-eyebrow">
                ENGINE ANALYSIS
              </p>

              <h2 id="stockfish-panel-title">
                Stockfish 19
              </h2>
            </div>

            <div className="stockfish-status">
              <span className="stockfish-status-dot" />
              Disabled
            </div>
          </header>

          <div className="stockfish-message">
            <div>
              <strong>Independent practice mode</strong>

              <p>
                Engine suggestions, evaluations and move
                recommendations are currently paused.
              </p>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      className="analysis-panel stockfish-panel"
      aria-labelledby="stockfish-panel-title"
    >
      <div className="stockfish-panel-inner">

        {/* HEADER */}
        <header className="stockfish-header">
          <div className="stockfish-heading">
            <p className="stockfish-eyebrow">
              ENGINE ANALYSIS
            </p>

            <h2 id="stockfish-panel-title">
              Stockfish 19
            </h2>
          </div>

          <div
            className={`stockfish-status ${
              loading
                ? "status-thinking"
                : error
                  ? "status-error"
                  : analysis
                    ? "status-ready"
                    : ""
            }`}
            aria-live="polite"
          >
            <span className="stockfish-status-dot" />
            {engineStatus}
          </div>
        </header>

        {/* LOADING */}
        {loading && (
          <div className="stockfish-message">
            <span className="stockfish-spinner" />

            <div>
              <strong>Calculating position</strong>
              <p>
                Stockfish is searching for the strongest continuation.
              </p>
            </div>
          </div>
        )}

        {/* ERROR */}
        {error && (
          <div className="stockfish-error" role="alert">
            <strong>Analysis unavailable</strong>
            <p>{error}</p>
          </div>
        )}

        {/* GAME OVER */}
        {analysis?.game_over && (
          <div className="stockfish-message stockfish-game-over">
            <div>
              <strong>Game finished</strong>
              <p>
                There are no further legal moves to analyse.
              </p>
            </div>
          </div>
        )}

        {/* ANALYSIS RESULTS */}
        {analysis && !analysis.game_over && (
          <div className="stockfish-results">

            {/* EVALUATION */}
            <section className="stockfish-evaluation-card">
              <div className="stockfish-section-heading">
                <span>POSITION EVALUATION</span>
                <span className="stockfish-perspective">
                  WHITE POV
                </span>
              </div>

              <div className="stockfish-evaluation-value">
                {evaluation.score}
              </div>

              <p className="stockfish-evaluation-summary">
                {evaluation.summary}
              </p>

              <div
                className="stockfish-evaluation-meter"
                role="meter"
                aria-label="Evaluation from White's perspective"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(
                  evaluation.whitePercentage
                )}
              >
                <div
                  className="stockfish-evaluation-white"
                  style={{
                    width: `${evaluation.whitePercentage}%`,
                  }}
                />
              </div>

              <div className="stockfish-meter-labels">
                <span>Black</span>
                <span>Equal</span>
                <span>White</span>
              </div>
            </section>

            {/* BEST MOVE */}
            <section className="stockfish-best-move-card">
              <div className="stockfish-section-heading">
                <span>BEST MOVE</span>
                <span className="stockfish-best-badge">
                  TOP CHOICE
                </span>
              </div>

              <div className="stockfish-best-move">
                {analysis.best_move || "—"}
              </div>

              <p>
                Stockfish's strongest move in this position.
              </p>
            </section>

            {/* ENGINE PERFORMANCE */}
            <section className="stockfish-performance-section">
              <div className="stockfish-section-heading">
                <span>ENGINE PERFORMANCE</span>
                <span className="stockfish-perspective">
                  LIVE RESULTS
                </span>
              </div>

              <div className="stockfish-metrics">

                <div className="stockfish-metric">
                  <span>SEARCH DEPTH</span>
                  <strong>{analysis.depth ?? "—"}</strong>
                  <small>plies</small>
                </div>

                <div className="stockfish-metric">
                  <span>SELECTIVE DEPTH</span>
                  <strong>{analysis.seldepth ?? "—"}</strong>
                  <small>maximum plies</small>
                </div>

                <div className="stockfish-metric">
                  <span>NODES SEARCHED</span>
                  <strong title={formatCount(analysis.nodes)}>
                    {formatCompactCount(analysis.nodes)}
                  </strong>
                  <small>positions evaluated</small>
                </div>

                <div className="stockfish-metric">
                  <span>ENGINE SPEED</span>
                  <strong title={formatCount(analysis.nps)}>
                    {formatCompactCount(analysis.nps)}
                  </strong>
                  <small>nodes / second</small>
                </div>

                <div className="stockfish-metric stockfish-metric-wide">
                  <span>SEARCH TIME</span>
                  <strong>
                    {formatSearchTime(analysis.search_time)}
                  </strong>
                  <small>actual engine search duration</small>
                </div>

              </div>
            </section>

            {/* PRINCIPAL VARIATION */}
            <section className="stockfish-pv-section">
              <div className="stockfish-section-heading">
                <span>PRINCIPAL VARIATION</span>
              </div>

              <p className="stockfish-pv">
                {analysis.principal_variation || "No continuation available."}
              </p>

              <p className="stockfish-pv-caption">
                Engine's recommended continuation from the current position.
              </p>
            </section>

          </div>
        )}

        {/* EMPTY STATE */}
        {!loading && !error && !analysis && (
          <div className="stockfish-empty">
            Waiting for a position to analyse.
          </div>
        )}

      </div>
    </section>
  );
}
