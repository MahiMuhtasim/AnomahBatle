import {
  CharacterId,
  MapId,
  RemotePlayerUpdate,
  RoomState,
  RoomSummary,
  TeamId,
  WeaponId,
} from './types';

export interface MultiplayerEvents {
  onStatus?: (connected: boolean) => void;
  onError?: (message: string) => void;
  onRoomUpdate?: (room: RoomState | null, playerId: string | null) => void;
  onMatchStarted?: (room: RoomState, spawn: { x: number; z: number; yaw: number }) => void;
  onReturnedLobby?: () => void;
  onRemoteState?: (state: RemotePlayerUpdate) => void;
  onPlayerLeft?: (id: string) => void;
  onRemoteFire?: (data: {
    id: string;
    x: number;
    y: number;
    z: number;
    dx: number;
    dy: number;
    dz: number;
    weaponId: WeaponId;
  }) => void;
  onYouWereHit?: (data: { hp: number; fromId: string; fromName: string; isHeadshot: boolean }) => void;
  onPlayerKilled?: (data: {
    killerId: string;
    killerName: string;
    killerTeam: TeamId;
    victimId: string;
    victimName: string;
    victimTeam: TeamId;
    weaponId: WeaponId;
    isHeadshot: boolean;
    teamBlueScore: number;
    teamRedScore: number;
  }) => void;
  onPlayerRespawned?: (data: { id: string; spawn: { x: number; z: number; yaw: number } }) => void;
  onMatchEnded?: (winnerTeam: TeamId, room: RoomState) => void;
}

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private events: MultiplayerEvents;
  private lastStateSent = 0;
  public playerId: string | null = null;
  public room: RoomState | null = null;
  public connected = false;

  constructor(events: MultiplayerEvents) {
    this.events = events;
  }

  public setEvents(events: MultiplayerEvents): void {
    this.events = events;
  }

  public connect(): Promise<void> {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return Promise.resolve();
    }
    return new Promise((resolve, reject) => {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${window.location.host}/ws`;
      const ws = new WebSocket(url);
      this.ws = ws;

      ws.onopen = () => {
        this.connected = true;
        this.events.onStatus?.(true);
        resolve();
      };
      ws.onerror = () => {
        this.events.onError?.('সার্ভারের সাথে সংযোগ করা যায়নি। পুনরায় চেষ্টা করুন।');
        reject(new Error('WebSocket error'));
      };
      ws.onclose = () => {
        this.connected = false;
        this.ws = null;
        this.events.onStatus?.(false);
      };
      ws.onmessage = (ev) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(ev.data)) as Record<string, unknown>;
        } catch {
          return;
        }
        const type = String(msg.type || '');
        if (type === 'joined') {
          this.playerId = String(msg.playerId || '');
          this.room = msg.room as RoomState;
          this.events.onRoomUpdate?.(this.room, this.playerId);
        } else if (type === 'room_state') {
          this.room = msg.room as RoomState;
          this.events.onRoomUpdate?.(this.room, this.playerId);
        } else if (type === 'left' || type === 'kicked') {
          this.room = null;
          this.playerId = null;
          if (type === 'kicked') this.events.onError?.(String(msg.message || 'রুম থেকে সরানো হয়েছে।'));
          this.events.onRoomUpdate?.(null, null);
          this.events.onReturnedLobby?.();
        } else if (type === 'error') {
          this.events.onError?.(String(msg.message || 'ত্রুটি হয়েছে।'));
        } else if (type === 'match_started') {
          this.room = msg.room as RoomState;
          this.events.onRoomUpdate?.(this.room, this.playerId);
          this.events.onMatchStarted?.(this.room, msg.spawn as { x: number; z: number; yaw: number });
        } else if (type === 'returned_lobby') {
          this.events.onReturnedLobby?.();
        } else if (type === 'remote_state') {
          this.events.onRemoteState?.(msg.state as RemotePlayerUpdate);
        } else if (type === 'player_left') {
          this.events.onPlayerLeft?.(String(msg.id || ''));
        } else if (type === 'remote_fire') {
          this.events.onRemoteFire?.(msg as unknown as {
            id: string;
            x: number;
            y: number;
            z: number;
            dx: number;
            dy: number;
            dz: number;
            weaponId: WeaponId;
          });
        } else if (type === 'you_were_hit') {
          this.events.onYouWereHit?.(msg as unknown as { hp: number; fromId: string; fromName: string; isHeadshot: boolean });
        } else if (type === 'player_killed') {
          if (this.room) {
            this.room.teamBlueScore = Number(msg.teamBlueScore || 0);
            this.room.teamRedScore = Number(msg.teamRedScore || 0);
          }
          this.events.onPlayerKilled?.(msg as unknown as {
            killerId: string;
            killerName: string;
            killerTeam: TeamId;
            victimId: string;
            victimName: string;
            victimTeam: TeamId;
            weaponId: WeaponId;
            isHeadshot: boolean;
            teamBlueScore: number;
            teamRedScore: number;
          });
        } else if (type === 'player_respawned') {
          this.events.onPlayerRespawned?.(msg as unknown as { id: string; spawn: { x: number; z: number; yaw: number } });
        } else if (type === 'match_ended') {
          this.room = msg.room as RoomState;
          this.events.onRoomUpdate?.(this.room, this.playerId);
          this.events.onMatchEnded?.(msg.winnerTeam as TeamId, this.room);
        }
      };
    });
  }

  private async send(payload: Record<string, unknown>): Promise<void> {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      await this.connect();
    }
    this.ws?.send(JSON.stringify(payload));
  }

  public async fetchRooms(): Promise<RoomSummary[]> {
    try {
      const res = await fetch('/api/rooms');
      if (!res.ok) return [];
      const data = (await res.json()) as { rooms?: RoomSummary[] };
      return data.rooms ?? [];
    } catch {
      return [];
    }
  }

  public async fetchLanUrls(): Promise<string[]> {
    try {
      const res = await fetch('/api/lan-info');
      if (!res.ok) return [];
      const data = (await res.json()) as { urls?: string[] };
      return data.urls ?? [];
    } catch {
      return [];
    }
  }

  public async createRoom(opts: {
    name: string;
    code?: string;
    password?: string;
    mapId: MapId;
    characterId: CharacterId;
    includeBots: boolean;
    targetKills: number;
    maxPlayers: number;
  }): Promise<void> {
    await this.send({ type: 'create_room', ...opts });
  }

  public async joinRoom(opts: {
    name: string;
    code: string;
    password?: string;
    characterId: CharacterId;
  }): Promise<void> {
    await this.send({ type: 'join_room', ...opts });
  }

  public leaveRoom(): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'leave_room' }));
    }
    this.room = null;
    this.playerId = null;
    this.events.onRoomUpdate?.(null, null);
  }

  public switchTeam(team: TeamId): void {
    this.ws?.send(JSON.stringify({ type: 'switch_team', team }));
  }

  public toggleReady(): void {
    this.ws?.send(JSON.stringify({ type: 'toggle_ready' }));
  }

  public updateConfig(partial: { mapId?: MapId; includeBots?: boolean; targetKills?: number }): void {
    this.ws?.send(JSON.stringify({ type: 'update_config', ...partial }));
  }

  public kickPlayer(targetId: string): void {
    this.ws?.send(JSON.stringify({ type: 'kick_player', targetId }));
  }

  public sendChat(text: string): void {
    this.ws?.send(JSON.stringify({ type: 'chat', text }));
  }

  public startMatch(): void {
    this.ws?.send(JSON.stringify({ type: 'start_match' }));
  }

  public returnLobby(): void {
    this.ws?.send(JSON.stringify({ type: 'return_lobby' }));
  }

  public sendState(state: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    crouching: boolean;
    weaponId: WeaponId;
    inVehicle: boolean;
  }): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN || !this.room) return;
    const now = performance.now();
    if (now - this.lastStateSent < 50) return; // 20Hz throttle
    this.lastStateSent = now;
    this.ws.send(JSON.stringify({ type: 'player_state', ...state }));
  }

  public sendFire(data: {
    x: number;
    y: number;
    z: number;
    dx: number;
    dy: number;
    dz: number;
    weaponId: WeaponId;
  }): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN || !this.room) return;
    this.ws.send(JSON.stringify({ type: 'player_fire', ...data }));
  }

  public sendHit(targetId: string, weaponId: WeaponId, isHeadshot: boolean): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN || !this.room) return;
    this.ws.send(JSON.stringify({ type: 'player_hit', targetId, weaponId, isHeadshot }));
  }

  public dispose(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}
