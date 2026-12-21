(function () {
  window.ADV = window.ADV || {};

  const ROOM_PREFIX = 'adv3d-island-';
  const AVATAR_COLORS = [0x4cc9f0, 0xf72585, 0x80ed99, 0xffbe0b, 0x9b5de5, 0xff6b6b];

  function createNameTagSprite(text) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 80;
    const tex = new THREE.CanvasTexture(canvas);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
    sprite.scale.set(2.4, 0.75, 1);
    sprite.userData = { canvas, tex, lastKey: '' };
    updateNameTagSprite(sprite, text, 1);
    return sprite;
  }

  function updateNameTagSprite(sprite, text, hpRatio = 1) {
    const clamped = Math.max(0, Math.min(1, hpRatio));
    const key = text + '|' + Math.round(clamped * 50);
    if (sprite.userData.lastKey === key) return;
    sprite.userData.lastKey = key;
    const ctx = sprite.userData.canvas.getContext('2d');
    ctx.clearRect(0, 0, 256, 80);
    ctx.fillStyle = 'rgba(10, 22, 38, 0.8)';
    ctx.fillRect(10, 6, 236, 66);
    ctx.strokeStyle = '#72efdd';
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 6, 236, 66);
    ctx.fillStyle = '#fff9e6';
    ctx.font = 'bold 21px "Malgun Gothic", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 30);

    // Overhead PvP Health Bar
    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.fillRect(24, 52, 208, 12);
    ctx.fillStyle = clamped > 0.5 ? '#52e088' : (clamped > 0.25 ? '#ffd166' : '#ff4d6d');
    ctx.fillRect(26, 54, Math.round(204 * clamped), 8);
    sprite.userData.tex.needsUpdate = true;
  }

  function createRemoteAvatar(colorHex, label, appearance = null) {
    let group;
    if (ADV.character && ADV.character.createCharacterMesh) {
      const ap = appearance || { shirtColor: '#' + colorHex.toString(16).padStart(6, '0') };
      group = ADV.character.createCharacterMesh(ap);
    } else {
      group = new THREE.Group();
    }
    const tag = createNameTagSprite(label);
    tag.position.y = 2.75;
    group.add(tag);
    group.userData.tag = tag;
    return group;
  }

  class MultiplayerManager {
    constructor(game) {
      this.game = game;
      this.peer = null;
      this.isHost = false;
      this.connected = false;
      this.roomCode = '';
      this.myId = '';
      let savedNick = '';
      try { savedNick = localStorage.getItem('adv3d_nickname') || ''; } catch (e) {}
      this.nickname = savedNick || ('탐험가' + Math.floor(10 + Math.random() * 89));

      // Connections: peerId -> DataConnection
      this.conns = new Map();
      // Remote players: peerId -> { id, name, level, color, hp, maxHp, hitFlash, x, y, z, yaw, tx, ty, tz, tyaw, moving, shield, mesh }
      this.remotes = new Map();
      this.pvpEnabled = true; // Players can attack each other by default!
      this.syncTimer = 0;

      this._bindUI();
    }

    _bindUI() {
      const nickInput = document.getElementById('mp-nick-input');
      nickInput.value = this.nickname;
      nickInput.addEventListener('change', () => {
        this.nickname = (nickInput.value || '').trim() || this.nickname;
        try { localStorage.setItem('adv3d_nickname', this.nickname); } catch (e) {}
        this._refreshPlayerList();
      });

      document.getElementById('btn-mp-host').addEventListener('click', () => {
        this.nickname = (nickInput.value || '').trim() || this.nickname;
        try { localStorage.setItem('adv3d_nickname', this.nickname); } catch (e) {}
        this.hostRoom();
      });

      document.getElementById('btn-mp-join').addEventListener('click', () => {
        this.nickname = (nickInput.value || '').trim() || this.nickname;
        try { localStorage.setItem('adv3d_nickname', this.nickname); } catch (e) {}
        const code = (document.getElementById('mp-code-input').value || '').trim();
        if (!code) {
          this._setStatus('⚠️ 4자리 방 코드를 입력해 주세요!');
          return;
        }
        this.joinRoom(code);
      });

      document.getElementById('btn-mp-leave').addEventListener('click', () => {
        this.disconnect();
      });

      document.getElementById('btn-mp-copy-code').addEventListener('click', () => {
        if (navigator.clipboard && this.roomCode) {
          navigator.clipboard.writeText(this.roomCode);
          ADV.ui.toast(`📋 방 코드 "${this.roomCode}"를 복사했습니다! 친구에게 알려주세요!`);
        }
      });

      document.getElementById('btn-mp-open-chat').addEventListener('click', () => {
        ADV.ui.closeModals(false);
        this.openChatInput();
      });

      const btnPvp = document.getElementById('btn-mp-pvp');
      if (btnPvp) {
        btnPvp.addEventListener('click', () => {
          if (!this.isHost) {
            ADV.ui.toast('👑 플레이어 공격(PvP) 설정은 방장만 변경할 수 있습니다!');
            return;
          }
          this.pvpEnabled = !this.pvpEnabled;
          this._syncPvpButton();
          this._sendAll({ type: 'pvp_mode', enabled: this.pvpEnabled });
          const msg = this.pvpEnabled
            ? '⚔️ 플레이어 간 공격(PvP)이 켜졌습니다!'
            : '🛡️ 플레이어 간 공격(PvP)이 꺼졌습니다! (평화 모드)';
          this._appendChat('시스템', msg);
          ADV.ui.toast(msg);
        });
      }

      const chatInput = document.getElementById('mp-chat-input');
      const sendFn = () => {
        const msg = (chatInput.value || '').trim();
        chatInput.value = '';
        document.getElementById('mp-chat-input-row').classList.add('hidden');
        if (msg) this.sendChat(msg);
        if (!(this.game.mobile && this.game.mobile.enabled)) {
          this.game.player.requestLock();
        }
      };

      document.getElementById('btn-mp-send-chat').addEventListener('click', sendFn);
      chatInput.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Enter') sendFn();
        if (e.key === 'Escape') {
          chatInput.value = '';
          document.getElementById('mp-chat-input-row').classList.add('hidden');
        }
      });
    }

    openChatInput() {
      if (!this.connected) return;
      this.game.player.exitLock();
      const row = document.getElementById('mp-chat-input-row');
      row.classList.remove('hidden');
      const inp = document.getElementById('mp-chat-input');
      inp.focus();
    }

    _setStatus(msg) {
      document.getElementById('mp-status-msg').textContent = msg || '';
    }

    _appendChat(sender, text) {
      const log = document.getElementById('mp-chat-log');
      const el = document.createElement('div');
      el.className = 'mp-chat-msg';
      const b = document.createElement('b');
      b.textContent = sender + ': ';
      el.appendChild(b);
      el.appendChild(document.createTextNode(text));
      log.appendChild(el);
      while (log.children.length > 6) log.removeChild(log.firstChild);
      log.scrollTop = log.scrollHeight;
    }

    _updateLobbyUI() {
      document.getElementById('mp-lobby-disconnected').classList.toggle('hidden', this.connected);
      document.getElementById('mp-lobby-connected').classList.toggle('hidden', !this.connected);
      document.getElementById('mp-status-pill').classList.toggle('hidden', !this.connected);
      document.getElementById('mp-chat-box').classList.toggle('hidden', !this.connected);

      if (this.connected) {
        document.getElementById('mp-active-code').textContent = this.roomCode;
        document.getElementById('mp-room-badge').textContent = this.roomCode;
        document.getElementById('mp-connected-title').textContent = this.isHost
          ? '🏠 호스트로 멀티 방 운영 중!'
          : '🚪 친구의 멀티 방에 참가 중!';
        this._refreshPlayerList();
        this._syncPvpButton();
      }
    }

    _syncPvpButton() {
      const btn = document.getElementById('btn-mp-pvp');
      if (!btn) return;
      btn.textContent = this.pvpEnabled
        ? '⚔️ 플레이어 공격(PvP): 켜짐'
        : '🛡️ 플레이어 공격(PvP): 꺼짐 (평화 모드)';
    }

    _refreshPlayerList() {
      const ul = document.getElementById('mp-player-list');
      ul.innerHTML = '';
      const myLv = this.game.state.level || 1;
      const liSelf = document.createElement('li');
      liSelf.textContent = `⭐ [Lv.${myLv}] ${this.nickname} (나${this.isHost ? ' · 방장' : ''})`;
      ul.appendChild(liSelf);

      for (const rp of this.remotes.values()) {
        const li = document.createElement('li');
        li.textContent = `🧑 [Lv.${rp.level || 1}] ${rp.name}`;
        ul.appendChild(li);
      }
      document.getElementById('mp-peer-count').textContent = String(1 + this.remotes.size);
    }

    _ensurePeerLibrary(onReady) {
      if (typeof Peer !== 'undefined') {
        onReady();
        return;
      }
      this._setStatus('⏳ 멀티플레이 라이브러리를 불러오는 중...');
      const urls = [
        'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js',
        'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js',
      ];
      let idx = 0;
      const tryNext = () => {
        if (typeof Peer !== 'undefined') {
          onReady();
          return;
        }
        if (idx >= urls.length) {
          this._setStatus('❌ 멀티플레이 서버 라이브러리를 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.');
          return;
        }
        const s = document.createElement('script');
        s.src = urls[idx++];
        s.async = true;
        s.onload = () => {
          if (typeof Peer !== 'undefined') onReady();
          else tryNext();
        };
        s.onerror = tryNext;
        document.head.appendChild(s);
      };
      // Wait briefly in case async script in index.html is finishing
      setTimeout(() => {
        if (typeof Peer !== 'undefined') onReady();
        else tryNext();
      }, 450);
    }

    hostRoom() {
      if (typeof Peer === 'undefined') {
        this._ensurePeerLibrary(() => this.hostRoom());
        return;
      }
      this.disconnect(true);
      const code = String(Math.floor(1000 + Math.random() * 9000));
      this.roomCode = code;
      this.isHost = true;
      this._setStatus('⏳ 멀티플레이 방을 여는 중...');

      this.peer = new Peer(ROOM_PREFIX + code);
      this.peer.on('open', (id) => {
        this.myId = id;
        this.connected = true;
        this._setStatus('');
        this._updateLobbyUI();
        this._appendChat('시스템', `방 코드 ${code} 생성 완료! 친구에게 알려주세요.`);
        ADV.ui.toast(`🌐 멀티 방 생성 완료! 방 코드: ${code}`);
        if (!this.game.started) {
          this.game.startFreshIfNeeded();
        }
      });

      this.peer.on('connection', (conn) => {
        this._attachConnection(conn);
      });

      this.peer.on('error', (err) => {
        if (err && err.type === 'unavailable-id') {
          this.hostRoom();
        } else {
          this._setStatus('⚠️ 연결 오류: ' + (err.message || err.type));
        }
      });
    }

    joinRoom(code) {
      if (typeof Peer === 'undefined') {
        this._ensurePeerLibrary(() => this.joinRoom(code));
        return;
      }
      this.disconnect(true);
      this.roomCode = code;
      this.isHost = false;
      this._setStatus(`⏳ 방 코드 ${code}에 접속하는 중...`);

      this.peer = new Peer();
      this.peer.on('open', (id) => {
        this.myId = id;
        const conn = this.peer.connect(ROOM_PREFIX + code, { reliable: true });
        this._attachConnection(conn);
      });

      this.peer.on('error', (err) => {
        this._setStatus('❌ 방을 찾을 수 없거나 연결 실패: 방 코드를 다시 확인해 주세요.');
      });
    }

    _attachConnection(conn) {
      conn.on('open', () => {
        this.conns.set(conn.peer, conn);
        this.connected = true;
        this._setStatus('');
        this._updateLobbyUI();

        // Send initial hello with full custom character appearance!
        conn.send({
          type: 'hello',
          id: this.myId,
          name: this.nickname,
          level: this.game.state.level || 1,
          appearance: this.game.characterStudio ? this.game.characterStudio.appearance : null,
        });

        // Host shares existing buildings & PvP setting with newly joined friend!
        if (this.isHost) {
          conn.send({
            type: 'sync_buildings',
            buildings: this.game.buildingSystem.serialize(),
          });
          conn.send({
            type: 'pvp_mode',
            enabled: this.pvpEnabled,
          });
        } else if (!this.game.started) {
          this.game.startFreshIfNeeded();
        }
      });

      conn.on('data', (msg) => {
        this._onMessage(conn.peer, msg);
      });

      conn.on('close', () => {
        this.conns.delete(conn.peer);
        this._removeRemote(conn.peer);
        if (!this.isHost && this.conns.size === 0) {
          this._appendChat('시스템', '방장과의 연결이 종료되었습니다.');
          this.disconnect();
        } else {
          this._refreshPlayerList();
        }
      });
    }

    _sendAll(payload, excludePeerId = null) {
      for (const [pid, conn] of this.conns.entries()) {
        if (pid === excludePeerId) continue;
        if (conn.open) {
          try { conn.send(payload); } catch (e) {}
        }
      }
    }

    _ensureRemote(id, name, level, appearance = null) {
      if (id === this.myId) return null;
      let rp = this.remotes.get(id);
      if (!rp) {
        const col = AVATAR_COLORS[this.remotes.size % AVATAR_COLORS.length];
        const mesh = createRemoteAvatar(col, `[Lv.${level || 1}] ${name || '친구'}`, appearance);
        this.game.scene.add(mesh);
        rp = {
          id,
          name: name || '친구',
          level: level || 1,
          appearance: appearance || null,
          color: (appearance && appearance.shirtColor) || ('#' + col.toString(16).padStart(6, '0')),
          hp: 100 + ((level || 1) - 1) * 10,
          maxHp: 100 + ((level || 1) - 1) * 10,
          hitFlash: 0,
          x: 0, y: 3, z: 0, yaw: 0,
          tx: 0, ty: 3, tz: 0, tyaw: 0,
          moving: false,
          shield: false,
          mesh,
        };
        this.remotes.set(id, rp);
        this._refreshPlayerList();
      } else {
        if (name) rp.name = name;
        if (level) rp.level = level;
        if (appearance) {
          rp.appearance = appearance;
          rp.color = appearance.shirtColor || rp.color;
          this.game.scene.remove(rp.mesh);
          rp.mesh = createRemoteAvatar(0x4cc9f0, `[Lv.${rp.level}] ${rp.name}`, appearance);
          rp.mesh.position.set(rp.x, rp.y, rp.z);
          this.game.scene.add(rp.mesh);
        }
        if (rp.mesh.userData.tag) {
          updateNameTagSprite(rp.mesh.userData.tag, `[Lv.${rp.level}] ${rp.name}`, (rp.hp || 0) / (rp.maxHp || 100));
        }
      }
      return rp;
    }

    broadcastAppearance(ap) {
      if (ap && ap.name) {
        this.nickname = ap.name;
        const inp = document.getElementById('mp-nick-input');
        if (inp) inp.value = ap.name;
      }
      if (!this.connected) return;
      this._refreshPlayerList();
      this._sendAll({
        type: 'hello',
        id: this.myId,
        name: this.nickname,
        level: this.game.state.level || 1,
        appearance: ap,
      });
    }

    _removeRemote(id) {
      const rp = this.remotes.get(id);
      if (!rp) return;
      this.game.scene.remove(rp.mesh);
      this.remotes.delete(id);
      this._appendChat('시스템', `${rp.name}님이 나갔습니다.`);
      this._refreshPlayerList();
    }

    _onMessage(fromPeer, msg) {
      if (!msg || !msg.type) return;

      // Host relays messages so 3+ players all see each other!
      if (this.isHost && ['state', 'chat', 'build', 'dismantle', 'monster_hit', 'hello', 'pvp_hit', 'pvp_kill', 'pvp_mode'].includes(msg.type)) {
        this._sendAll(msg, fromPeer);
      }

      if (msg.type === 'hello') {
        const wasNew = !this.remotes.has(msg.id || fromPeer);
        const rp = this._ensureRemote(msg.id || fromPeer, msg.name, msg.level, msg.appearance || null);
        if (rp && wasNew) {
          this._appendChat('시스템', `🎉 ${rp.name}님이 섬에 합류했습니다!`);
          ADV.audio.discover();
          ADV.ui.toast(`🌐 ${rp.name}님이 멀티플레이에 참가했습니다!`);
        }
      } else if (msg.type === 'state') {
        const rp = this._ensureRemote(msg.id || fromPeer, msg.name, msg.level);
        if (!rp) return;
        rp.tx = msg.x;
        rp.ty = msg.y;
        rp.tz = msg.z;
        rp.tyaw = msg.yaw;
        rp.moving = !!msg.moving;
        rp.shield = !!msg.shield;
        if (typeof msg.maxHp === 'number' && msg.maxHp > 0) rp.maxHp = msg.maxHp;
        if (typeof msg.hp === 'number') rp.hp = Math.max(0, msg.hp);
        if (rp.mesh && rp.mesh.userData.tag) {
          updateNameTagSprite(rp.mesh.userData.tag, `[Lv.${rp.level}] ${rp.name}`, rp.hp / (rp.maxHp || 100));
        }
        if (rp.x === 0 && rp.z === 0) {
          rp.x = msg.x; rp.y = msg.y; rp.z = msg.z;
        }
      } else if (msg.type === 'pvp_mode') {
        this.pvpEnabled = !!msg.enabled;
        this._syncPvpButton();
        const notice = this.pvpEnabled
          ? '⚔️ 방장이 플레이어 공격(PvP)을 켰습니다!'
          : '🛡️ 방장이 플레이어 공격(PvP)을 껐습니다! (평화 모드)';
        this._appendChat('시스템', notice);
        ADV.ui.toast(notice);
      } else if (msg.type === 'pvp_hit') {
        if (!this.pvpEnabled) return;
        if (msg.targetId === this.myId) {
          this.game._onPlayerHit(msg.dmg || 10, msg.attackerName || '플레이어', {
            isPvp: true,
            attackerId: msg.attackerId,
            weapon: msg.weapon || '공격',
            kx: msg.kx || 0,
            kz: msg.kz || 0,
          });
        } else {
          const hitRp = this.remotes.get(msg.targetId);
          if (hitRp) {
            hitRp.hitFlash = 0.22;
            hitRp.hp = Math.max(0, (hitRp.hp || 0) - (msg.dmg || 10));
            if (hitRp.mesh && hitRp.mesh.userData.tag) {
              updateNameTagSprite(hitRp.mesh.userData.tag, `[Lv.${hitRp.level}] ${hitRp.name}`, hitRp.hp / (hitRp.maxHp || 100));
            }
            this.game.entities.spawnParticles(new THREE.Vector3(hitRp.x, hitRp.y + 1.25, hitRp.z), 0xff4d6d, 10, 6);
          }
        }
      } else if (msg.type === 'pvp_kill') {
        const line = `⚔️ ${msg.killerName || '플레이어'}님이 ${msg.victimName || '플레이어'}님을 ${msg.weapon || '공격'}(으)로 쓰러뜨렸습니다!`;
        this._appendChat('전투', line);
        if (msg.killerId === this.myId) {
          this.game.gainXp(120);
          ADV.audio.discover();
          ADV.ui.toast(`🏆⚔️ ${msg.victimName}님을 쓰러뜨렸습니다!! (+120 XP)`);
        } else {
          ADV.ui.toast(line);
        }
      } else if (msg.type === 'chat') {
        this._appendChat(msg.name || '친구', msg.text || '');
        ADV.audio.pickup();
      } else if (msg.type === 'sync_buildings' && Array.isArray(msg.buildings)) {
        for (const b of msg.buildings) {
          const exists = this.game.buildingSystem.placed.some(
            (p) => Math.abs(p.x - b.x) < 0.2 && Math.abs(p.z - b.z) < 0.2 && p.type === b.type
          );
          if (!exists) {
            const extra = b.type === 'custom' ? { customId: b.customId, voxels: b.voxels } : null;
            this.game.buildingSystem.place(b.type, b.x, b.y, b.z, b.rotY, true, extra);
          }
        }
      } else if (msg.type === 'build' && msg.b) {
        const b = msg.b;
        const extra = b.type === 'custom' ? { customId: b.customId, voxels: b.voxels } : null;
        this.game.buildingSystem.place(b.type, b.x, b.y, b.z, b.rotY, false, extra);
      } else if (msg.type === 'dismantle') {
        const found = this.game.buildingSystem.placed.find(
          (p) => Math.abs(p.x - msg.x) < 0.5 && Math.abs(p.z - msg.z) < 0.5 && p.type === msg.buildType
        );
        if (found) this.game.buildingSystem.removeRecord(found);
      } else if (msg.type === 'monster_hit') {
        const mon = this.game.entities.monsters[msg.idx];
        if (mon && mon.alive) {
          this.game.entities.damageMonster(mon, msg.dmg, null, (m) => this.game._onMonsterKilled(m), true);
        }
      }
    }

    sendChat(text) {
      if (!this.connected) return;
      this._appendChat(this.nickname, text);
      this._sendAll({ type: 'chat', name: this.nickname, text });
    }

    broadcastBuilding(rec) {
      if (!this.connected) return;
      this._sendAll({
        type: 'build',
        b: {
          type: rec.type,
          customId: rec.customId || null,
          voxels: rec.voxels || null,
          x: rec.x,
          y: rec.y,
          z: rec.z,
          rotY: rec.rotY,
        },
      });
    }

    broadcastDismantle(rec) {
      if (!this.connected) return;
      this._sendAll({ type: 'dismantle', x: rec.x, z: rec.z, buildType: rec.type });
    }

    broadcastMonsterHit(monster, dmg) {
      if (!this.connected) return;
      const idx = this.game.entities.monsters.indexOf(monster);
      if (idx < 0) return;
      this._sendAll({ type: 'monster_hit', idx, dmg });
    }

    attackRemotePlayer(rp, dmg, weaponName = '공격', knockDir = null) {
      if (!this.connected || !rp) return false;
      if (!this.pvpEnabled) {
        ADV.ui.toast('🛡️ 현재 방에서는 플레이어 공격(PvP)이 꺼져 있습니다!');
        return false;
      }
      if ((rp.hp || 0) <= 0) return false;

      const finalDmg = Math.max(1, Math.round(dmg));
      rp.hitFlash = 0.24;
      rp.hp = Math.max(0, (rp.hp || rp.maxHp || 100) - finalDmg);
      if (rp.mesh && rp.mesh.userData.tag) {
        updateNameTagSprite(rp.mesh.userData.tag, `[Lv.${rp.level}] ${rp.name}`, rp.hp / (rp.maxHp || 100));
      }

      ADV.audio.monsterHit();
      this.game.entities.spawnParticles(new THREE.Vector3(rp.x, rp.y + 1.25, rp.z), 0xff4d6d, 12, 6.5);
      ADV.ui.toast(`⚔️ ${rp.name}에게 ${weaponName}(으)로 ${finalDmg} 피해!`);

      let kx = 0;
      let kz = 0;
      if (knockDir) {
        kx = knockDir.x * 9;
        kz = knockDir.z * 9;
      } else {
        const dx = rp.x - this.game.player.pos.x;
        const dz = rp.z - this.game.player.pos.z;
        const len = Math.hypot(dx, dz) || 1;
        kx = (dx / len) * 7.5;
        kz = (dz / len) * 7.5;
      }

      this._sendAll({
        type: 'pvp_hit',
        targetId: rp.id,
        attackerId: this.myId,
        attackerName: this.nickname,
        dmg: finalDmg,
        weapon: weaponName,
        kx,
        kz,
      });
      return true;
    }

    broadcastPvpKill(killerId, killerName, weaponName = '공격') {
      if (!this.connected) return;
      const line = `⚔️ ${killerName}님이 ${this.nickname}님을 ${weaponName}(으)로 쓰러뜨렸습니다!`;
      this._appendChat('전투', line);
      this._sendAll({
        type: 'pvp_kill',
        killerId,
        killerName,
        victimId: this.myId,
        victimName: this.nickname,
        weapon: weaponName,
      });
    }

    getRemotePlayersForMap() {
      const list = [];
      for (const rp of this.remotes.values()) {
        list.push({ x: rp.x, z: rp.z, name: rp.name, level: rp.level, color: rp.color });
      }
      return list;
    }

    update(dt, elapsed) {
      // Smoothly animate remote player avatars
      for (const rp of this.remotes.values()) {
        const k = Math.min(1, dt * 12);
        rp.x += (rp.tx - rp.x) * k;
        rp.y += (rp.ty - rp.y) * k;
        rp.z += (rp.tz - rp.z) * k;
        rp.mesh.position.set(rp.x, rp.y, rp.z);
        rp.mesh.rotation.y = rp.tyaw + Math.PI;
        if (rp.hitFlash > 0) {
          rp.hitFlash = Math.max(0, rp.hitFlash - dt);
          rp.mesh.scale.setScalar(1 + rp.hitFlash * 0.45);
        } else {
          rp.mesh.scale.setScalar(1);
        }

        const ud = rp.mesh.userData;
        if (ud.shield) ud.shield.visible = !!rp.shield;
        if (rp.moving) {
          const swing = Math.sin(elapsed * 9) * 0.55;
          ud.legL.rotation.x = swing;
          ud.legR.rotation.x = -swing;
          ud.armL.rotation.x = -swing * 0.7;
          ud.armR.rotation.x = swing * 0.7;
        } else {
          ud.legL.rotation.x *= 0.85;
          ud.legR.rotation.x *= 0.85;
          ud.armL.rotation.x *= 0.85;
          ud.armR.rotation.x *= 0.85;
        }
      }

      if (!this.connected || this.conns.size === 0) return;

      this.syncTimer += dt;
      if (this.syncTimer >= 0.065) {
        this.syncTimer = 0;
        const p = this.game.player;
        const moving =
          Math.abs(p.touchMoveF) > 0.1 || Math.abs(p.touchMoveR) > 0.1 ||
          !!(p.keys['KeyW'] || p.keys['KeyS'] || p.keys['KeyA'] || p.keys['KeyD']);
        this._sendAll({
          type: 'state',
          id: this.myId,
          name: this.nickname,
          level: this.game.state.level || 1,
          x: p.pos.x,
          y: p.pos.y,
          z: p.pos.z,
          yaw: p.yaw,
          hp: Math.ceil(p.hp),
          maxHp: p.maxHp,
          moving,
          shield: (this.game.state.inventory.shield || 0) > 0 && !!this.game.state.leftHandShield,
        });
      }
    }

    disconnect(silent = false) {
      for (const conn of this.conns.values()) {
        try { conn.close(); } catch (e) {}
      }
      this.conns.clear();
      for (const id of Array.from(this.remotes.keys())) {
        this._removeRemote(id);
      }
      if (this.peer) {
        try { this.peer.destroy(); } catch (e) {}
        this.peer = null;
      }
      this.connected = false;
      this.isHost = false;
      this.roomCode = '';
      this._updateLobbyUI();
      if (!silent) {
        this._setStatus('방에서 나왔습니다.');
      }
    }
  }

  ADV.MultiplayerManager = MultiplayerManager;
})();
