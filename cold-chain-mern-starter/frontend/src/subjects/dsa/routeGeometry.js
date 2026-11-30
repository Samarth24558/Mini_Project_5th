export const DEMO_ROUTES = [
  { id: "blr-mys", name: "Bengaluru → Mysuru", color: "#087e70", points: [[12.9716, 77.5946], [12.72, 77.45], [12.48, 77.14], [12.2958, 76.6394]] },
  { id: "chn-blr", name: "Chennai → Bengaluru", color: "#2878d1", points: [[13.0827, 80.2707], [12.75, 79.72], [12.42, 79.12], [12.68, 78.35], [12.9716, 77.5946]] },
  { id: "hyd-vij", name: "Hyderabad → Vijayawada", color: "#c48428", points: [[17.385, 78.4867], [17.12, 79.38], [16.82, 80.08], [16.5062, 80.648]] },
  { id: "mum-pun", name: "Mumbai → Pune", color: "#9d5a92", points: [[19.076, 72.8777], [18.96, 73.18], [18.79, 73.48], [18.5204, 73.8567]] },
  { id: "blr-hyd", name: "Bengaluru → Hyderabad", color: "#287c91", points: [[12.9716, 77.5946], [14.6819, 77.6006], [15.8281, 78.0373], [16.7375, 77.9842], [17.385, 78.4867]] }
];

function distanceBetween(start, end) {
  const radians = value => value * Math.PI / 180;
  const latitudeDelta = radians(end[0] - start[0]);
  const longitudeDelta = radians(end[1] - start[1]);
  const arc = Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(radians(start[0])) * Math.cos(radians(end[0])) * Math.sin(longitudeDelta / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(arc), Math.sqrt(1 - arc));
}

function routeDistance(points) {
  return points.slice(1).reduce((total, point, index) =>
    total + distanceBetween(points[index], point), 0
  );
}

const routeGraph = new Map();
for (const route of DEMO_ROUTES) {
  const [origin, destination] = route.name.split(" → ");
  const addEdge = (from, to, points) => {
    if (!routeGraph.has(from)) routeGraph.set(from, []);
    routeGraph.get(from).push({ destination: to, route, points, distance: routeDistance(points) });
  };
  addEdge(origin, destination, route.points);
  addEdge(destination, origin, [...route.points].reverse());
}

export function findDemoRoute(origin, destination) {
  return DEMO_ROUTES.find(route =>
    route.name === `${String(origin).trim()} → ${String(destination).trim()}`
  ) ?? null;
}

export function findShortestDemoRoute(origin, destination) {
  const start = String(origin).trim();
  const end = String(destination).trim();
  if (!routeGraph.has(start) || !routeGraph.has(end)) return null;
  if (start === end) return null;

  const distances = new Map([...routeGraph.keys()].map(city => [city, Infinity]));
  const previous = new Map();
  const unvisited = new Set(routeGraph.keys());
  distances.set(start, 0);

  while (unvisited.size) {
    let current = null;
    for (const city of unvisited) {
      if (current === null || distances.get(city) < distances.get(current)) current = city;
    }
    if (current === null || distances.get(current) === Infinity) break;
    if (current === end) break;
    unvisited.delete(current);

    for (const edge of routeGraph.get(current) || []) {
      if (!unvisited.has(edge.destination)) continue;
      const candidateDistance = distances.get(current) + edge.distance;
      if (candidateDistance < distances.get(edge.destination)) {
        distances.set(edge.destination, candidateDistance);
        previous.set(edge.destination, { city: current, edge });
      }
    }
  }

  if (!previous.has(end)) return null;
  const path = [];
  for (let city = end; city !== start;) {
    const step = previous.get(city);
    if (!step) return null;
    path.unshift(step.edge);
    city = step.city;
  }

  const points = [];
  for (const edge of path) {
    points.push(...(points.length ? edge.points.slice(1) : edge.points));
  }
  const routeIds = path.map(edge => edge.route.id);
  return {
    id: routeIds.length === 1 ? routeIds[0] : routeIds.join("-"),
    name: `${start} → ${end}`,
    color: path[0].route.color,
    points,
    distanceKm: distances.get(end)
  };
}

export function selectTrucksWithDistinctRoutes(fleet, random = Math.random) {
  return DEMO_ROUTES.map(route => {
    const trucksOnRoute = fleet.filter(truck => findDemoRoute(truck.origin, truck.destination)?.id === route.id);
    if (!trucksOnRoute.length) throw new Error(`No demo truck is assigned to ${route.name}`);
    return trucksOnRoute[Math.floor(random() * trucksOnRoute.length)];
  });
}

export function getRoutePosition(points, progress) {
  const distances = [0];
  for (let index = 1; index < points.length; index += 1) {
    distances.push(distances[index - 1] + distanceBetween(points[index - 1], points[index]));
  }

  const targetDistance = Math.max(0, Math.min(1, progress)) * distances[distances.length - 1];
  let segmentIndex = distances.findIndex((distance, index) => index > 0 && distance >= targetDistance) - 1;
  if (segmentIndex < 0) segmentIndex = points.length - 2;
  const segmentDistance = distances[segmentIndex + 1] - distances[segmentIndex];
  const segmentProgress = segmentDistance
    ? (targetDistance - distances[segmentIndex]) / segmentDistance
    : 0;
  const start = points[segmentIndex];
  const end = points[segmentIndex + 1];
  return [
    start[0] + (end[0] - start[0]) * segmentProgress,
    start[1] + (end[1] - start[1]) * segmentProgress
  ];
}
