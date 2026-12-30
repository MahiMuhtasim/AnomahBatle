import crypto from 'node:crypto';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import { WebSocket, WebSocketServer } from 'ws';

type MapId = 'delta' | 'desert' | 'alpine' | 'rooppur' | 'hatirjheel' | 'vice_city';
type CharacterId = 'ranger' | 'desert_fox' | 'arctic' | 'striker';
type WeaponId = 'ak47' | 'mp5' | 'm24' | 'm870';
type TeamId = 0 | 1;
type RoomStatus = 'lobby' | 'playing' | 'ended';

interface PlayerRecord {
  id: string;
  name: string;
  team: TeamId;
  characterId: CharacterId;
  ready: boolean;
  kills: number;
  deaths: number;
  hp: number;
  alive: boolean;
  x: number;
  y: number;
  z: number;
  yaw: number;
  crouching: boolean;
  weaponId: WeaponId;
  inVehicle: boolean;
  lastHitAt: number;
  ws: WebSocket;
  respawnTimer: ReturnType<typeof setTimeout> | null;
}

interface ChatRecord {
  id: number;
  sender: string;
  team: TeamId;
  text: string;
  ts: number;
}

interface RoomRecord {
  code: string;
  hostId: string;
  mapId: MapId;
  includeBots: boolean;
  targetKills: number;
  maxPlayers: number;
  passwordSalt: string | null;
  passwordHash: string | null;
  status: RoomStatus;
  teamBlueScore: number;
  teamRedScore: number;
  winnerTeam: TeamId | null;
  players: Map<string, PlayerRecord>;
  chat: ChatRecord[];
  nextChatId: number;
}

const VALID_MAPS = new Set<string>(['delta', 'desert', 'alpine', 'rooppur', 'hatirjheel', 'vice_city']);
const VALID_CHARS = new Set<string>(['ranger', 'desert_fox', 'arctic', 'striker']);
const VALID_WEAPONS = new Set<string>(['ak47', 'mp5', 'm24', 'm870']);
const WEAPON_DAMAGE: Record<WeaponId, number> = {
  ak47: 27,
  mp5: 20,
  m24: 68,
  m870: 54,
};

const rooms = new Map<string, RoomRecord>();
const wsMeta = new WeakMap<WebSocket, { roomCode: string; playerId: string }>();

function cleanText(raw: unknown, maxLen: number, fallback = ''): string {
  if (typeof raw !== 'string') return fallback;
  return raw.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, maxLen) || fallback;
}

function cleanRoomCode(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 20; attempt++) {
    let code = '';
    const bytes = crypto.randomBytes(5);
    for (let i = 0; i < 5; i++) code += chars[bytes[i] % chars.length];
    if (!rooms.has(code)) return code;
  }
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 32).toString('hex');
}

function verifyPassword(room: RoomRecord, password: string): boolean {
  if (!room.passwordHash || !room.passwordSalt) return true;
  if (!password) return false;
  const candidate = Buffer.from(hashPassword(password, room.passwordSalt), 'hex');
  const expected = Buffer.from(room.passwordHash, 'hex');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

function safeNum(v: unknown, fallback: number, min: number, max: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return Math.max(min, Math.min(max, v));
}

function getTeamSpawn(mapId: MapId, team: TeamId, slotIndex: number): { x: number; z: number; yaw: number } {
  const spread = ((slotIndex % 6) - 2.5) * 4.5;
  if (mapId === 'rooppur') {
    return team === 0
      ? { x: -12 + spread, z: 126, yaw: 0 }
      : { x: -12 + spread, z: -118, yaw: Math.PI };
  }
  if (mapId === 'hatirjheel' || mapId === 'vice_city') {
    return team === 0
      ? { x: -10 + spread, z: 112, yaw: 0 }
      : { x: -10 + spread, z: -116, yaw: Math.PI };
  }
  if (mapId === 'alpine') {
    return team === 0
      ? { x: spread, z: 112, yaw: 0 }
      : { x: spread, z: -96, yaw: Math.PI };
  }
  if (mapId === 'desert') {
    return team === 0
      ? { x: spread, z: 96, yaw: 0 }
      : { x: spread, z: -102, yaw: Math.PI };
  }
  return team === 0
    ? { x: spread, z: 88, yaw: 0 }
    : { x: spread, z: -98, yaw: Math.PI };
}

function serializeRoom(room: RoomRecord) {
  return {
    code: room.code,
    hostId: room.hostId,
    mapId: room.mapId,
    includeBots: room.includeBots,
    targetKills: room.targetKills,
    maxPlayers: room.maxPlayers,
    hasPassword: Boolean(room.passwordHash),
    status: room.status,
    teamBlueScore: room.teamBlueScore,
    teamRedScore: room.teamRedScore,
    winnerTeam: room.winnerTeam,
    chat: room.chat.slice(-24),
    members: Array.from(room.players.values()).map((p) => ({
      id: p.id,
      name: p.name,
      team: p.team,
      characterId: p.characterId,
      ready: p.ready,
      isHost: p.id === room.hostId,
      kills: p.kills,
      deaths: p.deaths,
      hp: p.hp,
      alive: p.alive,
    })),
  };
}

function sendJson(ws: WebSocket, payload: unknown): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcast(room: RoomRecord, payload: unknown, excludeId?: string): void {
  const msg = JSON.stringify(payload);
  for (const p of room.players.values()) {
    if (excludeId && p.id === excludeId) continue;
    if (p.ws.readyState === WebSocket.OPEN) {
      p.ws.send(msg);
    }
  }
}

function broadcastRoomState(room: RoomRecord): void {
  broadcast(room, { type: 'room_state', room: serializeRoom(room) });
}

function leaveCurrentRoom(ws: WebSocket): void {
  const meta = wsMeta.get(ws);
  if (!meta) return;
  wsMeta.delete(ws);

  const room = rooms.get(meta.roomCode);
  if (!room) return;
  const player = room.players.get(meta.playerId);
  if (player?.respawnTimer) clearTimeout(player.respawnTimer);
  room.players.delete(meta.playerId);

  if (room.players.size === 0) {
    rooms.delete(room.code);
    return;
  }

  if (room.hostId === meta.playerId) {
    const next = room.players.values().next().value;
    if (next) room.hostId = next.id;
  }

  broadcast(room, { type: 'player_left', id: meta.playerId });
  broadcastRoomState(room);
}

function getLocalLanUrls(port: number): string[] {
  const out: string[] = [];
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const ni of nets[name] || []) {
      if (ni.family === 'IPv4' && !ni.internal) {
        out.push(`http://${ni.address}:${port}`);
      }
    }
  }
  return out;
}

async function startServer(): Promise<void> {
  const port = Number(process.env.PORT) || 3000;
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/rooms', (_req, res) => {
    const list = Array.from(rooms.values()).map((r) => ({
      code: r.code,
      hostName: r.players.get(r.hostId)?.name ?? 'Host',
      mapId: r.mapId,
      playerCount: r.players.size,
      maxPlayers: r.maxPlayers,
      hasPassword: Boolean(r.passwordHash),
      status: r.status,
      includeBots: r.includeBots,
      targetKills: r.targetKills,
    }));
    res.json({ rooms: list });
  });

  app.get('/api/lan-info', (_req, res) => {
    res.json({ port, urls: getLocalLanUrls(port) });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 8192 });

  wss.on('connection', (ws: WebSocket) => {
    ws.on('message', (rawBuf) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(rawBuf.toString()) as Record<string, unknown>;
      } catch {
        return;
      }
      const type = typeof msg.type === 'string' ? msg.type : '';

      if (type === 'create_room') {
        leaveCurrentRoom(ws);
        const requestedCode = cleanRoomCode(msg.code);
        const code = requestedCode && !rooms.has(requestedCode) ? requestedCode : generateRoomCode();
        const name = cleanText(msg.name, 22, 'প্লেয়ার');
        const mapId: MapId = VALID_MAPS.has(String(msg.mapId)) ? (msg.mapId as MapId) : 'rooppur';
        const characterId: CharacterId = VALID_CHARS.has(String(msg.characterId)) ? (msg.characterId as CharacterId) : 'ranger';
        const rawPassword = typeof msg.password === 'string' ? msg.password.trim().slice(0, 32) : '';
        const salt = rawPassword ? crypto.randomBytes(16).toString('hex') : null;
        const hash = rawPassword && salt ? hashPassword(rawPassword, salt) : null;
        const includeBots = Boolean(msg.includeBots);
        const targetKills = Math.round(safeNum(msg.targetKills, 15, 5, 50));
        const maxPlayers = Math.round(safeNum(msg.maxPlayers, 12, 2, 16));

        const playerId = crypto.randomBytes(8).toString('hex');
        const spawn = getTeamSpawn(mapId, 0, 0);
        const player: PlayerRecord = {
          id: playerId,
          name,
          team: 0,
          characterId,
          ready: true,
          kills: 0,
          deaths: 0,
          hp: 100,
          alive: true,
          x: spawn.x,
          y: 2.65,
          z: spawn.z,
          yaw: spawn.yaw,
          crouching: false,
          weaponId: 'ak47',
          inVehicle: false,
          lastHitAt: 0,
          ws,
          respawnTimer: null,
        };

        const room: RoomRecord = {
          code,
          hostId: playerId,
          mapId,
          includeBots,
          targetKills,
          maxPlayers,
          passwordSalt: salt,
          passwordHash: hash,
          status: 'lobby',
          teamBlueScore: 0,
          teamRedScore: 0,
          winnerTeam: null,
          players: new Map([[playerId, player]]),
          chat: [],
          nextChatId: 1,
        };
        rooms.set(code, room);
        wsMeta.set(ws, { roomCode: code, playerId });
        sendJson(ws, { type: 'joined', playerId, room: serializeRoom(room) });
        return;
      }

      if (type === 'join_room') {
        const code = cleanRoomCode(msg.code);
        const room = rooms.get(code);
        if (!room) {
          sendJson(ws, { type: 'error', message: 'এই কোডের কোনো রুম পাওয়া যায়নি।' });
          return;
        }
        if (room.players.size >= room.maxPlayers) {
          sendJson(ws, { type: 'error', message: 'রুমটি ইতিমধ্যে পূর্ণ হয়ে গেছে।' });
          return;
        }
        const password = typeof msg.password === 'string' ? msg.password.trim().slice(0, 32) : '';
        if (!verifyPassword(room, password)) {
          sendJson(ws, { type: 'error', message: 'ভুল রুম পাসওয়ার্ড! সঠিক পাসওয়ার্ড দিন।' });
          return;
        }

        leaveCurrentRoom(ws);
        const name = cleanText(msg.name, 22, 'সৈনিক');
        const characterId: CharacterId = VALID_CHARS.has(String(msg.characterId)) ? (msg.characterId as CharacterId) : 'desert_fox';

        let blueCount = 0;
        let redCount = 0;
        for (const p of room.players.values()) {
          if (p.team === 0) blueCount++;
          else redCount++;
        }
        const team: TeamId = blueCount <= redCount ? 0 : 1;
        const playerId = crypto.randomBytes(8).toString('hex');
        const spawn = getTeamSpawn(room.mapId, team, team === 0 ? blueCount : redCount);

        const player: PlayerRecord = {
          id: playerId,
          name,
          team,
          characterId,
          ready: true,
          kills: 0,
          deaths: 0,
          hp: 100,
          alive: true,
          x: spawn.x,
          y: 2.65,
          z: spawn.z,
          yaw: spawn.yaw,
          crouching: false,
          weaponId: 'ak47',
          inVehicle: false,
          lastHitAt: 0,
          ws,
          respawnTimer: null,
        };

        room.players.set(playerId, player);
        wsMeta.set(ws, { roomCode: code, playerId });
        sendJson(ws, { type: 'joined', playerId, room: serializeRoom(room) });
        broadcastRoomState(room);

        if (room.status === 'playing') {
          sendJson(ws, {
            type: 'match_started',
            room: serializeRoom(room),
            spawn,
          });
        }
        return;
      }

      const meta = wsMeta.get(ws);
      if (!meta) return;
      const room = rooms.get(meta.roomCode);
      if (!room) return;
      const me = room.players.get(meta.playerId);
      if (!me) return;

      if (type === 'leave_room') {
        leaveCurrentRoom(ws);
        sendJson(ws, { type: 'left' });
        return;
      }

      if (type === 'switch_team') {
        if (room.status === 'playing') return;
        const targetTeam: TeamId = msg.team === 1 ? 1 : 0;
        me.team = targetTeam;
        broadcastRoomState(room);
        return;
      }

      if (type === 'toggle_ready') {
        me.ready = !me.ready;
        broadcastRoomState(room);
        return;
      }

      if (type === 'update_config') {
        if (room.hostId !== me.id || room.status === 'playing') return;
        if (VALID_MAPS.has(String(msg.mapId))) room.mapId = msg.mapId as MapId;
        if (typeof msg.includeBots === 'boolean') room.includeBots = msg.includeBots;
        if (typeof msg.targetKills === 'number') room.targetKills = Math.round(safeNum(msg.targetKills, 15, 5, 50));
        broadcastRoomState(room);
        return;
      }

      if (type === 'kick_player') {
        if (room.hostId !== me.id) return;
        const targetId = typeof msg.targetId === 'string' ? msg.targetId : '';
        if (!targetId || targetId === me.id) return;
        const target = room.players.get(targetId);
        if (!target) return;
        sendJson(target.ws, { type: 'kicked', message: 'হোস্ট আপনাকে রুম থেকে সরিয়ে দিয়েছেন।' });
        leaveCurrentRoom(target.ws);
        return;
      }

      if (type === 'chat') {
        const text = cleanText(msg.text, 120, '');
        if (!text) return;
        room.chat.push({
          id: room.nextChatId++,
          sender: me.name,
          team: me.team,
          text,
          ts: Date.now(),
        });
        if (room.chat.length > 40) room.chat.shift();
        broadcastRoomState(room);
        return;
      }

      if (type === 'start_match') {
        if (room.hostId !== me.id) return;
        room.status = 'playing';
        room.teamBlueScore = 0;
        room.teamRedScore = 0;
        room.winnerTeam = null;
        let blueIdx = 0;
        let redIdx = 0;
        for (const p of room.players.values()) {
          if (p.respawnTimer) {
            clearTimeout(p.respawnTimer);
            p.respawnTimer = null;
          }
          p.kills = 0;
          p.deaths = 0;
          p.hp = 100;
          p.alive = true;
          const sp = getTeamSpawn(room.mapId, p.team, p.team === 0 ? blueIdx++ : redIdx++);
          p.x = sp.x;
          p.y = 2.65;
          p.z = sp.z;
          p.yaw = sp.yaw;
          sendJson(p.ws, {
            type: 'match_started',
            room: serializeRoom(room),
            spawn: sp,
          });
        }
        return;
      }

      if (type === 'return_lobby') {
        if (room.hostId !== me.id) return;
        room.status = 'lobby';
        room.winnerTeam = null;
        for (const p of room.players.values()) {
          if (p.respawnTimer) {
            clearTimeout(p.respawnTimer);
            p.respawnTimer = null;
          }
          p.hp = 100;
          p.alive = true;
        }
        broadcastRoomState(room);
        broadcast(room, { type: 'returned_lobby' });
        return;
      }

      if (type === 'player_state' && room.status === 'playing') {
        me.x = safeNum(msg.x, me.x, -300, 300);
        me.y = safeNum(msg.y, me.y, -20, 120);
        me.z = safeNum(msg.z, me.z, -300, 300);
        me.yaw = safeNum(msg.yaw, me.yaw, -100, 100);
        me.crouching = Boolean(msg.crouching);
        me.inVehicle = Boolean(msg.inVehicle);
        if (VALID_WEAPONS.has(String(msg.weaponId))) me.weaponId = msg.weaponId as WeaponId;

        broadcast(
          room,
          {
            type: 'remote_state',
            state: {
              id: me.id,
              name: me.name,
              team: me.team,
              characterId: me.characterId,
              x: me.x,
              y: me.y,
              z: me.z,
              yaw: me.yaw,
              crouching: me.crouching,
              weaponId: me.weaponId,
              inVehicle: me.inVehicle,
              hp: me.hp,
              alive: me.alive,
            },
          },
          me.id,
        );
        return;
      }

      if (type === 'player_fire' && room.status === 'playing' && me.alive) {
        const wId: WeaponId = VALID_WEAPONS.has(String(msg.weaponId)) ? (msg.weaponId as WeaponId) : me.weaponId;
        broadcast(
          room,
          {
            type: 'remote_fire',
            id: me.id,
            x: safeNum(msg.x, me.x, -300, 300),
            y: safeNum(msg.y, me.y + 1.3, -20, 120),
            z: safeNum(msg.z, me.z, -300, 300),
            dx: safeNum(msg.dx, 0, -2, 2),
            dy: safeNum(msg.dy, 0, -2, 2),
            dz: safeNum(msg.dz, -1, -2, 2),
            weaponId: wId,
          },
          me.id,
        );
        return;
      }

      if (type === 'player_hit' && room.status === 'playing' && me.alive) {
        const now = Date.now();
        if (now - me.lastHitAt < 45) return; // basic anti-spam guard
        me.lastHitAt = now;

        const targetId = typeof msg.targetId === 'string' ? msg.targetId : '';
        const target = room.players.get(targetId);
        if (!target || !target.alive || target.id === me.id || target.team === me.team) return;

        const wId: WeaponId = VALID_WEAPONS.has(String(msg.weaponId)) ? (msg.weaponId as WeaponId) : me.weaponId;
        const isHeadshot = Boolean(msg.isHeadshot);
        const dmg = Math.round(WEAPON_DAMAGE[wId] * (isHeadshot ? 1.85 : 1));
        target.hp = Math.max(0, target.hp - dmg);

        sendJson(target.ws, {
          type: 'you_were_hit',
          hp: target.hp,
          fromId: me.id,
          fromName: me.name,
          isHeadshot,
        });

        if (target.hp <= 0) {
          target.alive = false;
          target.deaths += 1;
          me.kills += 1;
          if (me.team === 0) room.teamBlueScore += 1;
          else room.teamRedScore += 1;

          broadcast(room, {
            type: 'player_killed',
            killerId: me.id,
            killerName: me.name,
            killerTeam: me.team,
            victimId: target.id,
            victimName: target.name,
            victimTeam: target.team,
            weaponId: wId,
            isHeadshot,
            teamBlueScore: room.teamBlueScore,
            teamRedScore: room.teamRedScore,
          });

          const winner: TeamId | null =
            room.teamBlueScore >= room.targetKills
              ? 0
              : room.teamRedScore >= room.targetKills
                ? 1
                : null;

          if (winner !== null) {
            room.status = 'ended';
            room.winnerTeam = winner;
            broadcast(room, { type: 'match_ended', winnerTeam: winner, room: serializeRoom(room) });
          } else {
            const sp = getTeamSpawn(room.mapId, target.team, Math.floor(Math.random() * 6));
            target.respawnTimer = setTimeout(() => {
              target.respawnTimer = null;
              if (room.status !== 'playing' || !room.players.has(target.id)) return;
              target.alive = true;
              target.hp = 100;
              target.x = sp.x;
              target.y = 2.65;
              target.z = sp.z;
              target.yaw = sp.yaw;
              broadcast(room, {
                type: 'player_respawned',
                id: target.id,
                spawn: sp,
              });
            }, 3500);
          }
          broadcastRoomState(room);
        }
      }
    });

    ws.on('close', () => {
      leaveCurrentRoom(ws);
    });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(port, '0.0.0.0', () => {
    console.log(`Anomah War server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
