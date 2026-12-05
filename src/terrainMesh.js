import * as THREE from 'three';
import {
  CHUNK_LEN,
  TERRAIN_HALF_W,
  GROUND_Y,
  getRiverCenterX,
  getRiverHalfWidth,
  getTerrainHeight,
  getTerrainColor
} from './terrain.js';

// ============================================================================
// terrainMesh.js — Builds one chunk of conforming heightfield ground ribbons
// (left & right of the river) + paper-core bank rims + stacked-paper skirts.
// Replaces the old flat page slab, so no coplanar layers remain (no flicker).
// ============================================================================

const EDGE_X = TERRAIN_HALF_W - 0.1; // 17.4 — just inside the 17.45 clip planes
const ROWS = 24;
const D_LIST = (() => {
  const arr = [];
  let d = 0;
  while (d < 6.6) { arr.push(d); d += 0.3; }
  while (d < 24) { arr.push(d); d += 0.7; }
  arr.push(24);
  return arr;
})();
const COLS = D_LIST.length;

const _col = new THREE.Color();

export function buildTerrainChunk(zMax, terrainMat, rimMat, onlySide = 0) {
  const group = new THREE.Group();
  const zMin = zMax - CHUNK_LEN;
  const e = 0.18;

  [-1, 1].filter((s) => !onlySide || s === onlySide).forEach((side) => {
    const vCount = (ROWS + 1) * COLS;
    const pos = new Float32Array(vCount * 3);
    const nor = new Float32Array(vCount * 3);
    const col = new Float32Array(vCount * 3);
    const uv = new Float32Array(vCount * 2);
    const edgeTop = new Float32Array(ROWS + 1);
    const edgeColor = new Float32Array((ROWS + 1) * 3);
    const rimX = new Float32Array(ROWS + 1);
    const rowZ = new Float32Array(ROWS + 1);
    let maxEdgeH = 0;

    for (let r = 0; r <= ROWS; r++) {
      const z = zMax - (r / ROWS) * CHUNK_LEN;
      rowZ[r] = z;
      const rc = getRiverCenterX(z);
      const hw = getRiverHalfWidth(z);
      const k = THREE.MathUtils.clamp(hw / 1.46, 0.55, 1.15);
      const d0 = 0.52 * k;
      let prevClamped = false;
      for (let c = 0; c < COLS; c++) {
        const vi = r * COLS + c;
        let x = rc + side * (hw + d0 + D_LIST[c]);
        const clamped = side < 0 ? x <= -EDGE_X : x >= EDGE_X;
        if (clamped) x = side * EDGE_X;
        if (c === 0) rimX[r] = x;

        if (clamped && prevClamped) {
          // Collapse duplicates beyond the folio margin (zero-area quads)
          const pi = vi - 1;
          pos[vi * 3] = pos[pi * 3]; pos[vi * 3 + 1] = pos[pi * 3 + 1]; pos[vi * 3 + 2] = pos[pi * 3 + 2];
          nor[vi * 3] = nor[pi * 3]; nor[vi * 3 + 1] = nor[pi * 3 + 1]; nor[vi * 3 + 2] = nor[pi * 3 + 2];
          col[vi * 3] = col[pi * 3]; col[vi * 3 + 1] = col[pi * 3 + 1]; col[vi * 3 + 2] = col[pi * 3 + 2];
          uv[vi * 2] = uv[pi * 2]; uv[vi * 2 + 1] = uv[pi * 2 + 1];
          continue;
        }
        prevClamped = clamped;

        const h = getTerrainHeight(x, z);
        let hx = 0;
        let hz = 0;
        if (h > 0.0005 || D_LIST[c] > 1.6) {
          hx = (getTerrainHeight(x + side * e, z) - h) / (side * e);
          hz = (getTerrainHeight(x, z - e) - h) / -e;
        }
        const inv = 1 / Math.sqrt(hx * hx + 1 + hz * hz);
        pos[vi * 3] = x;
        pos[vi * 3 + 1] = GROUND_Y + h;
        pos[vi * 3 + 2] = z;
        nor[vi * 3] = -hx * inv;
        nor[vi * 3 + 1] = inv;
        nor[vi * 3 + 2] = -hz * inv;
        getTerrainColor(x, z, h, Math.sqrt(hx * hx + hz * hz), _col);
        col[vi * 3] = _col.r;
        col[vi * 3 + 1] = _col.g;
        col[vi * 3 + 2] = _col.b;
        uv[vi * 2] = x * 0.05;
        uv[vi * 2 + 1] = -z * 0.05;

        if (clamped || c === COLS - 1) {
          edgeTop[r] = GROUND_Y + h;
          edgeColor[r * 3] = _col.r * 0.72;
          edgeColor[r * 3 + 1] = _col.g * 0.7;
          edgeColor[r * 3 + 2] = _col.b * 0.68;
          maxEdgeH = Math.max(maxEdgeH, h);
        }
      }
      // If the last column never clamped (should not happen), take final vertex
      if (edgeTop[r] === 0) {
        const vi = r * COLS + COLS - 1;
        edgeTop[r] = pos[vi * 3 + 1];
        edgeColor[r * 3] = col[vi * 3] * 0.72;
        edgeColor[r * 3 + 1] = col[vi * 3 + 1] * 0.7;
        edgeColor[r * 3 + 2] = col[vi * 3 + 2] * 0.68;
      }
    }

    const idx = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS - 1; c++) {
        const a = r * COLS + c;
        const b = a + 1;
        const c2 = a + COLS;
        const d = c2 + 1;
        if (side < 0) {
          idx.push(a, c2, b, b, c2, d);
        } else {
          idx.push(a, b, c2, b, d, c2);
        }
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, terrainMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    // Stacked-paper skirt at the folio margin (only where the land is raised)
    if (maxEdgeH > 0.02) {
      const sp = [];
      const sn = [];
      const sc = [];
      const su = [];
      const sIdx = [];
      for (let r = 0; r <= ROWS; r++) {
        const z = rowZ[r];
        const x = side * EDGE_X;
        sp.push(x, edgeTop[r], z, x, 0.0, z);
        sn.push(side, 0, 0, side, 0, 0);
        sc.push(edgeColor[r * 3], edgeColor[r * 3 + 1], edgeColor[r * 3 + 2]);
        sc.push(edgeColor[r * 3] * 0.82, edgeColor[r * 3 + 1] * 0.82, edgeColor[r * 3 + 2] * 0.82);
        su.push(z * 0.05, edgeTop[r] * 0.05, z * 0.05, 0);
        if (r < ROWS) {
          const t = r * 2;
          const b = t + 1;
          const t1 = t + 2;
          const b1 = t + 3;
          if (side < 0) sIdx.push(t, t1, b, t1, b1, b);
          else sIdx.push(t, b, t1, t1, b, b1);
        }
      }
      const sGeo = new THREE.BufferGeometry();
      sGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
      sGeo.setAttribute('normal', new THREE.Float32BufferAttribute(sn, 3));
      sGeo.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
      sGeo.setAttribute('uv', new THREE.Float32BufferAttribute(su, 2));
      sGeo.setIndex(sIdx);
      const skirt = new THREE.Mesh(sGeo, terrainMat);
      skirt.receiveShadow = true;
      group.add(skirt);
    }

    // Crisp paper-core rim wall stepping down into the river strata
    const rp = [];
    const rn = [];
    const ru = [];
    const rIdx = [];
    for (let r = 0; r <= ROWS; r++) {
      const z = rowZ[r];
      const x = rimX[r];
      rp.push(x, GROUND_Y, z, x, -0.016, z);
      rn.push(-side, 0, 0, -side, 0, 0);
      ru.push(z * 0.1, 1, z * 0.1, 0);
      if (r < ROWS) {
        const t = r * 2;
        const b = t + 1;
        const t1 = t + 2;
        const b1 = t + 3;
        if (side < 0) rIdx.push(t, b, t1, t1, b, b1);
        else rIdx.push(t, t1, b, t1, b1, b);
      }
    }
    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3));
    rGeo.setAttribute('normal', new THREE.Float32BufferAttribute(rn, 3));
    rGeo.setAttribute('uv', new THREE.Float32BufferAttribute(ru, 2));
    rGeo.setIndex(rIdx);
    const rim = new THREE.Mesh(rGeo, rimMat);
    rim.receiveShadow = true;
    group.add(rim);
  });

  return group;
}
