import { WeaponId } from './types';

export type FootstepSurface = 'road' | 'grass' | 'indoor' | 'water';

export class TacticalAudio {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private ambientBuffer: AudioBuffer | null = null;
  private muted = false;
  private volume = 0.85;

  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;

  private sirenOsc: OscillatorNode | null = null;
  private sirenLfo: OscillatorNode | null = null;
  private sirenLfoGain: GainNode | null = null;
  private sirenGain: GainNode | null = null;

  private ambientSource: AudioBufferSourceNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private ambientGain: GainNode | null = null;

  private footAlternation = 0;
  private lastScreechAt = 0;
  private lastHornAt = 0;

  public unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    const sampleRate = this.ctx.sampleRate;

    // 1.2s white noise buffer for gunshots, explosions, tire screeches & footsteps
    const buffer = this.ctx.createBuffer(1, Math.floor(sampleRate * 1.2), sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;

    // 2.4s smooth pink-ish ambient buffer for rain/breeze/city ambience without harsh clicks
    const ambLen = Math.floor(sampleRate * 2.4);
    const ambBuf = this.ctx.createBuffer(1, ambLen, sampleRate);
    const ambData = ambBuf.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < ambLen; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      ambData[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.08) * 1.6));
    }
    // Crossfade tail & head gently for seamless loop
    const fadeSamples = Math.min(1200, Math.floor(ambLen * 0.04));
    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      const tailIdx = ambLen - fadeSamples + i;
      const blended = ambData[i] * t + ambData[tailIdx] * (1 - t);
      ambData[i] = blended;
      ambData[tailIdx] = blended;
    }
    this.ambientBuffer = ambBuf;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted && this.ctx) {
      const now = this.ctx.currentTime;
      if (this.engineGain) this.engineGain.gain.setTargetAtTime(0, now, 0.05);
      if (this.sirenGain) this.sirenGain.gain.setTargetAtTime(0, now, 0.05);
      if (this.ambientGain) this.ambientGain.gain.setTargetAtTime(0, now, 0.08);
    }
  }

  public setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.volume <= 0.01 && this.ctx) {
      const now = this.ctx.currentTime;
      if (this.engineGain) this.engineGain.gain.setTargetAtTime(0, now, 0.05);
      if (this.sirenGain) this.sirenGain.gain.setTargetAtTime(0, now, 0.05);
      if (this.ambientGain) this.ambientGain.gain.setTargetAtTime(0, now, 0.08);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public playGunshot(weaponId: WeaponId, distanceRatio = 0): void {
    if (this.muted || !this.ctx || !this.noiseBuffer) return;
    const atten = Math.max(0.06, 1 - distanceRatio * 0.9);
    const now = this.ctx.currentTime;

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = weaponId === 'm24' ? 'bandpass' : 'lowpass';
    const baseFreq = weaponId === 'mp5' ? 1900 : weaponId === 'm870' ? 950 : weaponId === 'm24' ? 1350 : 1400;
    filter.frequency.setValueAtTime(baseFreq * (0.7 + 0.3 * atten), now);
    filter.frequency.exponentialRampToValueAtTime(180, now + (weaponId === 'm24' ? 0.36 : 0.16));

    const gain = this.ctx.createGain();
    const peak = (weaponId === 'm24' ? 0.42 : weaponId === 'm870' ? 0.38 : weaponId === 'mp5' ? 0.2 : 0.28) * atten * this.volume;
    const dur = weaponId === 'm24' ? 0.42 : weaponId === 'm870' ? 0.28 : 0.14;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, peak), now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(now);
    noise.stop(now + dur + 0.02);

    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    const startHz = weaponId === 'mp5' ? 190 : weaponId === 'm870' ? 115 : weaponId === 'm24' ? 145 : 155;
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.09);

    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(Math.max(0.001, peak * 0.65), now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(oscGain);
    oscGain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playFootstep(surface: FootstepSurface, sprinting: boolean, crouching: boolean): void {
    if (this.muted || this.volume <= 0.02 || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    this.footAlternation = 1 - this.footAlternation;
    const jitter = this.footAlternation === 0 ? 0.94 : 1.07;
    const stanceScale = (crouching ? 0.42 : sprinting ? 1.24 : 0.9) * this.volume;

    if (surface === 'water') {
      const splash = this.ctx.createBufferSource();
      splash.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(1.8, now);
      filter.frequency.setValueAtTime(480 * jitter, now);
      filter.frequency.exponentialRampToValueAtTime(1350, now + 0.13);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.095 * stanceScale, now + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

      splash.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      splash.start(now);
      splash.stop(now + 0.17);
      return;
    }

    // Crisp noise scuff / click layer
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = surface === 'grass' ? 'bandpass' : 'bandpass';
    const centerHz =
      surface === 'indoor' ? 1280 * jitter : surface === 'road' ? 760 * jitter : 1680 * jitter;
    filter.Q.setValueAtTime(surface === 'indoor' ? 2.4 : surface === 'road' ? 1.4 : 1.1, now);
    filter.frequency.setValueAtTime(centerHz, now);

    const nGain = this.ctx.createGain();
    const nPeak = (surface === 'indoor' ? 0.058 : surface === 'road' ? 0.05 : 0.036) * stanceScale;
    const nDur = surface === 'grass' ? 0.075 : 0.048;
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(Math.max(0.001, nPeak), now + 0.006);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + nDur);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.ctx.destination);
    noise.start(now);
    noise.stop(now + nDur + 0.02);

    // Subtle heel impact thud
    const thud = this.ctx.createOscillator();
    thud.type = 'triangle';
    const thudStart = surface === 'indoor' ? 118 * jitter : surface === 'road' ? 96 * jitter : 72 * jitter;
    thud.frequency.setValueAtTime(thudStart, now);
    thud.frequency.exponentialRampToValueAtTime(36, now + 0.05);

    const tGain = this.ctx.createGain();
    const tPeak = (surface === 'indoor' ? 0.068 : surface === 'road' ? 0.056 : 0.038) * stanceScale;
    tGain.gain.setValueAtTime(Math.max(0.001, tPeak), now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

    thud.connect(tGain);
    tGain.connect(this.ctx.destination);
    thud.start(now);
    thud.stop(now + 0.065);
  }

  public playJumpLand(surface: FootstepSurface): void {
    if (this.muted || this.volume <= 0.02 || !this.ctx) return;
    this.playFootstep(surface, true, false);
    const ctx = this.ctx;
    window.setTimeout(() => {
      if (this.ctx === ctx && !this.muted) {
        this.playFootstep(surface, true, false);
      }
    }, 45);
  }

  public playCarHorn(kind: string, distanceRatio = 0): void {
    if (this.muted || this.volume <= 0.02 || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (distanceRatio === 0 && now - this.lastHornAt < 0.24) return;
    if (distanceRatio === 0) this.lastHornAt = now;

    const atten = Math.max(0.08, 1 - distanceRatio * 0.88);
    const isHeavy = kind === 'truck' || kind === 'pickup' || kind === 'suv' || kind === 'van';
    const isSport = kind === 'sports' || kind === 'coupe';
    const isEmergency = kind === 'police_car' || kind === 'ambulance';

    const freqs = isHeavy
      ? [146.83, 185.0]
      : isSport
        ? [440.0, 554.37]
        : isEmergency
          ? [523.25, 659.25]
          : [349.23, 440.0];

    const dur = distanceRatio > 0 ? 0.16 : isEmergency ? 0.18 : 0.28;
    const peak = (isHeavy ? 0.09 : 0.072) * atten * this.volume;

    freqs.forEach((f) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = isHeavy ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(f, now);
      if (isEmergency) {
        osc.frequency.setValueAtTime(f * 1.18, now + 0.09);
      }
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(isHeavy ? 880 : 1750, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(Math.max(0.001, peak), now + 0.018);
      gain.gain.setValueAtTime(Math.max(0.001, peak * 0.9), now + dur - 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    });
  }

  public playTireScreech(intensity: number): void {
    if (this.muted || this.volume <= 0.02 || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    if (now - this.lastScreechAt < 0.36) return;
    this.lastScreechAt = now;

    const clamped = Math.max(0.15, Math.min(1, intensity));
    const peak = 0.085 * clamped * this.volume;

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(6.8, now);
    bp.frequency.setValueAtTime(1260 + clamped * 320, now);
    bp.frequency.linearRampToValueAtTime(1020, now + 0.24);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, peak), now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

    noise.connect(bp);
    bp.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(now);
    noise.stop(now + 0.28);
  }

  public updateSiren(active: boolean, distanceRatio: number, isAmbulance: boolean): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (active && !this.muted && this.volume > 0.02) {
      if (!this.sirenOsc || !this.sirenGain || !this.sirenLfo || !this.sirenLfoGain) {
        this.sirenOsc = this.ctx.createOscillator();
        this.sirenOsc.type = 'sawtooth';
        this.sirenOsc.frequency.setValueAtTime(680, now);

        this.sirenLfo = this.ctx.createOscillator();
        this.sirenLfo.type = 'sine';
        this.sirenLfo.frequency.setValueAtTime(1.15, now);

        this.sirenLfoGain = this.ctx.createGain();
        this.sirenLfoGain.gain.setValueAtTime(195, now);

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1450, now);

        this.sirenGain = this.ctx.createGain();
        this.sirenGain.gain.setValueAtTime(0.0001, now);

        this.sirenLfo.connect(this.sirenLfoGain);
        this.sirenLfoGain.connect(this.sirenOsc.frequency);
        this.sirenOsc.connect(filter);
        filter.connect(this.sirenGain);
        this.sirenGain.connect(this.ctx.destination);
        this.sirenOsc.start();
        this.sirenLfo.start();
      }

      const atten = Math.max(0.02, 1 - Math.min(1, distanceRatio) * 0.92);
      this.sirenOsc.frequency.setTargetAtTime(isAmbulance ? 560 : 720, now, 0.08);
      this.sirenLfo.frequency.setTargetAtTime(isAmbulance ? 0.72 : 1.35, now, 0.08);
      this.sirenGain.gain.setTargetAtTime(0.055 * atten * this.volume, now, 0.12);
    } else if (this.sirenGain) {
      this.sirenGain.gain.setTargetAtTime(0, now, 0.1);
    }
  }

  public updateAmbience(
    active: boolean,
    opts: { indoors: boolean; rainIntensity: number; inWater: boolean; speedRatio: number },
  ): void {
    if (!this.ctx || !this.ambientBuffer) return;
    const now = this.ctx.currentTime;
    if (active && !this.muted && this.volume > 0.02) {
      if (!this.ambientSource || !this.ambientFilter || !this.ambientGain) {
        this.ambientSource = this.ctx.createBufferSource();
        this.ambientSource.buffer = this.ambientBuffer;
        this.ambientSource.loop = true;

        this.ambientFilter = this.ctx.createBiquadFilter();
        this.ambientFilter.type = 'lowpass';
        this.ambientFilter.frequency.setValueAtTime(420, now);

        this.ambientGain = this.ctx.createGain();
        this.ambientGain.gain.setValueAtTime(0.0001, now);

        this.ambientSource.connect(this.ambientFilter);
        this.ambientFilter.connect(this.ambientGain);
        this.ambientGain.connect(this.ctx.destination);
        this.ambientSource.start();
      }

      const rain = Math.max(0, Math.min(1, opts.rainIntensity));
      const baseHz = opts.inWater
        ? 340
        : rain > 0.04
          ? opts.indoors
            ? 410
            : 2150
          : opts.indoors
            ? 240
            : 360 + Math.min(1, opts.speedRatio) * 520;
      const targetGain =
        (rain > 0.04
          ? (opts.indoors ? 0.026 : 0.068) * rain + 0.012
          : opts.inWater
            ? 0.032
            : opts.indoors
              ? 0.008
              : 0.016 + Math.min(1, opts.speedRatio) * 0.025) * this.volume;

      this.ambientFilter.frequency.setTargetAtTime(baseHz, now, 0.25);
      this.ambientGain.gain.setTargetAtTime(targetGain, now, 0.25);
    } else if (this.ambientGain) {
      this.ambientGain.gain.setTargetAtTime(0, now, 0.16);
    }
  }

  public playHitMarker(isHeadshot: boolean, armorHit: boolean): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = isHeadshot ? 'square' : 'sine';
    osc.frequency.setValueAtTime(isHeadshot ? 1480 : armorHit ? 620 : 980, now);
    osc.frequency.exponentialRampToValueAtTime(isHeadshot ? 480 : 320, now + 0.08);
    gain.gain.setValueAtTime(Math.max(0.001, 0.14 * this.volume), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playDamageTaken(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.14);
    gain.gain.setValueAtTime(Math.max(0.001, 0.18 * this.volume), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playReloadClick(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    [0, 0.18].forEach((offset, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(i === 0 ? 520 : 860, now + offset);
      osc.frequency.exponentialRampToValueAtTime(180, now + offset + 0.045);
      gain.gain.setValueAtTime(Math.max(0.001, 0.12 * this.volume), now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.055);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.06);
    });
  }

  public playPing(isEnemy = false): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isEnemy ? 1240 : 820, now);
    osc.frequency.setValueAtTime(isEnemy ? 1680 : 1080, now + 0.06);
    gain.gain.setValueAtTime(Math.max(0.001, 0.1 * this.volume), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.23);
  }

  public playAirdropHorn(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(108, now);
    osc.frequency.linearRampToValueAtTime(84, now + 1.4);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, 0.08 * this.volume), now + 0.35);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 1.55);
  }

  public playHealComplete(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      gain.gain.setValueAtTime(Math.max(0.001, 0.08 * this.volume), now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.18);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.2);
    });
  }

  public playDoorKnock(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    [0, 0.16, 0.34].forEach((offset) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(165, now + offset);
      osc.frequency.exponentialRampToValueAtTime(68, now + offset + 0.075);
      gain.gain.setValueAtTime(Math.max(0.001, 0.24 * this.volume), now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.09);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.1);
    });
  }

  public playPhoneRing(): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    [0, 0.13, 0.34, 0.47].forEach((offset, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(i % 2 === 0 ? 784 : 1046.5, now + offset);
      gain.gain.setValueAtTime(Math.max(0.001, 0.11 * this.volume), now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.11);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.12);
    });
  }

  public updateVehicleEngine(active: boolean, speedRatio: number): void {
    if (!this.ctx) return;
    if (active && !this.muted && this.volume > 0.02) {
      if (!this.engineOsc || !this.engineGain) {
        this.engineOsc = this.ctx.createOscillator();
        this.engineGain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(220, this.ctx.currentTime);
        this.engineOsc.type = 'sawtooth';
        this.engineOsc.frequency.setValueAtTime(58, this.ctx.currentTime);
        this.engineGain.gain.setValueAtTime(0.001, this.ctx.currentTime);
        this.engineOsc.connect(filter);
        filter.connect(this.engineGain);
        this.engineGain.connect(this.ctx.destination);
        this.engineOsc.start();
      }
      const now = this.ctx.currentTime;
      const sr = Math.min(1, Math.max(0, speedRatio));
      this.engineOsc.frequency.setTargetAtTime(52 + sr * 86, now, 0.08);
      this.engineGain.gain.setTargetAtTime((0.055 + sr * 0.04) * this.volume, now, 0.08);
    } else if (this.engineGain) {
      this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
    }
  }

  public dispose(): void {
    [this.engineOsc, this.sirenOsc, this.sirenLfo, this.ambientSource].forEach((node) => {
      if (!node) return;
      try {
        node.stop();
      } catch {
        // ignore already stopped
      }
    });
    this.engineOsc = null;
    this.engineGain = null;
    this.sirenOsc = null;
    this.sirenLfo = null;
    this.sirenLfoGain = null;
    this.sirenGain = null;
    this.ambientSource = null;
    this.ambientFilter = null;
    this.ambientGain = null;
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
