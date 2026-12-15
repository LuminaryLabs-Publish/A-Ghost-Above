// Velocity components in a parallel-transported east, forward, up frame.
export function drift(
  prev,
  pitch,
  roll,
  thrust,
  strafe,
  lift,
  rate,
  dt,
  drag,
  brake,
) {
  const c = Math.cos(roll),
    s = Math.sin(roll),
    h = strafe * c - lift * s,
    v = lift * c + strafe * s;
  const a = Math.max(1, Math.hypot(thrust, strafe, lift));
  const demand = [
    h,
    Math.cos(pitch) * thrust - Math.sin(pitch) * v,
    Math.sin(pitch) * thrust + Math.cos(pitch) * v,
  ];
  return demand.map((d, i) => {
    const goal = brake ? 0 : (d * rate) / a;
    const blend = 1 - Math.exp(-dt * (brake ? 14 : 3 + drag));
    return prev[i] + (goal - prev[i]) * blend;
  });
}
export function cruise(route, dt, x, y, boost, brake) {
  if (route.paused) return;
  const rate = brake ? 0 : boost ? 2.6 : 1;
  route.speed += (rate - route.speed) * (1 - Math.exp(-dt * 5));
  route.t = Math.min(
    1,
    route.t + (dt * route.speed) / (3 + route.length * 0.06),
  );
  for (const [axis, input] of [
    ["x", x],
    ["y", y],
  ]) {
    route[axis] =
      Math.max(-1, Math.min(1, route[axis] + input * dt)) * Math.exp(-dt * 0.4);
  }
}

export function freeStep(
  state,
  dt,
  yaw,
  pitch,
  throttle,
  lateral,
  lift,
  boost,
  stop,
) {
  if (state.paused) return;
  state.yaw += yaw;
  state.pitch = Math.max(-1.565, Math.min(1.565, state.pitch + pitch));
  const desired = stop ? 0 : throttle * (boost ? 5 : 0.42);
  state.velocity +=
    (desired - state.velocity) * (1 - Math.exp(-dt * (stop ? 16 : 3)));
  const sn = Math.sin(state.yaw),
    cs = Math.cos(state.yaw),
    co = Math.cos(state.pitch);
  state.pos[0] += dt * (sn * co * state.velocity + cs * lateral * 0.25);
  state.pos[1] += dt * (Math.sin(state.pitch) * state.velocity + lift * 0.25);
  state.pos[2] += dt * (-cs * co * state.velocity + sn * lateral * 0.25);
}
// Nearest star to a swept segment, including densely packed galactic nuclei.
export function nearest(xyz, start, end) {
  const [x, y, z] = start,
    a = end[0] - x,
    b = end[1] - y,
    c = end[2] - z,
    length = a * a + b * b + c * c;
  let star = 0,
    best = Infinity;
  for (let i = 0; i < xyz.length; i += 3) {
    const dx = xyz[i] - x,
      dy = xyz[i + 1] - y,
      dz = xyz[i + 2] - z;
    const t = length
      ? Math.max(0, Math.min(1, (dx * a + dy * b + dz * c) / length))
      : 0;
    const score = (dx - a * t) ** 2 + (dy - b * t) ** 2 + (dz - c * t) ** 2;
    if (score < best) {
      best = score;
      star = i / 3;
    }
  }
  return { star, distance: Math.sqrt(best) };
}
