
import { useMemo } from "react";

const classifications = [
  { name: "Brilliant", symbol: "!!", color: "#42b883" },
  { name: "Great", symbol: "!", color: "#36a66a" },
  { name: "Best", symbol: "★", color: "#36a66a" },
  { name: "Excellent", symbol: "👍", color: "#36a66a" },
  { name: "Good", symbol: "✓", color: "#75a85a" },
  { name: "Inaccuracy", symbol: "?!", color: "#d6a23d" },
  { name: "Mistake", symbol: "?", color: "#e58a36" },
  { name: "Blunder", symbol: "??", color: "#d9534f" },
  { name: "Miss", symbol: "✕", color: "#d9534f" },
];

const qualityColors = {
  Brilliant: "#42b883",
  Great: "#36a66a",
  Best: "#36a66a",
  Excellent: "#36a66a",
  Good: "#75a85a",
  Inaccuracy: "#d6a23d",
  Mistake: "#e58a36",
  Blunder: "#d9534f",
  Miss: "#d9534f",
};

const criticalStyles = {
  Brilliant: { color: "#42b883", symbol: "!!" },
  "Turning Point": { color: "#e3a83b", symbol: "↕" },
  Blunder: { color: "#d9534f", symbol: "??" },
  Mistake: { color: "#e58a36", symbol: "?" },
  Miss: { color: "#d9534f", symbol: "✕" },
};

function toWhiteEvaluation(value, color) {
  const score = Number(value);

  if (!Number.isFinite(score)) {
    return null;
  }

  const normalizedColor = String(color ?? "").toLowerCase();

  if (normalizedColor === "w" || normalizedColor === "white") {
    return score;
  }

  if (normalizedColor === "b" || normalizedColor === "black") {
    return -score;
  }

  return null;
}

function formatEvaluation(value) {
  if (Math.abs(value) >= 100000) {
    return value > 0 ? "+M" : "-M";
  }

  const pawns = value / 100;
  return `${pawns > 0 ? "+" : ""}${pawns.toFixed(2)}`;
}

function createEvaluationSeries(records, moveQuality) {
  const points = [];

  records.forEach((record) => {
    const result = moveQuality[record.key];

    if (result?.status !== "complete") return;

    const before = toWhiteEvaluation(
      result.evaluation_before,
      record.color
    );

    const after = toWhiteEvaluation(
      result.evaluation_after,
      record.color
    );

    if (points.length === 0 && before !== null) {
      points.push({
        ply: 0,
        evaluation: before,
        label: "Start",
        classification: null,
      });
    }

    if (after !== null) {
      points.push({
        ply: record.ply,
        evaluation: after,
        label: record.san,
        classification: result.classification,
      });
    }
  });

  return points;
}

function createCriticalMoments(records, moveQuality) {
  const moments = [];

  records.forEach((record) => {
    const result = moveQuality[record.key];

    if (result?.status !== "complete") return;

    const before = toWhiteEvaluation(
      result.evaluation_before,
      record.color
    );

    const after = toWhiteEvaluation(
      result.evaluation_after,
      record.color
    );

    if (before === null || after === null) return;

    const evaluationSwing = after - before;
    const classification = result.classification;

    let type = null;

    if (classification === "Brilliant") {
      type = "Brilliant";
    } else if (classification === "Miss") {
      type = "Miss";
    } else if (classification === "Blunder") {
      type = "Blunder";
    } else if (classification === "Mistake") {
      type = "Mistake";
    } else if (Math.abs(evaluationSwing) >= 200) {
      type = "Turning Point";
    }

    if (!type) return;

    moments.push({
      ply: record.ply,
      moveNumber: Math.ceil(record.ply / 2),
      san: record.san,
      player: record.color === "w" ? "White" : "Black",
      color: record.color,
      type,
      before,
      after,
      evaluationSwing,
    });
  });

  return moments;
}

function CriticalMoments({
  moments,
  analysed,
  total,
  onSelectMove,
}) {
  return (
    <section className="critical-moments">
      <div className="critical-moments-heading">
        <div>
          <span className="game-report-eyebrow">GAME HIGHLIGHTS</span>
          <h4>CRITICAL MOMENTS</h4>
        </div>

        <span className="critical-moments-count">
          {moments.length} found
        </span>
      </div>

      {analysed < total && (
        <p className="critical-moments-status">
          Analysing game... {analysed}/{total} moves completed.
          More moments may appear as analysis progresses.
        </p>
      )}

      {moments.length === 0 ? (
        <div className="critical-moments-empty">
          {analysed < total
            ? "Waiting for important moments to be identified..."
            : "No major critical moments were identified in this game."}
        </div>
      ) : (
        <div className="critical-moments-list">
          {moments.map((moment) => {
            const style = criticalStyles[moment.type];

            const moverSwing =
              moment.color === "w"
                ? moment.evaluationSwing
                : -moment.evaluationSwing;

            return (
  <button
    type="button"
    className="critical-moment"
    key={moment.ply}
    onClick={() => onSelectMove?.(moment.ply)}
    title={`Go to move ${moment.moveNumber}`}
  >
                <div
                  className="critical-moment-symbol"
                  style={{ color: style.color }}
                >
                  {style.symbol}
                </div>

                <div className="critical-moment-main">
                  <div className="critical-moment-topline">
                    <strong>{moment.type}</strong>
                    <span>
                      Move {moment.moveNumber}
                      {moment.color === "w" ? "." : "..."}
                    </span>
                  </div>

                  <div className="critical-moment-details">
                    <span>{moment.player}</span>
                    <strong>{moment.san}</strong>
                  </div>

                  <div className="critical-moment-evaluation">
                    <span>
                      {formatEvaluation(moment.before)}
                      {" → "}
                      {formatEvaluation(moment.after)}
                    </span>

                    <span
                      className={
                        moverSwing >= 0
                          ? "critical-moment-positive"
                          : "critical-moment-negative"
                      }
                    >
                      {moverSwing > 0 ? "+" : ""}
                      {(moverSwing / 100).toFixed(2)} pawns
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <p className="critical-moments-note">
        Turning points are identified using evaluation swings of at
        least 2.00 pawns. Other moments use the engine's move
        classification.
      </p>
    </section>
  );
}


// ==========================================
// FIONA ACCURACY CALCULATION
// ==========================================

// Converts centipawn loss into a move accuracy score.
//
// 0 CPL   = 100.0%
// 20 CPL  = 95.1%
// 50 CPL  = 88.2%
// 100 CPL = 77.9%
// 200 CPL = 60.7%
// 300 CPL = 47.2%

const ACCURACY_DECAY = 0.0025;

function calculateMoveAccuracy(result) {
  if (!result) return null;

  let centipawnLoss = result.centipawn_loss;

  // Validate the backend value.
  if (
    centipawnLoss === null ||
    centipawnLoss === undefined ||
    centipawnLoss === ""
  ) {
    centipawnLoss = NaN;
  } else {
    centipawnLoss = Number(centipawnLoss);
  }

  // Fallback for older analysis results.
  if (!Number.isFinite(centipawnLoss)) {
    const before = Number(result.evaluation_before);
    const after = Number(result.evaluation_after);

    if (
      !Number.isFinite(before) ||
      !Number.isFinite(after)
    ) {
      return null;
    }

    centipawnLoss = Math.max(0, before - after);
  }

  // Negative loss should never reduce accuracy.
  centipawnLoss = Math.max(0, centipawnLoss);

  // Exponential accuracy model.
  const accuracy =
    100 * Math.exp(-ACCURACY_DECAY * centipawnLoss);

  return Math.max(0, Math.min(100, accuracy));
}



function createPlayerStats(records, moveQuality) {
  const counts = {};

  classifications.forEach(({ name }) => {
    counts[name] = 0;
  });

  const results = records
    .map((record) => moveQuality[record.key])
    .filter((item) => item?.status === "complete");

  // Count move classifications.
  results.forEach((item) => {
    if (counts[item.classification] !== undefined) {
      counts[item.classification]++;
    }
  });

  // Calculate accuracy from expected-score loss.
  const accuracyScores = results
    .map(calculateMoveAccuracy)
    .filter(
      (value) =>
        value !== null && Number.isFinite(value)
    );

  const accuracy = accuracyScores.length
    ? accuracyScores.reduce(
        (sum, value) => sum + value,
        0
      ) / accuracyScores.length
    : null;

  return {
    total: records.length,
    analysed: results.length,
    counts,
    accuracy,
  };
}

function EvaluationGraph({ points, totalMoves }) {
  const width = 720;
  const height = 250;

  const padding = {
    top: 20,
    right: 24,
    bottom: 35,
    left: 48,
  };

  const graphWidth = width - padding.left - padding.right;
  const graphHeight = height - padding.top - padding.bottom;

  const maxPly = Math.max(totalMoves, 1);

  const maxEvaluation = Math.max(
    300,
    ...points.map((point) => Math.abs(point.evaluation))
  );

  const scale = Math.min(maxEvaluation, 1000);

  const x = (ply) =>
    padding.left + (ply / maxPly) * graphWidth;

  const y = (evaluation) => {
    const normalized = Math.max(
      -scale,
      Math.min(scale, evaluation)
    );

    return (
      padding.top +
      ((scale - normalized) / (scale * 2)) * graphHeight
    );
  };

  const zeroY = y(0);

  const path = points
    .map((point, index) => {
      return `${index === 0 ? "M" : "L"} ${x(point.ply)} ${y(point.evaluation)}`;
    })
    .join(" ");

  const formatScore = (value) => {
    const pawns = value / 100;
    return `${pawns > 0 ? "+" : ""}${pawns.toFixed(1)}`;
  };

  if (points.length < 2) {
    return (
      <div className="evaluation-graph">
        <h4>EVALUATION GRAPH</h4>
        <p className="empty-move-history">
          Waiting for enough completed move analyses...
        </p>
      </div>
    );
  }

  return (
    <div className="evaluation-graph">
      <div className="evaluation-graph-heading">
        <h4>EVALUATION GRAPH</h4>
        <span>White advantage ↑</span>
      </div>

      <div className="evaluation-graph-legend">
        <span>
          <i style={{ background: "#36a66a" }} />
          White advantage
        </span>
        <span>
          <i style={{ background: "#d9534f" }} />
          Black advantage
        </span>
      </div>

      <div className="evaluation-graph-chart">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Chess game evaluation graph"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient
              id="evaluation-gradient"
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop offset="0%" stopColor="#36a66a" stopOpacity="0.25" />
              <stop offset="50%" stopColor="#888888" stopOpacity="0.04" />
              <stop offset="100%" stopColor="#d9534f" stopOpacity="0.25" />
            </linearGradient>
          </defs>

          {[0, 0.25, 0.5, 0.75, 1].map((fraction) => {
            const gridY = padding.top + fraction * graphHeight;
            const score = scale * (1 - fraction);

            return (
              <g key={fraction}>
                <line
                  x1={padding.left}
                  y1={gridY}
                  x2={width - padding.right}
                  y2={gridY}
                  stroke="currentColor"
                  opacity="0.12"
                  strokeDasharray="4 4"
                />

                <text
                  x={padding.left - 9}
                  y={gridY + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="currentColor"
                >
                  {formatScore(score)}
                </text>
              </g>
            );
          })}

          <line
            x1={padding.left}
            y1={zeroY}
            x2={width - padding.right}
            y2={zeroY}
            stroke="currentColor"
            strokeWidth="1.5"
            opacity="0.65"
          />

          <path
            d={path}
            fill="none"
            stroke="#e3a83b"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />

          {points.map((point) => (
            <circle
              key={point.ply}
              cx={x(point.ply)}
              cy={y(point.evaluation)}
              r={point.classification ? 4 : 3}
              fill={
                qualityColors[point.classification] || "#e3a83b"
              }
              stroke="currentColor"
              strokeWidth="0.8"
            >
              <title>
                {point.ply === 0
                  ? "Starting position"
                  : `${point.ply}. ${point.label}`}
                {" — "}
                {formatScore(point.evaluation)}
                {" — "}
                {point.classification || "Evaluation"}
              </title>
            </circle>
          ))}

          <text
            x={padding.left}
            y={height - 9}
            fontSize="11"
            fill="currentColor"
          >
            Start
          </text>

          <text
            x={width - padding.right}
            y={height - 9}
            textAnchor="end"
            fontSize="11"
            fill="currentColor"
          >
            Move {totalMoves}
          </text>
        </svg>
      </div>

      <p className="evaluation-graph-note">
        Engine evaluations are shown from White's perspective.
        Values are in pawns. Mate scores are capped for display.
      </p>
    </div>
  );
}

function PlayerReport({ name, color, stats }) {
  const progress = stats.total
    ? Math.round((stats.analysed / stats.total) * 100)
    : 0;

  return (
    <div className="player-report">
      <div className="player-report-heading">
        <div>
          <span className={`player-color-indicator ${color}`} />
          <strong>{name}</strong>
        </div>

        <span className="player-report-progress">
          {stats.analysed}/{stats.total}
        </span>
      </div>

      <div className="game-report-progress-track">
        <div
          className="game-report-progress-fill"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="player-report-summary">
                <div>
          <strong>
            {stats.accuracy === null
              ? "—"
              : `${stats.accuracy.toFixed(1)}%`}
          </strong>
          <span>Fiona accuracy</span>
        </div>

        <div>
          <strong>{stats.analysed}</strong>
          <span>Analysed</span>
        </div>

        <div>
          <strong>{stats.total}</strong>
          <span>Total moves</span>
        </div>
      </div>

      <div className="game-report-classifications">
        {classifications.map((item) => (
          <div className="game-report-stat" key={item.name}>
            <span style={{ color: item.color }}>{item.symbol}</span>
            <span>{item.name}</span>
            <strong>{stats.counts[item.name]}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function GameReportPanel({
  moveQuality = {},
  moveRecords = [],
  headers = {},
  onSelectMove,
}) {
  const report = useMemo(() => {
    const whiteRecords = moveRecords.filter(
      (record) => record.color === "w"
    );

    const blackRecords = moveRecords.filter(
      (record) => record.color === "b"
    );

    const white = createPlayerStats(whiteRecords, moveQuality);
    const black = createPlayerStats(blackRecords, moveQuality);

    const evaluationPoints = createEvaluationSeries(
      moveRecords,
      moveQuality
    );

    const criticalMoments = createCriticalMoments(
      moveRecords,
      moveQuality
    );

    return {
      white,
      black,
      evaluationPoints,
      criticalMoments,
      analysed: white.analysed + black.analysed,
      total: white.total + black.total,
    };
  }, [moveRecords, moveQuality]);

  if (report.total === 0) return null;

  return (
    <section className="game-report-panel">
      <div className="game-report-heading">
        <div>
          <span className="game-report-eyebrow">FIONA CHESS</span>
          <h3>GAME ANALYSIS REPORT</h3>
        </div>

        <span className="game-report-progress">
          {Math.round((report.analysed / report.total) * 100)}%
        </span>
      </div>

      <div className="game-report-progress-track">
        <div
          className="game-report-progress-fill"
          style={{
            width: `${(report.analysed / report.total) * 100}%`,
          }}
        />
      </div>

      <div className="game-report-meta">
        <span>
          {headers.White || "White"} vs {headers.Black || "Black"}
        </span>
        <span>{headers.Result || "*"}</span>
      </div>

      <EvaluationGraph
        points={report.evaluationPoints}
        totalMoves={report.total}
      />

      <CriticalMoments
        moments={report.criticalMoments}
        analysed={report.analysed}
        total={report.total}
        onSelectMove={onSelectMove}
      />

      <div className="player-reports-grid">
        <PlayerReport
          name={headers.White || "White"}
          color="white"
          stats={report.white}
        />

        <PlayerReport
          name={headers.Black || "Black"}
          color="black"
          stats={report.black}
        />
      </div>


<p className="game-report-note">
  Fiona accuracy is a custom estimate calculated from
  centipawn loss on each move. Lower centipawn loss
  indicates higher accuracy. Scores are averaged across
  completed moves and are not directly comparable to
  Chess.com or Lichess accuracy.
</p>

    </section>
  );
}
