import { Chess } from "chess.js";

function createNodeId() {
  return (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  )
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function createAnalysisTree(initialFen) {
  return {
    rootId: "root",
    nodes: {
      root: {
        id: "root",
        parentId: null,
        fen: initialFen,
        move: null,
        children: [],
        mainChildId: null,
      },
    },
  };
}

export function getAnalysisPath(tree, nodeId) {
  if (!tree?.nodes?.root || !nodeId) return [];
  if (nodeId === "root") return [];

  const path = [];
  let current = tree.nodes[nodeId];

  while (current && current.id !== "root") {
    path.unshift(current.id);

    current = current.parentId
      ? tree.nodes[current.parentId]
      : null;
  }

  return current?.id === "root" ? path : [];
}

// Follow the preferred continuation after a selected variation.
export function getAnalysisLine(tree, nodeId) {
  const path = getAnalysisPath(tree, nodeId);

  if (!path.length && nodeId !== "root") return path;

  let current = tree.nodes[nodeId];
  const visited = new Set(path);

  while (current?.mainChildId) {
    const next = tree.nodes[current.mainChildId];

    if (!next || visited.has(next.id)) break;

    path.push(next.id);
    visited.add(next.id);
    current = next;
  }

  return path;
}

export function addAnalysisMove(tree, parentId, move, resultingFen) {
  const parent = tree.nodes[parentId];

  if (!parent) {
    throw new Error("The variation's parent position was not found.");
  }

  const uci =
    move.from + move.to + (move.promotion || "");

  // Reuse an existing branch when the same move has already been played.
  const existingChild = parent.children
    .map((id) => tree.nodes[id])
    .find((child) => child?.move?.uci === uci);

  if (existingChild) {
    return {
      tree,
      nodeId: existingChild.id,
    };
  }

  const parentPath = getAnalysisPath(tree, parentId);
  const fenParts = parent.fen.split(" ");

  const moveNumber = Number(fenParts[5]) || 1;
  const color = move.color || fenParts[1] || "w";

  const id = createNodeId();

  const newNode = {
    id,
    parentId,
    fen: resultingFen,
    move: {
      from: move.from,
      to: move.to,
      promotion: move.promotion || "",
      color,
      san: move.san,
      uci,
      notation: color === "w"
        ? `${moveNumber}.`
        : `${moveNumber}...`,
      ply: parentPath.length + 1,
    },
    children: [],
    mainChildId: null,
  };

  const updatedParent = {
    ...parent,
    children: [...parent.children, id],
    mainChildId: parent.mainChildId || id,
  };

  return {
    tree: {
      ...tree,
      nodes: {
        ...tree.nodes,
        [parentId]: updatedParent,
        [id]: newNode,
      },
    },
    nodeId: id,
  };
}

export function buildAnalysisGame(tree, path, initialFen) {
  const game = new Chess(initialFen);

  for (const nodeId of path) {
    const node = tree.nodes[nodeId];

    if (!node?.move) {
      throw new Error("A variation contains an invalid move.");
    }

    game.move({
      from: node.move.from,
      to: node.move.to,
      promotion: node.move.promotion || undefined,
    });
  }

  return game;
}

export function getAnalysisVariationGroups(tree, activePath) {
  return Object.values(tree.nodes)
    .filter((node) => node.children.length > 1)
    .map((parent) => {
      const parentPath = getAnalysisPath(tree, parent.id);

      const lastNode = parentPath.length
        ? tree.nodes[parentPath[parentPath.length - 1]]
        : null;

      return {
        id: parent.id,
        depth: parentPath.length,
        label: lastNode
          ? `After ${lastNode.move.notation} ${lastNode.move.san}`
          : "Starting position",
        activeChildId: activePath[parentPath.length] || null,
        mainChildId: parent.mainChildId,
        children: parent.children
          .map((id) => tree.nodes[id])
          .filter(Boolean),
      };
    })
    .sort((a, b) => a.depth - b.depth);
}

export function getAnalysisVariationPreview(tree, nodeId) {
  const path = getAnalysisLine(tree, nodeId);

  return path
    .slice(1, 6)
    .map((id) => {
      const move = tree.nodes[id].move;
      return `${move.notation} ${move.san}`;
    })
    .join(" ");
}