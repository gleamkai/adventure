(function () {
  window.ADV = window.ADV || {};

  // Island polygon carefully traced from the user's hand-drawn map — expanded by ADV.WORLD_SCALE (1.45x -> 2.1x area!)
  const S = ADV.WORLD_SCALE || 1.45;
  const BASE_POLY = [
    [-24, -182],
    [-8, -162],
    [16, -148],
    [48, -144],
    [64, -118],
    [62, -78],
    [70, -34],
    [82, 8],
    [84, 42],
    [80, 76],
    [62, 112],
    [34, 138],
    [2, 152],
    [-34, 162],
    [-70, 174],
    [-104, 182],
    [-112, 168],
    [-92, 144],
    [-78, 108],
    [-78, 66],
    [-76, 36],
    [-64, 12],
    [-50, -10],
    [-68, -36],
    [-92, -64],
    [-86, -108],
    [-66, -150],
    [-40, -174],
  ];
  const ISLAND_POLY = BASE_POLY.map(([x, z]) => [x * S, z * S]);

  ADV.ISLAND_POLY = ISLAND_POLY;
  ADV.SEA_LEVEL = 0.0;
  ADV.LAKE_LEVEL = 2.05;
  ADV.LAKE_CENTER = { x: -26 * S, z: 80 * S, rx: 24 * S, rz: 22 * S };

  function hash2(x, z) {
    const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  function valueNoise(x, z) {
    const ix = Math.floor(x);
    const iz = Math.floor(z);
    const fx = x - ix;
    const fz = z - iz;
    const ux = fx * fx * (3 - 2 * fx);
    const uz = fz * fz * (3 - 2 * fz);
    const a = hash2(ix, iz);
    const b = hash2(ix + 1, iz);
    const c = hash2(ix, iz + 1);
    const d = hash2(ix + 1, iz + 1);
    return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
  }

  function fbm(x, z) {
    return (
      valueNoise(x * 0.025, z * 0.025) * 0.55 +
      valueNoise(x * 0.06, z * 0.06) * 0.30 +
      valueNoise(x * 0.14, z * 0.14) * 0.15
    );
  }

  function signedDistanceToIsland(x, z) {
    let inside = false;
    let minDistSq = Infinity;
    const n = ISLAND_POLY.length;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const xi = ISLAND_POLY[i][0], zi = ISLAND_POLY[i][1];
      const xj = ISLAND_POLY[j][0], zj = ISLAND_POLY[j][1];

      if (((zi > z) !== (zj > z)) &&
          (x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-9) + xi)) {
        inside = !inside;
      }

      const dx = xj - xi;
      const dz = zj - zi;
      const lenSq = dx * dx + dz * dz;
      let t = lenSq > 0 ? ((x - xi) * dx + (z - zi) * dz) / lenSq : 0;
      t = Math.max(0, Math.min(1, t));
      const px = xi + t * dx;
      const pz = zi + t * dz;
      const dSq = (x - px) * (x - px) + (z - pz) * (z - pz);
      if (dSq < minDistSq) minDistSq = dSq;
    }
    const dist = Math.sqrt(minDistSq);
    return inside ? dist : -dist;
  }

  function smoothstep(edge0, edge1, x) {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  }

  function lakeFactor(x, z) {
    const dx = (x - ADV.LAKE_CENTER.x) / ADV.LAKE_CENTER.rx;
    const dz = (z - ADV.LAKE_CENTER.z) / ADV.LAKE_CENTER.rz;
    const wob = (valueNoise(x * 0.07, z * 0.07) - 0.5) * 0.25;
    return Math.sqrt(dx * dx + dz * dz) + wob;
  }

  function getZoneAt(x, z) {
    const sdf = signedDistanceToIsland(x, z);
    if (sdf < -2) return 'beach';

    if (lakeFactor(x, z) < 0.96) return 'lake';
    const sx = x / S;
    const sz = z / S;
    if (sx < -48 && sz > -6 && sz < 96) return 'beach';
    if (sz > 106 || (sz > 94 && sx < -42)) return 'ore_zone';
    if (sz >= 46 && sx >= 2) return 'mystic_forest';
    if (sx >= 18 && sz >= -74 && sz < 6) return 'ruined_village';
    if (sz < -42 || (sz < 2 && sx < 18)) return 'monster_forest';
    if (sx >= -2 && sz >= 4 && sz < 48) return 'build_zone';
    if (sz >= 0 && sz < 56 && sx >= -50 && sx < -2) return 'village';
    if (sz >= 52 && sx < 2) return 'lake';
    return 'village';
  }

  function getHeight(x, z) {
    const sdf = signedDistanceToIsland(x, z);
    if (sdf <= -18) return -6.2;

    const coastT = smoothstep(-16, 22, sdf);
    let h = -5.8 + coastT * 9.0;

    const sx = x / S;
    const sz = z / S;
    const n = fbm(sx, sz);
    const inlandMask = smoothstep(3, 26, sdf);

    const beachMask = smoothstep(-40, -64, sx) * smoothstep(-10, 15, sz) * (1 - smoothstep(68, 94, sz));
    h = h * (1 - beachMask * 0.42) + 1.15 * (beachMask * 0.42);

    const buildFlat =
      smoothstep(-48, -32, sx) * (1 - smoothstep(42, 60, sx)) *
      smoothstep(-4, 10, sz) * (1 - smoothstep(40, 54, sz));

    const monsterMask = smoothstep(-28, -68, sz) * inlandMask;
    const monsterHill = monsterMask * (n * 8.5 + 1.4);

    const mysticMask = smoothstep(40, 66, sz) * smoothstep(-2, 22, sx) * inlandMask;
    const mysticHill = mysticMask * (n * 6.0 + 1.0);

    const oreMask = smoothstep(98, 126, sz) * inlandMask;
    const oreHill = oreMask * (n * 11.0 + 2.5);

    const ruinMask = smoothstep(14, 32, sx) * smoothstep(-74, -52, sz) * (1 - smoothstep(-2, 16, sz)) * inlandMask;
    const ruinHill = ruinMask * (n * 2.8 + 1.0);

    h += (n - 0.5) * 2.6 * inlandMask * (1 - buildFlat * 0.85);
    h += (monsterHill + mysticHill + oreHill + ruinHill) * (1 - buildFlat);

    if (buildFlat > 0.01) {
      h = h * (1 - buildFlat * 0.78) + 3.25 * (buildFlat * 0.78);
    }

    const lf = lakeFactor(x, z);
    if (lf < 1.28) {
      const basin = 1 - smoothstep(0.45, 1.25, lf);
      h = h * (1 - basin) + (ADV.LAKE_LEVEL - 2.6) * basin;
    }

    return h;
  }

  // Compute smooth photorealistic texture splat weights (sand, grass, rock) + biome tint
  function getBiomeSplat(x, z, h) {
    const sdf = signedDistanceToIsland(x, z);
    const lf = lakeFactor(x, z);
    const zone = getZoneAt(x, z);

    let sandW = 0;
    let grassW = 0;
    let rockW = 0;

    // Coastal & lakeside sandy beach transition
    const coastSand = 1 - smoothstep(1.2, 2.5, h);
    const shoreSand = 1 - smoothstep(3.0, 11.0, sdf);
    const lakeSand = (1 - smoothstep(0.95, 1.22, lf)) * (1 - smoothstep(ADV.LAKE_LEVEL + 0.2, ADV.LAKE_LEVEL + 1.1, h));

    sandW = Math.max(coastSand, shoreSand * 0.85, lakeSand);

    if (zone === 'beach') {
      sandW = Math.max(sandW, 0.88);
    } else if (zone === 'ore_zone') {
      rockW = 0.85 + smoothstep(6, 12, h) * 0.35;
      sandW *= 0.45;
    } else if (zone === 'ruined_village') {
      rockW = 0.42;
      grassW = 0.58;
    } else {
      grassW = 1.0 - sandW;
    }

    // High rocky ridges
    if (h > 8.8) {
      rockW += smoothstep(8.8, 12.5, h) * 0.7;
    }

    const sum = sandW + grassW + rockW + 1e-5;
    sandW /= sum;
    grassW /= sum;
    rockW /= sum;

    // Natural photo color grade per biome
    const tint = new THREE.Color(1.0, 1.0, 1.0);
    if (zone === 'monster_forest') {
      tint.setRGB(0.62, 0.64, 0.72); // moody deep shadow woods
    } else if (zone === 'mystic_forest') {
      tint.setRGB(0.72, 1.08, 1.02); // luminous emerald mist
    } else if (zone === 'ruined_village') {
      tint.setRGB(0.84, 0.84, 0.80); // weathered moss stone
    } else if (zone === 'build_zone') {
      tint.setRGB(1.06, 1.08, 0.95); // bright sunlit meadow
    } else if (zone === 'ore_zone') {
      tint.setRGB(0.92, 0.89, 0.86);
    }

    return { sandW, grassW, rockW, tint };
  }

  // Photorealistic Multi-Texture Biome-Splatting Terrain + Fresnel Reflection Ocean & Lake Shaders!
  function createTerrainMeshes(scene) {
    const tex = ADV.textures.get();
    const width = 500;
    const depth = 640;
    const segX = 200;
    const segZ = 250;

    const geom = new THREE.PlaneGeometry(width, depth, segX, segZ);
    geom.rotateX(-Math.PI / 2);

    const pos = geom.attributes.position;
    const weights = new Float32Array(pos.count * 3); // x: sand, y: grass, z: rock
    const tints = new Float32Array(pos.count * 3);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = getHeight(x, z);
      pos.setY(i, h);

      const sp = getBiomeSplat(x, z, h);
      weights[i * 3]     = sp.sandW;
      weights[i * 3 + 1] = sp.grassW;
      weights[i * 3 + 2] = sp.rockW;

      tints[i * 3]     = sp.tint.r;
      tints[i * 3 + 1] = sp.tint.g;
      tints[i * 3 + 2] = sp.tint.b;
    }

    geom.setAttribute('aWeight', new THREE.BufferAttribute(weights, 3));
    geom.setAttribute('aTint', new THREE.BufferAttribute(tints, 3));
    geom.computeVertexNormals();

    // Custom Photorealistic Terrain Shader (blends real photo Sand + Grass + Cliff Rock with dual-scale detail!)
    const terrainUniforms = {
      uSandTex:   { value: tex.sand },
      uGrassTex:  { value: tex.grass },
      uRockTex:   { value: tex.rock },
      uSunDir:    { value: new THREE.Vector3(0.45, 0.78, 0.32).normalize() },
      uSunColor:  { value: new THREE.Color(0xfff4d6) },
      uSunInt:    { value: 1.12 },
      uAmbSky:    { value: new THREE.Color(0x9bd2f2) },
      uAmbGround: { value: new THREE.Color(0x4a4236) },
      uFogColor:  { value: new THREE.Color(0xcceaff) },
      uFogDensity:{ value: 0.0025 },
    };

    const terrainMat = new THREE.ShaderMaterial({
      uniforms: terrainUniforms,
      vertexShader: `
        attribute vec3 aWeight;
        attribute vec3 aTint;
        varying vec3 vWorldPos;
        varying vec3 vNormal;
        varying vec3 vWeight;
        varying vec3 vTint;

        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vNormal = normalize(mat3(modelMatrix) * normal);
          vWeight = aWeight;
          vTint = aTint;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform sampler2D uSandTex;
        uniform sampler2D uGrassTex;
        uniform sampler2D uRockTex;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform float uSunInt;
        uniform vec3 uAmbSky;
        uniform vec3 uAmbGround;
        uniform vec3 uFogColor;
        uniform float uFogDensity;

        varying vec3 vWorldPos;
        varying vec3 vNormal;
        varying vec3 vWeight;
        varying vec3 vTint;

        // Dual-scale sampling eliminates visible texture tiling across large vistas!
        vec3 sampleDual(sampler2D t, vec2 p, float scaleNear, float scaleFar) {
          vec3 nearC = texture2D(t, p * scaleNear).rgb;
          vec3 farC  = texture2D(t, p * scaleFar + vec2(0.37, 0.61)).rgb;
          return mix(nearC, farC, 0.36);
        }

        void main() {
          vec2 wp = vWorldPos.xz;
          vec3 N = normalize(vNormal);

          vec3 sandCol  = sampleDual(uSandTex,  wp, 0.14, 0.032);
          vec3 grassCol = sampleDual(uGrassTex, wp, 0.13, 0.028);
          vec3 rockCol  = sampleDual(uRockTex,  wp, 0.11, 0.026);

          // Automatic slope cliff rock exposure on steeper terrain
          float slopeRock = smoothstep(0.76, 0.56, N.y);
          vec3 w = vWeight;
          w.z += slopeRock * 1.4;
          w = w / (w.x + w.y + w.z + 0.0001);

          vec3 albedo = sandCol * w.x + grassCol * w.y + rockCol * w.z;
          albedo *= vTint;

          // Realistic wet sand darkening right near ocean shoreline!
          float wetBand = 1.0 - smoothstep(-0.2, 0.65, vWorldPos.y);
          albedo *= mix(1.0, 0.68, wetBand * w.x);

          // Micro surface relief contrast from texture luminance
          float microLum = dot(albedo, vec3(0.299, 0.587, 0.114));
          vec3 sunDir = normalize(uSunDir);
          float ndl = max(dot(N, sunDir), 0.0);
          float wrappedDiffuse = max(dot(N, sunDir) * 0.72 + 0.28, 0.0);

          // Soft Hemisphere sky-to-ground ambient bounce
          vec3 ambient = mix(uAmbGround, uAmbSky, N.y * 0.5 + 0.5) * 0.68;
          vec3 direct = uSunColor * (ndl * 0.85 + wrappedDiffuse * 0.25) * uSunInt;

          // Subtle wet shore specular sheen
          vec3 V = normalize(cameraPosition - vWorldPos);
          vec3 H = normalize(sunDir + V);
          float wetSpec = pow(max(dot(N, H), 0.0), 42.0) * wetBand * w.x * 0.45 * uSunInt;

          vec3 lit = albedo * (ambient + direct) * (0.86 + microLum * 0.28) + uSunColor * wetSpec;

          // Realistic aerial perspective distance haze
          float dist = length(cameraPosition - vWorldPos);
          float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 1.65));
          vec3 finalCol = mix(lit, uFogColor, clamp(fogFactor, 0.0, 0.94));

          gl_FragColor = vec4(finalCol, 1.0);
        }
      `,
    });

    const terrainMesh = new THREE.Mesh(geom, terrainMat);
    terrainMesh.receiveShadow = true;
    terrainMesh.name = 'terrain';
    scene.add(terrainMesh);

    // Photorealistic GLSL Ocean Water Shader (Multi-wave normals + Real Sky Fresnel Reflection + Sun Glitter!)
    const oceanUniforms = {
      uTime:      { value: 0 },
      uSkyTex:    { value: tex.sky },
      uSunDir:    { value: new THREE.Vector3(0.45, 0.78, 0.32).normalize() },
      uSunColor:  { value: new THREE.Color(0xfff4d6) },
      uSunInt:    { value: 1.15 },
      uDayFactor: { value: 1.0 },
      uDeepColor: { value: new THREE.Color(0x063554) },
      uShallowCol:{ value: new THREE.Color(0x168ea8) },
      uFogColor:  { value: new THREE.Color(0xcceaff) },
      uFogDensity:{ value: 0.0024 },
    };

    const waterVertex = `
      uniform float uTime;
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        // Gentle real 3D ocean swell
        float w1 = sin(wp.x * 0.07 + uTime * 1.35) * cos(wp.z * 0.055 + uTime * 1.05) * 0.16;
        float w2 = sin((wp.x + wp.z) * 0.14 - uTime * 1.9) * 0.06;
        wp.y += w1 + w2;
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `;

    const waterFragment = `
      uniform float uTime;
      uniform sampler2D uSkyTex;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uSunInt;
      uniform float uDayFactor;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowCol;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying vec3 vWorldPos;

      const float PI = 3.14159265359;

      // Analytical multi-octave ocean ripple normal
      vec3 waveNormal(vec2 p, float t) {
        float dx = 0.0;
        float dz = 0.0;

        float a1 = p.x * 0.32 + p.y * 0.18 + t * 1.6;
        dx += cos(a1) * 0.32 * 0.07;
        dz += cos(a1) * 0.18 * 0.07;

        float a2 = p.x * -0.24 + p.y * 0.41 + t * 2.1;
        dx += cos(a2) * -0.24 * 0.055;
        dz += cos(a2) * 0.41 * 0.055;

        float a3 = p.x * 0.85 - p.y * 0.62 - t * 2.9;
        dx += cos(a3) * 0.85 * 0.022;
        dz += cos(a3) * -0.62 * 0.022;

        float a4 = p.x * 1.7 + p.y * 1.45 + t * 3.8;
        dx += cos(a4) * 1.7 * 0.008;
        dz += cos(a4) * 1.45 * 0.008;

        return normalize(vec3(-dx, 1.0, -dz));
      }

      void main() {
        vec3 N = waveNormal(vWorldPos.xz, uTime);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 R = reflect(-V, N);
        R.y = abs(R.y) + 0.04;
        R = normalize(R);

        // Reflect the real photorealistic 360 sky panorama!
        float u = fract(atan(R.z, R.x) / (2.0 * PI) + 0.5 + uTime * 0.0012);
        float v = clamp(asin(clamp(R.y, -1.0, 1.0)) / PI + 0.5, 0.02, 0.98);
        vec3 skyRefl = texture2D(uSkyTex, vec2(u, v)).rgb * mix(0.22, 1.05, uDayFactor);

        // Fresnel grazing-angle water reflection
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.6);
        fresnel = clamp(0.08 + fresnel * 0.88, 0.0, 0.95);

        float dist = length(cameraPosition - vWorldPos);
        vec3 waterBase = mix(uShallowCol, uDeepColor, clamp(dist / 240.0, 0.0, 1.0)) * mix(0.28, 1.0, uDayFactor);
        vec3 col = mix(waterBase, skyRefl, fresnel);

        // Crisp glittering sun reflection path on wave crests
        vec3 sunDir = normalize(uSunDir);
        vec3 H = normalize(sunDir + V);
        float specTight = pow(max(dot(N, H), 0.0), 220.0) * 2.2 * uSunInt;
        float specBroad = pow(max(dot(N, H), 0.0), 28.0) * 0.28 * uSunInt;
        col += uSunColor * (specTight + specBroad);

        // Smooth distance horizon haze blend
        float fogF = 1.0 - exp(-pow(dist * uFogDensity, 1.5));
        col = mix(col, uFogColor, clamp(fogF, 0.0, 0.96));

        gl_FragColor = vec4(col, 0.92);
      }
    `;

    const oceanGeom = new THREE.PlaneGeometry(2600, 2600, 96, 96);
    oceanGeom.rotateX(-Math.PI / 2);
    const oceanMat = new THREE.ShaderMaterial({
      uniforms: oceanUniforms,
      vertexShader: waterVertex,
      fragmentShader: waterFragment,
      transparent: true,
    });
    const oceanMesh = new THREE.Mesh(oceanGeom, oceanMat);
    oceanMesh.position.y = ADV.SEA_LEVEL;
    scene.add(oceanMesh);

    // Animated Shoreline White Surf Foam Ring around the Island!
    const foamPts = [];
    for (let i = 0; i < ISLAND_POLY.length; i++) {
      const a = ISLAND_POLY[i];
      const b = ISLAND_POLY[(i + 1) % ISLAND_POLY.length];
      for (let s = 0; s < 5; s++) {
        const t = s / 5;
        foamPts.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * t, ADV.SEA_LEVEL + 0.08, a[1] + (b[1] - a[1]) * t));
      }
    }
    const foamCurve = new THREE.CatmullRomCurve3(foamPts, true);
    const foamTube = new THREE.TubeGeometry(foamCurve, 200, 1.65, 5, true);
    foamTube.scale(1, 0.06, 1);
    const foamMat = new THREE.MeshBasicMaterial({
      color: 0xf0fbff,
      transparent: true,
      opacity: 0.45,
    });
    const foamMesh = new THREE.Mesh(foamTube, foamMat);
    foamMesh.position.y = ADV.SEA_LEVEL + 0.05;
    scene.add(foamMesh);

    // Photorealistic Lake Water Plane ("호수") sharing Fresnel Sky Reflection!
    const lakeUniforms = THREE.UniformsUtils.clone(oceanUniforms);
    lakeUniforms.uSkyTex.value = tex.sky;
    lakeUniforms.uDeepColor.value = new THREE.Color(0x0c6b82);
    lakeUniforms.uShallowCol.value = new THREE.Color(0x28b8cc);
    lakeUniforms.uFogDensity.value = 0.0036;

    const lakeGeom = new THREE.CircleGeometry(30 * S, 48);
    lakeGeom.rotateX(-Math.PI / 2);
    const lakeMat = new THREE.ShaderMaterial({
      uniforms: lakeUniforms,
      vertexShader: waterVertex,
      fragmentShader: waterFragment,
      transparent: true,
    });
    const lakeMesh = new THREE.Mesh(lakeGeom, lakeMat);
    lakeMesh.position.set(ADV.LAKE_CENTER.x, ADV.LAKE_LEVEL, ADV.LAKE_CENTER.z);
    scene.add(lakeMesh);

    // Sculpted Distant Hazy Archipelago Mountain Silhouettes on the Ocean Horizon!
    const distMat = new THREE.MeshStandardMaterial({
      color: 0x5c7c87,
      roughness: 0.96,
      metalness: 0.0,
    });
    const horizonRanges = [
      { x: -620, z: -420, s: 1.25 },
      { x: 580,  z: -480, s: 1.45 },
      { x: 640,  z: 300,  s: 1.15 },
      { x: -590, z: 420,  s: 1.3 },
      { x: 65,   z: -680, s: 1.55 },
      { x: -180, z: 660,  s: 1.35 },
    ];
    for (const hr of horizonRanges) {
      const ridge = new THREE.Group();
      for (let p = -1; p <= 1; p++) {
        const peakGeo = new THREE.IcosahedronGeometry(1, 2);
        const pp = peakGeo.attributes.position;
        for (let i = 0; i < pp.count; i++) {
          const vx = pp.getX(i), vy = pp.getY(i), vz = pp.getZ(i);
          const n = valueNoise(vx * 3 + p * 7, vz * 3 + hr.x) * 0.35;
          pp.setXYZ(i, vx * (1 + n), Math.max(-0.2, vy * (1.0 + n * 0.8)), vz * (1 + n));
        }
        peakGeo.computeVertexNormals();
        const peak = new THREE.Mesh(peakGeo, distMat);
        peak.scale.set((58 - Math.abs(p) * 16) * hr.s, (38 - Math.abs(p) * 12) * hr.s, (46 - Math.abs(p) * 10) * hr.s);
        peak.position.set(p * 42 * hr.s, -3, p * 14 * hr.s);
        ridge.add(peak);
      }
      ridge.position.set(hr.x, 0, hr.z);
      scene.add(ridge);
    }

    return { terrainMesh, oceanMesh, lakeMesh, foamMesh, terrainUniforms, oceanUniforms, lakeUniforms };
  }

  ADV.terrain = {
    signedDistanceToIsland,
    lakeFactor,
    getZoneAt,
    getHeight,
    createTerrainMeshes,
    valueNoise,
  };
})();
