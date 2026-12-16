// Ruteo sobre la red de pasillos: horizontales (uno por línea) + dos verticales
// (izquierdo y derecho). Toda posición válida está sobre algún pasillo, así que
// alcanza con movimientos en "L" sin pathfinding general.

const tolerance = 0.5;

const near = (a, b) => Math.abs(a - b) < tolerance;

function horizontalAisleOf(point, layout) {
  return layout.aisleYs.find((aisleY) => near(aisleY, point.y));
}

function verticalOf(point, layout) {
  return near(point.x, layout.rightAisleX) ? layout.rightAisleX : layout.leftAisleX;
}

function bestCrossingAisle(fromY, toY, layout) {
  let best = layout.aisleYs[0];
  let bestCost = Infinity;
  for (const aisleY of layout.aisleYs) {
    const cost = Math.abs(fromY - aisleY) + Math.abs(toY - aisleY);
    if (cost < bestCost) {
      best = aisleY;
      bestCost = cost;
    }
  }
  return best;
}

export function planRoute(from, to, layout) {
  const fromAisle = horizontalAisleOf(from, layout);
  const toAisle = horizontalAisleOf(to, layout);
  const target = { x: to.x, y: to.y };
  let points;

  if (fromAisle !== undefined && toAisle !== undefined) {
    if (near(fromAisle, toAisle)) {
      points = [target];
    } else {
      const left = layout.leftAisleX;
      const right = layout.rightAisleX;
      const costLeft = Math.abs(from.x - left) + Math.abs(to.x - left);
      const costRight = Math.abs(from.x - right) + Math.abs(to.x - right);
      const verticalX = costRight < costLeft ? right : left;
      points = [{ x: verticalX, y: from.y }, { x: verticalX, y: to.y }, target];
    }
  } else if (fromAisle === undefined && toAisle === undefined) {
    // Ambos sobre pasillos verticales, entre filas (ej: de un silo al taller).
    const fromX = verticalOf(from, layout);
    const toX = verticalOf(to, layout);
    if (near(fromX, toX)) {
      points = [{ x: fromX, y: to.y }, target];
    } else {
      const crossingY = bestCrossingAisle(from.y, to.y, layout);
      points = [{ x: fromX, y: crossingY }, { x: toX, y: crossingY }, target];
    }
  } else if (fromAisle === undefined) {
    const fromX = verticalOf(from, layout);
    points = [{ x: fromX, y: to.y }, target];
  } else {
    const toX = verticalOf(to, layout);
    points = [{ x: toX, y: from.y }, target];
  }
  return dedupe(points, from);
}

export function routeLength(from, points) {
  let total = 0;
  let previous = from;
  for (const point of points) {
    total += Math.abs(point.x - previous.x) + Math.abs(point.y - previous.y);
    previous = point;
  }
  return total;
}

function dedupe(points, from) {
  const result = [];
  let previous = from;
  for (const point of points) {
    if (near(point.x, previous.x) && near(point.y, previous.y)) continue;
    result.push(point);
    previous = point;
  }
  return result;
}
