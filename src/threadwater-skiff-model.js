import * as T from "three";
import { solid } from "./models.js";
import { V } from "./geo.js";
import { bellPattern, sailState } from "./threadwater-skiff.js";

export function mountThreadwaterSkiff(g, recipe, answer = null) {
  const oak = 0x74503a, iron = 0x26354b, brass = 0xc58545, canvas = 0xefe1b7;
  const box = (g, c, x, y, z, a, b, d) => solid(g, new T.BoxGeometry(a, b, d), c, x, y, z);
  const tube = (g, c, x, y, z, r, h, r2 = r) => solid(g, new T.CylinderGeometry(r, r2, h, 12), c, x, y, z);
  const ball = (g, c, x, y, z, a, b = a, d = a) => {
    const m = solid(g, new T.SphereGeometry(1, 16, 10), c, x, y, z);
    m.scale.set(a, b, d); m.material.flatShading = false;
    return m;
  };
  const [length, depth, beam] = recipe.hull;
  const section = (k, side, height) => {
    const x = (k * 2 - 1) * length;
    const taper = Math.sin(Math.PI * k) ** .69;
    return V(x, .08 + height * depth + .29 * (2*k-1)**4,
      side * beam * taper * (.52 + .48 * height));
  };
  // A narrow keel opens into the upper planks; the two pointed ends turn
  // up together. Derive planks, ribs and gunwales from the same sections.
  for (const side of [-1, 1]) {
    for (let row = 0; row < 5; row++) {
      const face = [], ids = [];
      for (let k = 0; k <= 20; k++) {
        face.push(...section(k/20,side,row/5).toArray(),
          ...section(k/20,side,(row+1)/5).toArray());
        if (k < 20) {
          const i = 2*k;
          ids.push(i,i+2,i+1,i+1,i+2,i+3);
        }
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(face,3));
      geo.setIndex(ids); geo.computeVertexNormals();
      const board = solid(g,geo,[0x523729,0x775339,0x674330,0x80593d,0x604330][row]);
      board.material.side = T.DoubleSide;
      const seam = new T.BufferGeometry().setFromPoints(Array.from({length:21},(_,i) =>
        section(i/20,side,row/5).add(V(0,0,side*.008))));
      g.add(new T.Line(seam,new T.LineBasicMaterial({color:0x3c2821})));
    }
    const rail = new T.CatmullRomCurve3(Array.from({length:13},(_,i) => section(i/12,side,1.05)));
    solid(g,new T.TubeGeometry(rail,24,.035,6,false),oak);
  }
  for (const x of [-1.16, -.45, .6, 1.22]) {
    const half = section((x/length+1)/2,1,.75).z;
    box(g,oak,x,.45,0,.21,.075,half*2);
  }
  box(g, iron, 0, .22, 0, 3.26, .085, .11);
  for (const x of [-.89, .92]) {
    box(g, 0x594633, x, .075, 0, .24, .15, 1.68);
    for (const side of [-1, 1])
      box(g, 0x756547, x, .15, side * .57, .22, .13, .24).rotation.x = -side * .30;
  }
  const coil = new T.CatmullRomCurve3(Array.from({length:42}, (_, i) => {
    const a = i*.49, r = .06 + .0018*i;
    return V(-1.25 + r*Math.cos(a), .535 + .00042*i, r*Math.sin(a));
  }));
  solid(g, new T.TubeGeometry(coil, 42, .013, 5, false), 0xb8a57b);
  tube(g, oak, 0, 1.98, 0, .062, recipe.mast);
  tube(g, brass, -.23, 2.32, .04, .105, .19, .18);
  const clapper = ball(g, iron, -.23, 2.18, .04, .041);
  const stay = new T.LineBasicMaterial({color:0xbca480});
  for (const x of [-length, length]) {
    const line = new T.BufferGeometry().setFromPoints([V(x,.42,0), V(0,3.52,0)]);
    g.add(new T.Line(line,stay));
  }
  const cloth = new T.Group();
  g.add(cloth);
  const shape = new T.Shape();
  shape.moveTo(0, -.9);
  shape.lineTo(1.52, -.88);
  shape.quadraticCurveTo(1.04, .1, .12, .94);
  shape.lineTo(0, -.9);
  const sail = solid(cloth, new T.ShapeGeometry(shape), canvas, 0, 0, 0);
  sail.material.side = T.DoubleSide;
  sail.material.roughness = 0.96;
  const chart = new T.Group();
  cloth.add(chart);
  const ink = new T.LineBasicMaterial({color: 0x1b5360, transparent: true});
  for (const side of [-1, 1]) {
    const line = new T.BufferGeometry().setFromPoints(
      recipe.chart.map(([x, y]) => V(.47 + x * .27, y * .95 - .64, side * .012)),
    );
    chart.add(new T.Line(line, ink));
    for (const [x, y] of recipe.chart) {
      const a = .47 + x * .27, b = y * .95 - .64;
      const ticks = new T.BufferGeometry().setFromPoints([
        V(a - .066, b, side * .012), V(a + .066, b, side * .012),
      ]);
      chart.add(new T.Line(ticks, ink));
    }
  }
  const wet = new T.Color(0x52605e), dry = new T.Color(0xd6c398);
  return {
    recipe,
    refresh(t, state) {
      const appearance = sailState(recipe, t, state, answer);
      cloth.visible = answer !== 1;
      const pulled = appearance.raised ? Math.min(1, appearance.dry * 3.7) : 0;
      const eased = pulled * pulled * (3 - 2 * pulled);
      cloth.position.y = .73 + 1.61 * eased;
      cloth.scale.set(1, .26 + .74 * eased, 1);
      cloth.rotation.y = appearance.raised ? .14 * Math.sin(t * 1.7) : 0;
      sail.material.color.copy(wet).lerp(dry, appearance.dry);
      chart.visible = appearance.dry > .62;
      ink.opacity = Math.max(0, (appearance.dry - .62) / .38);
      const phase = t % recipe.bellCycle;
      const stroke = phase - (bellPattern.findLast(gap => gap <= phase) ?? 0);
      clapper.position.z = .04 + (stroke < .21 ? .07 * Math.sin(stroke * 23) * (1 - stroke/.21) : 0);
    },
  };
}
