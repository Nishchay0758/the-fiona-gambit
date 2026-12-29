
import { Chess } from "chess.js";

const STORAGE_KEY = "the-fiona-gambit-variation-tree-v1";

function createId() {
  return globalThis.crypto?.randomUUID?.() ??
    `node-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function createVariationTree(initialFen = new Chess().fen()) {
  return {
    version: 1,
    initialFen,
    root: {
      id: "root",
      parentId: null,
      move: null,
      fen: initialFen,
      children: [],
      mainChildId: null,
    },
  };
}

export function findNode(node, id) {
  if (node.id === id) return node;

  for (const child of node.children || []) {
    const found = findNode(child, id);
    if (found) return found;
  }

  return null;
}

function replaceNode(node, replacement) {
  if (node.id === replacement.id) return replacement;

  return {
    ...node,
    children: (node.children || []).map((child) =>
      replaceNode(child, replacement)
    ),
  };
}

export function addVariationMove(tree, parentId, moveInput) {
  const parent = findNode(tree.root, parentId);

  if (!parent) {
    throw new Error("The selected variation position was not found.");
  }

  const board = new Chess(parent.fen);

  const moveRequest = {
    from: moveInput.from,
    to: moveInput.to,
  };

  if (moveInput.promotion) {
    moveRequest.promotion = moveInput.promotion;
  }

  const played = board.move(moveRequest);

  if (!played) throw new Error("Illegal move.");

  const uci =
    played.from + played.to + (played.promotion || "");

  const existing = parent.children.find(
    (child) => child.move.uci === uci
  );

  if (existing) {
    return {
      tree,
      nodeId: existing.id,
      created: false,
    };
  }

  const child = {
    id: createId(),
    parentId: parent.id,
    move: {
      from: played.from,
      to: played.to,
      promotion: played.promotion,
      san: played.san,
      color: played.color,
      uci,
    },
    fen: board.fen(),
    children: [],
    mainChildId: null,
  };

  const updatedParent = {
    ...parent,
    children: [...parent.children, child],
    mainChildId: parent.mainChildId || child.id,
  };

  return {
    tree: {
      ...tree,
      root: replaceNode(tree.root, updatedParent),
    },
    nodeId: child.id,
    created: true,
  };
}

export function buildVariationTreeFromGame(game, initialFen) {
  let tree = createVariationTree(initialFen);
  let parentId = "root";

  for (const move of game.history({ verbose: true })) {
    const result = addVariationMove(tree, parentId, move);
    tree = result.tree;
    parentId = result.nodeId;
  }

  return tree;
}

export function getPathToNode(tree, nodeId) {
  const path = [];
  let current = findNode(tree.root, nodeId);

  if (!current) return null;

  while (current && current.parentId !== null) {
    path.unshift(current);
    current = findNode(tree.root, current.parentId);
  }

  return path;
}

// Return the path to a selected node, then follow its preferred
// main continuation until that line ends.
export function getMainlinePathFromNode(tree, nodeId) {
  const path = getPathToNode(tree, nodeId);

  if (!path) return null;

  let current = findNode(tree.root, nodeId);

  while (current?.mainChildId) {
    const next = current.children.find(
      (child) => child.id === current.mainChildId
    );

    if (!next) break;

    path.push(next);
    current = next;
  }

  return path.map((node) => node.id);
}

export function buildGameAtNode(tree, nodeId) {
  const path = getPathToNode(tree, nodeId);

  if (!path) {
    throw new Error("The selected variation could not be loaded.");
  }

  const game = new Chess(tree.initialFen);

  for (const node of path) {
    const moveRequest = {
      from: node.move.from,
      to: node.move.to,
    };

    if (node.move.promotion) {
      moveRequest.promotion = node.move.promotion;
    }

    game.move(moveRequest);
  }

  return game;
}

export function getMainlineNodeIds(tree) {
  return getMainlinePathFromNode(tree, "root") || [];
}

export function saveVariationTree(
  tree,
  headers = {},
  activeNodeId = "root",
  cursor = 0
) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        tree,
        headers,
        activeNodeId,
        cursor,
      })
    );

    return true;
  } catch (error) {
    console.error("Could not save variation tree:", error);
    return false;
  }
}

export function loadVariationTree() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (!stored) return null;

    const parsed = JSON.parse(stored);

    if (
      parsed?.tree?.version !== 1 ||
      !parsed.tree.root ||
      !parsed.tree.initialFen
    ) {
      return null;
    }

    return parsed;
  } catch (error) {
    console.error("Could not load saved variation tree:", error);
    return null;
  }
}

export function clearSavedVariationTree() {
  localStorage.removeItem(STORAGE_KEY);
}
