
import { useMemo } from "react";

const MAX_EVALUATION = 500;

const CHART = {
  left: 54,
  right: 704,
  top: 22,
  middle: 110,
  bottom: 198,
};

function hasValidEvaluation(value) {
  return (
    value !== null &&
    value !== undefined &&
    value !== "" &&
    Number.isFinite(Number(value))
  );
}

function formatEvaluation(value) {
  const pawns = Number(value) / 100;

  return `${pawns > 0 ? "+" : ""}${pawns.toFixed(2)}`;
}

function getChartY(score) {
  const limitedScore = Math.max(
    -MAX_EVALUATION,
    Math.min(MAX_EVALUATION, score)
  );

  return (
    CHART.middle -
    (limitedScore / MAX_EVALUATION) *
      (CHART.middle - CHART.top)
  );
}

function getAdvantageClass(score) {
  return score >= 0
    ? "evaluation-white"
    : "evaluation-black";
}

export default function EvaluationGraph({
  moveRecords = [],
  moveQuality = {},
  currentPly = 0,
  onSelectPly,
}) {
  // BUILD EVALUATION HISTORY.
  const points = useMemo(() => {
    const scoresByPly = new Map();

    moveRecords.forEach((record) => {
      const result = moveQuality[record.key];

      if (result?.status !== "complete") return;

      const before = result.evaluation_before_white;
      const after = result.evaluation_after_white;

      if (hasValidEvaluation(before)) {
        const beforePly = record.ply - 1;

        if (!scoresByPly.has(beforePly)) {
          scoresByPly.set(beforePly, Number(before));
        }
      }

      if (hasValidEvaluation(after)) {
        scoresByPly.set(record.ply, Number(after));
      }
    });

    return Array.from(scoresByPly.entries())
      .map(([ply, score]) => ({ ply, score }))
      .sort((a, b) => a.ply - b.ply);
  }, [moveRecords, moveQuality]);

  const totalPositions = Math.max(
    moveRecords.length + 1,
    1
  );

  // MAP EVALUATIONS TO CHART COORDINATES.
  const chartPoints = useMemo(() => {
    return points.map((point) => {
      const x =
        CHART.left +
        (point.ply / totalPositions) *
          (CHART.right - CHART.left);

      return {
        ...point,
        x,
        y: getChartY(point.score),
      };
    });
  }, [points, totalPositions]);

  // CREATE ONLY VALID CONNECTIONS BETWEEN CONSECUTIVE POSITIONS.
  const chartSegments = useMemo(() => {
    const segments = [];

    for (let index = 1; index < chartPoints.length; index++) {
      const previous = chartPoints[index - 1];
      const current = chartPoints[index];

      if (current.ply !== previous.ply + 1) {
        continue;
      }

      const averageScore =
        (previous.score + current.score) / 2;

      segments.push({
        from: previous,
        to: current,
        side: averageScore >= 0 ? "white" : "black",
      });
    }

    return segments;
  }, [chartPoints]);

  const currentPoint = points.find(
    (point) => point.ply === currentPly
  );

  const currentX =
    CHART.left +
    (Math.max(0, Math.min(totalPositions - 1, currentPly)) /
      totalPositions) *
      (CHART.right - CHART.left);

  function getMoveLabel(ply) {
    if (ply === 0) {
      return "Starting position";
    }

    const record = moveRecords[ply - 1];

    if (!record) {
      return `Position ${ply}`;
    }

    const moveNumber = Math.ceil(ply / 2);

    const notation =
      record.color === "w"
        ? `${moveNumber}.`
        : `${moveNumber}...`;

    return `${notation} ${record.san}`;
  }

  function selectPoint(ply) {
    onSelectPly?.(ply);
  }

  function handlePointKeyDown(event, ply) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      selectPoint(ply);
    }
  }

  return (
    <section className="evaluation-graph-panel">

      {/* HEADER */}
      <div className="evaluation-graph-header">
        <div className="evaluation-graph-title">
          <span className="evaluation-graph-eyebrow">
            GAME STATISTICS
          </span>

          <h3>Evaluation Graph</h3>

          <p>
            Position advantage throughout the game
          </p>
        </div>

        <div className="evaluation-graph-summary">
          <span className="evaluation-summary-label">
            CURRENT EVALUATION
          </span>

          <strong
            className={
              currentPoint
                ? getAdvantageClass(currentPoint.score)
                : ""
            }
          >
            {currentPoint
              ? formatEvaluation(currentPoint.score)
              : "—"}
          </strong>

          <small>
            {points.length}/{totalPositions} evaluated
          </small>
        </div>
      </div>

      {/* LEGEND */}
      <div className="evaluation-graph-legend">
        <span>
          <i className="white-advantage-dot" />
          White advantage
        </span>

        <span>
          <i className="black-advantage-dot" />
          Black advantage
        </span>
      </div>

      {/* GRAPH */}
      {chartPoints.length === 0 ? (
        <div className="evaluation-graph-empty">
          <span className="evaluation-empty-icon">♟</span>

          <strong>Waiting for game analysis</strong>

          <p>
            Evaluation history will appear as Stockfish
            analyses the moves.
          </p>
        </div>
      ) : (
        <div className="evaluation-graph-chart">

          <svg
            viewBox="0 0 740 242"
            className="evaluation-graph-svg"
            role="group"
            aria-label="Clickable chess evaluation graph. Positive scores indicate White advantage, negative scores indicate Black advantage."
          >

            {/* WHITE ADVANTAGE ZONE */}
            <rect
              x={CHART.left}
              y={CHART.top}
              width={CHART.right - CHART.left}
              height={CHART.middle - CHART.top}
              className="evaluation-white-area"
            />

            {/* BLACK ADVANTAGE ZONE */}
            <rect
              x={CHART.left}
              y={CHART.middle}
              width={CHART.right - CHART.left}
              height={CHART.bottom - CHART.middle}
              className="evaluation-black-area"
            />

            {/* GRID LINES */}
            {[22, 66, 110, 154, 198].map((y, index) => (
              <line
                key={y}
                x1={CHART.left}
                y1={y}
                x2={CHART.right}
                y2={y}
                className={
                  index === 2
                    ? "evaluation-center-line"
                    : "evaluation-grid-line"
                }
              />
            ))}

            {/* SCALE LABELS */}
            <text x="44" y="26" textAnchor="end"
              className="evaluation-axis-label">
              +5
            </text>

            <text x="44" y="70" textAnchor="end"
              className="evaluation-axis-label">
              +2.5
            </text>

            <text x="44" y="114" textAnchor="end"
              className="evaluation-axis-label">
              0
            </text>

            <text x="44" y="158" textAnchor="end"
              className="evaluation-axis-label">
              -2.5
            </text>

            <text x="44" y="202" textAnchor="end"
              className="evaluation-axis-label">
              -5
            </text>

            {/* CURRENT POSITION MARKER */}
            <line
              x1={currentX}
              y1={CHART.top}
              x2={currentX}
              y2={CHART.bottom}
              className="evaluation-current-position-line"
            />

            {/* EVALUATION LINE SEGMENTS */}
            {chartSegments.map((segment) => (
              <line
                key={`${segment.from.ply}-${segment.to.ply}`}
                x1={segment.from.x}
                y1={segment.from.y}
                x2={segment.to.x}
                y2={segment.to.y}
                className={`evaluation-segment evaluation-segment-${segment.side}`}
              />
            ))}

            {/* EVALUATION POINTS */}
            {chartPoints.map((point) => {
              const isCurrent =
                point.ply === currentPly;

              const advantageClass =
                getAdvantageClass(point.score);

              const moveLabel =
                getMoveLabel(point.ply);

              const scoreLabel =
                formatEvaluation(point.score);

              return (
                <g
                  key={point.ply}
                  className="evaluation-graph-point"
                  role="button"
                  tabIndex={0}
                  aria-label={`Go to ${moveLabel}. Evaluation ${scoreLabel}.`}
                  onClick={() => selectPoint(point.ply)}
                  onKeyDown={(event) =>
                    handlePointKeyDown(event, point.ply)
                  }
                >
                  <title>
                    {moveLabel} — {scoreLabel}
                    {" "}from White's perspective. Click to navigate.
                  </title>

                  {/* Larger invisible hit area */}
                  <circle
                    cx={point.x}
                    cy={point.y}
                    r="12"
                    className="evaluation-point-hit-area"
                  />

                  {isCurrent && (
                    <circle
                      cx={point.x}
                      cy={point.y}
                      r="10"
                      className="evaluation-point-active-ring"
                    />
                  )}

                  <circle
                    cx={point.x}
                    cy={point.y}
                    r={isCurrent ? 5.5 : 4}
                    className={`evaluation-point-dot ${advantageClass}`}
                  />
                </g>
              );
            })}

            {/* CURRENT POSITION LABEL */}
            {currentPoint && (
              <text
                x={Math.min(
                  CHART.right - 4,
                  Math.max(CHART.left + 4, currentX)
                )}
                y={CHART.top - 8}
                textAnchor={
                  currentX > CHART.right - 60
                    ? "end"
                    : currentX < CHART.left + 60
                      ? "start"
                      : "middle"
                }
                className="evaluation-current-label"
              >
                CURRENT
              </text>
            )}

            {/* X AXIS */}
            <text
              x={CHART.left}
              y="226"
              textAnchor="start"
              className="evaluation-axis-label"
            >
              START
            </text>

            <text
              x={CHART.right}
              y="226"
              textAnchor="end"
              className="evaluation-axis-label"
            >
              END
            </text>

          </svg>

          <div className="evaluation-graph-footer">
            <span>
              {getMoveLabel(currentPly)}
            </span>

            <span>
              {currentPoint
                ? formatEvaluation(currentPoint.score)
                : "Not evaluated"}
            </span>
          </div>

          <p className="evaluation-graph-caption">
            White's advantage rises upward. Black's advantage
            falls downward. Select a point to navigate.
          </p>

          <p className="evaluation-graph-scale-note">
            Display scale capped at ±5.00 pawns.
            Hover over a point for its exact evaluation.
          </p>

        </div>
      )}
    </section>
  );
}
