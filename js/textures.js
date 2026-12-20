(function () {
  window.ADV = window.ADV || {};

  function makeCanvas(size) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    return c;
  }

  function makeTex(canvas, repeatX = 1, repeatY = 1) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.needsUpdate = true;
    return tex;
  }

  // Load embedded base64 photorealistic JPEG into a Three.js Texture synchronously-safe!
  function loadPhotoTexture(dataUri, repeatX = 1, repeatY = 1, isSky = false) {
    const tex = new THREE.Texture();
    const img = new Image();
    img.onload = function () {
      tex.image = img;
      tex.needsUpdate = true;
    };
    img.src = dataUri;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = isSky ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = 8;
    return tex;
  }

  // Fallback procedural wood planks texture for man-made wooden boats/houses/furniture
  function buildWoodTex(baseHex = '#8f5d38', grainHex = '#523018', planks = true) {
    const c = makeCanvas(256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 200; i++) {
      const y = Math.random() * 256;
      ctx.strokeStyle = grainHex;
      ctx.globalAlpha = 0.14 + Math.random() * 0.22;
      ctx.lineWidth = 1 + Math.random() * 2.4;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(85, y + (Math.random() - 0.5) * 10, 170, y + (Math.random() - 0.5) * 10, 256, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (planks) {
      ctx.strokeStyle = 'rgba(28, 14, 4, 0.48)';
      ctx.lineWidth = 3;
      for (let py = 64; py < 256; py += 64) {
        ctx.beginPath();
        ctx.moveTo(0, py);
        ctx.lineTo(256, py);
        ctx.stroke();
      }
    }
    return makeTex(c, 1, 1);
  }

  // Alpha-cutout feathery pinnate palm frond texture for photorealistic beach palms!
  function buildPalmFrondTex() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 512);

    // Central stem
    ctx.strokeStyle = '#4c7a32';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(128, 505);
    ctx.lineTo(128, 16);
    ctx.stroke();

    // Pinnate leaflets fanning smoothly along the frond
    for (let i = 0; i < 26; i++) {
      const t = i / 25;
      const y = 485 - t * 455;
      const span = Math.sin(t * Math.PI) * 114 + 14;
      for (const side of [-1, 1]) {
        const grad = ctx.createLinearGradient(128, y, 128 + side * span, y - 34);
        grad.addColorStop(0, '#2e6b27');
        grad.addColorStop(0.6, '#4b9138');
        grad.addColorStop(1, '#71b34b');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(128, y + 4);
        ctx.quadraticCurveTo(128 + side * span * 0.55, y - 24, 128 + side * span, y - 36);
        ctx.quadraticCurveTo(128 + side * span * 0.5, y - 4, 128, y - 5);
        ctx.closePath();
        ctx.fill();
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  // Alpha-cutout botanical grass tuft cluster texture!
  function buildGrassTuftTex() {
    const c = makeCanvas(256);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 256);

    for (let i = 0; i < 28; i++) {
      const bx = 24 + (i / 27) * 208 + (Math.random() - 0.5) * 10;
      const h = 110 + Math.random() * 125;
      const bend = (Math.random() - 0.5) * 58;
      const grad = ctx.createLinearGradient(bx, 256, bx + bend, 256 - h);
      grad.addColorStop(0, '#2a5223');
      grad.addColorStop(0.5, '#4b8738');
      grad.addColorStop(1, '#82bd55');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(bx - 5, 256);
      ctx.quadraticCurveTo(bx + bend * 0.4, 256 - h * 0.55, bx + bend, 256 - h);
      ctx.quadraticCurveTo(bx + bend * 0.4 + 4, 256 - h * 0.55, bx + 5, 256);
      ctx.closePath();
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  // Photorealistic 360-degree Equirectangular Sky Dome with Sun Halo, Sunset & Night Stars!
  function createAtmosphericSky(scene) {
    const tex = getTextures();
    const skyGeo = new THREE.SphereGeometry(1080, 40, 28);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uSkyTex:      { value: tex.sky },
        uTime:        { value: 0 },
        uSunDir:      { value: new THREE.Vector3(0.4, 0.7, -0.3).normalize() },
        uSunColor:    { value: new THREE.Color(0xfff4c2) },
        uSunStrength: { value: 1.0 },
        uDayFactor:   { value: 1.0 },
        uSunsetFactor:{ value: 0.0 },
        uBiomeTint:   { value: new THREE.Color(0xffffff) },
        uBiomeAmt:    { value: 0.0 },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform sampler2D uSkyTex;
        uniform float uTime;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform float uSunStrength;
        uniform float uDayFactor;
        uniform float uSunsetFactor;
        uniform vec3 uBiomeTint;
        uniform float uBiomeAmt;
        varying vec3 vWorldPos;

        const float PI = 3.14159265359;

        void main() {
          vec3 dir = normalize(vWorldPos);
          // Equirectangular UV with subtle slow cloud drift
          float u = fract(atan(dir.z, dir.x) / (2.0 * PI) + 0.5 + uTime * 0.0012);
          float v = clamp(asin(clamp(dir.y, -1.0, 1.0)) / PI + 0.5, 0.01, 0.99);

          vec3 photoSky = texture2D(uSkyTex, vec2(u, v)).rgb;

          // Rich sunset warm atmospheric grade
          float horizonBand = exp(-abs(dir.y) * 5.2);
          vec3 sunsetGrade = mix(vec3(0.28, 0.36, 0.62), vec3(1.18, 0.62, 0.32), horizonBand);
          vec3 dayOrSunset = mix(photoSky, photoSky * sunsetGrade + vec3(0.26, 0.10, 0.02) * horizonBand, uSunsetFactor);

          // Deep realistic moonlit night sky
          vec3 nightSky = mix(vec3(0.06, 0.11, 0.22), vec3(0.02, 0.04, 0.11), clamp(dir.y * 1.4, 0.0, 1.0));
          vec3 col = mix(nightSky, dayOrSunset, uDayFactor);

          // Biome atmospheric tint (Monster's Forest dark purple mist / Mystic Forest teal glow)
          col = mix(col, mix(col, uBiomeTint, 0.55), uBiomeAmt * (0.35 + 0.65 * horizonBand));

          // Sun atmospheric scattering glow + realistic bright solar disc
          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          float mieHalo = pow(sunDot, 10.0) * 0.38 * uSunStrength;
          float innerGlow = pow(sunDot, 90.0) * 0.55 * uSunStrength;
          float disc = smoothstep(0.9972, 0.9990, sunDot) * 1.6 * uSunStrength;
          col += uSunColor * (mieHalo + innerGlow + disc);

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });

    const skyDome = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyDome);

    // Night Starfield Dome
    const starCount = 850;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(0.06 + Math.random() * 0.94);
      const r = 980;
      starPos[i * 3]     = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi);
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 2.3,
      transparent: true,
      opacity: 0,
      fog: false,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    return { skyDome, skyMat, stars, starMat };
  }

  let cache = null;
  function getTextures() {
    if (!cache) {
      const assets = window.ADV_PHOTO_ASSETS || {};
      cache = {
        sky: assets.sky ? loadPhotoTexture(assets.sky, 1, 1, true) : buildWoodTex('#6ec0eb', '#a3dbf7', false),
        grass: assets.grass ? loadPhotoTexture(assets.grass, 1, 1) : buildWoodTex('#5c9e47', '#3f732e', false),
        sand: assets.sand ? loadPhotoTexture(assets.sand, 1, 1) : buildWoodTex('#e2c88b', '#c7aa6c', false),
        rock: assets.rock ? loadPhotoTexture(assets.rock, 1, 1) : buildWoodTex('#8c9299', '#5a6066', false),
        stone: assets.rock ? loadPhotoTexture(assets.rock, 1, 1) : buildWoodTex('#8c9299', '#5a6066', false),
        bark: assets.bark ? loadPhotoTexture(assets.bark, 1, 2) : buildWoodTex('#5e3c23', '#382110', false),
        leaves: assets.foliage ? loadPhotoTexture(assets.foliage, 2, 2) : buildWoodTex('#2f6e35', '#1d4a22', false),
        foliage: assets.foliage ? loadPhotoTexture(assets.foliage, 1, 1) : buildWoodTex('#2f6e35', '#1d4a22', false),
        woodPlank: buildWoodTex('#9c6644', '#5c361a', true),
        woodDark: buildWoodTex('#6d4323', '#3b200c', true),
        palmFrond: buildPalmFrondTex(),
        grassTuft: buildGrassTuftTex(),
      };
    }
    return cache;
  }

  ADV.textures = {
    get: getTextures,
    createAtmosphericSky,
  };
})();
