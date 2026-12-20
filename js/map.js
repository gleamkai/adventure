(function () {
  window.ADV = window.ADV || {};

  // World bounds mapped to 2D canvas (Expanded 1.45x island!)
  const S = ADV.WORLD_SCALE || 1.45;
  const MAP_MIN_X = -132 * S;
  const MAP_MAX_X = 104 * S;
  const MAP_MIN_Z = -196 * S;
  const MAP_MAX_Z = 196 * S;

  function worldToCanvas(x, z, w, h) {
    const u = (x - MAP_MIN_X) / (MAP_MAX_X - MAP_MIN_X);
    const v = (z - MAP_MIN_Z) / (MAP_MAX_Z - MAP_MIN_Z);
    return { x: u * w, y: v * h };
  }

  // Pre-render the base illustrated island terrain once onto an offscreen canvas!
  function buildIslandBaseCanvas(w, h) {
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const ctx = off.getContext('2d');

    // Deep & shallow ocean background
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#134e6f');
    bg.addColorStop(1, '#1a6b8f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Pixel-sampled biome painting inside the exact island silhouette!
    const step = 2;
    for (let py = 0; py < h; py += step) {
      for (let px = 0; px < w; px += step) {
        const wx = MAP_MIN_X + (px / w) * (MAP_MAX_X - MAP_MIN_X);
        const wz = MAP_MIN_Z + (py / h) * (MAP_MAX_Z - MAP_MIN_Z);
        const sdf = ADV.terrain.signedDistanceToIsland(wx, wz);

        if (sdf < -6) continue;
        if (sdf < 0) {
          // Shallow turquoise coastal halo
          ctx.fillStyle = '#2d93b5';
          ctx.fillRect(px, py, step, step);
          continue;
        }

        const zoneId = ADV.terrain.getZoneAt(wx, wz);
        const zObj = ADV.ZONES[zoneId];
        ctx.fillStyle = zObj ? zObj.mapColor : '#7ec87e';
        ctx.fillRect(px, py, step, step);
      }
    }

    // Crisp hand-drawn style coastline outline
    ctx.beginPath();
    ADV.ISLAND_POLY.forEach(([wx, wz], idx) => {
      const p = worldToCanvas(wx, wz, w, h);
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    ctx.strokeStyle = '#3d2c1e';
    ctx.lineWidth = w > 300 ? 2.6 : 1.5;
    ctx.stroke();

    // Decorative subtle wave lines on the ocean
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 16; i++) {
      const rx = ((i * 73) % (w - 30)) + 15;
      const ry = ((i * 119) % (h - 20)) + 10;
      const wx = MAP_MIN_X + (rx / w) * (MAP_MAX_X - MAP_MIN_X);
      const wz = MAP_MIN_Z + (ry / h) * (MAP_MAX_Z - MAP_MIN_Z);
      if (ADV.terrain.signedDistanceToIsland(wx, wz) < -12) {
        ctx.beginPath();
        ctx.arc(rx, ry, 8, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      }
    }

    return off;
  }

  class MapRenderer {
    constructor() {
      this.miniCanvas = document.getElementById('minimap-canvas');
      this.miniCtx = this.miniCanvas.getContext('2d');
      this.fullCanvas = document.getElementById('fullmap-canvas');
      this.fullCtx = this.fullCanvas.getContext('2d');

      this.miniBase = buildIslandBaseCanvas(this.miniCanvas.width, this.miniCanvas.height);
      this.fullBase = buildIslandBaseCanvas(this.fullCanvas.width, this.fullCanvas.height);
    }

    _drawMap(ctx, base, w, h, state, isFull) {
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(base, 0, 0);

      // Draw Zone Labels matching the user's paper map!
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (const zId of Object.keys(ADV.ZONES)) {
        const z = ADV.ZONES[zId];
        const p = worldToCanvas(z.center.x, z.center.z, w, h);
        const discovered = !!state.discovered[zId];

        if (isFull) {
          ctx.font = 'bold 14px "Malgun Gothic", sans-serif';
          const text = z.shortName;
          const tw = ctx.measureText(text).width;
          ctx.fillStyle = discovered ? 'rgba(14, 24, 38, 0.72)' : 'rgba(14, 24, 38, 0.45)';
          ctx.fillRect(p.x - tw / 2 - 6, p.y - 11, tw + 12, 22);
          ctx.fillStyle = discovered ? '#fff8de' : '#c8d6e5';
          ctx.fillText(text, p.x, p.y);
        } else {
          ctx.font = 'bold 8.5px "Malgun Gothic", sans-serif';
          ctx.fillStyle = 'rgba(0,0,0,0.65)';
          ctx.fillText(z.shortName, p.x + 1, p.y + 1);
          ctx.fillStyle = '#fff9e6';
          ctx.fillText(z.shortName, p.x, p.y);
        }
      }

      // Draw Broken Boat Start Marker
      const boatP = worldToCanvas(-66 * S, 36 * S, w, h);
      ctx.font = isFull ? '18px sans-serif' : '11px sans-serif';
      ctx.fillText('⛵', boatP.x - (isFull ? 10 : 4), boatP.y);

      // Draw Placed House Flag ("집 깃발")
      if (state.homeFlag) {
        const hp = worldToCanvas(state.homeFlag.x, state.homeFlag.z, w, h);
        ctx.font = isFull ? '20px sans-serif' : '12px sans-serif';
        ctx.fillText('🚩', hp.x, hp.y);
      }

      // Draw all 4 Regional Bosses & Mysterious Deer on Full Island Map!
      if (isFull) {
        ctx.font = '18px sans-serif';
        const bossPts = [
          { x: -10 * S,  z: -146 * S, icon: '👑' },
          { x: -60 * S,  z: 160 * S,  icon: '🗿' },
          { x: 58 * S,   z: -48 * S,  icon: '👻' },
          { x: 64 * S,   z: 112 * S,  icon: '🐉' },
          { x: -115 * S, z: 118 * S,  icon: '🐙' },
          { x: 122 * S,  z: -12 * S,  icon: '🐋' },
        ];
        for (const b of bossPts) {
          const bp = worldToCanvas(b.x, b.z, w, h);
          ctx.fillText(b.icon, bp.x, bp.y - 12);
        }

        const dp = worldToCanvas(42 * S, 88 * S, w, h);
        ctx.font = '18px sans-serif';
        ctx.fillText('🦌', dp.x + 14, dp.y + 18);
      }

      // Draw Connected Multiplayer Friends on Minimap & Full Map!
      if (Array.isArray(state.remotePlayers)) {
        for (const rp of state.remotePlayers) {
          const fp = worldToCanvas(rp.x, rp.z, w, h);
          ctx.beginPath();
          ctx.arc(fp.x, fp.y, isFull ? 6.5 : 4.2, 0, Math.PI * 2);
          ctx.fillStyle = rp.color || '#72efdd';
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = isFull ? 2 : 1.2;
          ctx.stroke();
          if (isFull) {
            ctx.font = 'bold 12px "Malgun Gothic", sans-serif';
            ctx.fillStyle = '#fff9e6';
            ctx.fillText(rp.name, fp.x, fp.y - 11);
          }
        }
      }

      // Draw Player Position & Facing Arrow
      const pp = worldToCanvas(state.playerPos.x, state.playerPos.z, w, h);
      ctx.save();
      ctx.translate(pp.x, pp.y);
      // Camera yaw: 0 faces -Z (up on map), +yaw turns left (-X)
      ctx.rotate(-state.playerYaw);

      ctx.beginPath();
      const sz = isFull ? 10 : 6;
      ctx.moveTo(0, -sz * 1.3);
      ctx.lineTo(sz * 0.85, sz * 0.9);
      ctx.lineTo(0, sz * 0.45);
      ctx.lineTo(-sz * 0.85, sz * 0.9);
      ctx.closePath();
      ctx.fillStyle = '#ff3b30';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = isFull ? 2 : 1.3;
      ctx.stroke();
      ctx.restore();

      // Compass N indicator on Full Map
      if (isFull) {
        ctx.fillStyle = 'rgba(15, 25, 40, 0.78)';
        ctx.beginPath();
        ctx.arc(w - 36, 36, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#ffd166';
        ctx.font = 'bold 16px sans-serif';
        ctx.fillText('N', w - 36, 37);
      }
    }

    renderMinimap(state) {
      this._drawMap(this.miniCtx, this.miniBase, this.miniCanvas.width, this.miniCanvas.height, state, false);
    }

    renderFullMap(state) {
      this._drawMap(this.fullCtx, this.fullBase, this.fullCanvas.width, this.fullCanvas.height, state, true);
    }
  }

  ADV.MapRenderer = MapRenderer;
})();
