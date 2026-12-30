import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Bluetooth,
  Check,
  Copy,
  Cpu,
  Map as MapIcon,
  Network,
  Radio,
  Router,
  ShieldAlert,
  Wifi,
} from 'lucide-react';
import { CODE_BLUEPRINTS, CONNECTION_SPECS, WEAPON_ORDER, WEAPONS } from '../game/constants';
import { ConnectionMode } from '../game/types';

export function BlueprintHub() {
  const [connMode, setConnMode] = useState<ConnectionMode>('hotspot');
  const [players, setPlayers] = useState(16);
  const [tickRate, setTickRate] = useState(20);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [hostName, setHostName] = useState('MahiHost-BD');
  const [roomPin, setRoomPin] = useState('4821');
  const [mapSeed, setMapSeed] = useState('77412');
  const [qrUrl, setQrUrl] = useState<string>('');
  const [activeCodeId, setActiveCodeId] = useState(CODE_BLUEPRINTS[0].id);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const spec = CONNECTION_SPECS.find((s) => s.id === connMode) ?? CONNECTION_SPECS[0];
  const activeCode = CODE_BLUEPRINTS.find((c) => c.id === activeCodeId) ?? CODE_BLUEPRINTS[0];

  // Calculate realistic host-authoritative packet budget
  const budget = useMemo(() => {
    const bytesPerPlayerSnapshot = 22;
    const interestFactor = players > 12 ? 0.65 : 1.0; // Interest management culling
    const visiblePlayers = Math.max(1, Math.round((players - 1) * interestFactor));
    const snapshotKbpsPerClient = (bytesPerPlayerSnapshot * visiblePlayers * tickRate * 8) / 1000;
    const voiceKbpsPerClient = voiceEnabled && connMode !== 'bluetooth_ble' ? 14 : 0;
    const clientDownKbps = Math.round((snapshotKbpsPerClient + voiceKbpsPerClient) * 10) / 10;
    const clientUpKbps = Math.round(((20 * tickRate * 8) / 1000 + voiceKbpsPerClient * 0.35) * 10) / 10;
    const hostUploadKbps = Math.round(clientDownKbps * (players - 1) * 10) / 10;
    const overloaded = players > spec.recommendedMaxPlayers;
    const batteryLevel =
      hostUploadKbps > 2200 ? 'অতি উচ্চ (হিট সতর্কতা)' : hostUploadKbps > 900 ? 'মাঝারি–উচ্চ' : 'নিয়ন্ত্রিত ও স্থিতিশীল';

    return { clientDownKbps, clientUpKbps, hostUploadKbps, overloaded, batteryLevel, visiblePlayers };
  }, [players, tickRate, voiceEnabled, connMode, spec]);

  const joinPayload = useMemo(() => {
    const defaultIp =
      connMode === 'hotspot'
        ? '192.168.43.1'
        : connMode === 'wifi_direct'
          ? '192.168.49.1'
          : connMode === 'wifi_lan'
            ? '192.168.1.42'
            : 'BLE://0000DEAD';
    return JSON.stringify(
      {
        game: 'ANOMAH_WAR',
        creator: 'Mahi Muhtasim',
        v: 1,
        host: hostName,
        mode: connMode,
        ip: defaultIp,
        port: 7777,
        pin: roomPin,
        seed: Number(mapSeed) || 77412,
        max: players,
        tick: tickRate,
        voice: voiceEnabled && connMode !== 'bluetooth_ble',
      },
      null,
      2,
    );
  }, [connMode, hostName, roomPin, mapSeed, players, tickRate, voiceEnabled]);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(joinPayload, {
      margin: 1,
      width: 184,
      color: { dark: '#111613', light: '#edf0ec' },
    })
      .then((url) => {
        if (active) setQrUrl(url);
      })
      .catch(() => {
        if (active) setQrUrl('');
      });
    return () => {
      active = false;
    };
  }, [joinPayload]);

  const copyText = (key: string, text: string) => {
    void navigator.clipboard.writeText(text);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1600);
  };

  const renderModeIcon = (id: ConnectionMode) => {
    if (id === 'hotspot') return <Radio className="w-4 h-4" />;
    if (id === 'wifi_lan') return <Router className="w-4 h-4" />;
    if (id === 'wifi_direct') return <Wifi className="w-4 h-4" />;
    return <Bluetooth className="w-4 h-4" />;
  };

  return (
    <div className="h-[calc(100vh-56px)] overflow-y-auto bg-[#111613] text-[#edf0ec]">
      <div className="max-w-[1160px] mx-auto px-5 md:px-8 py-8 space-y-10">
        {/* Intro Header */}
        <section className="border-b border-white/10 pb-6">
          <div className="text-xs text-[#d98a2b] font-medium mb-2">
            Anomah War · তৈরি কারক: Mahi Muhtasim · অফলাইন মাল্টিপ্লেয়ার আর্কিটেকচার
          </div>
          <h1 className="font-display text-3xl md:text-4xl font-bold text-balance">
            ইন্টারনেট ছাড়াই মোবাইল ব্যাটেল রয়্যাল নেটওয়ার্ক পরিকল্পনা
          </h1>
          <p className="mt-2.5 text-[15px] text-[#c0c8c2] max-w-3xl leading-relaxed">
            একটি মোবাইল ফোনকে অথরিটেটিভ হোস্ট সার্ভার বানিয়ে ওয়াইফাই, হটস্পট, ওয়াইফাই ডিরেক্ট ও ব্লুটুথের বাস্তবসম্মত হাইব্রিড সমন্বয়ে কীভাবে ২–১৫ ms পিংয়ে হার্ডকোর ব্যাটেল রয়্যাল তৈরি করবেন তার সম্পূর্ণ ইঞ্জিনিয়ারিং গাইড, লাইভ ব্যান্ডউইথ ক্যালকুলেটর এবং QR জয়েন টোকেন জেনারেটর।
          </p>
        </section>

        {/* 1. Hybrid 4-Mode Connection Stack */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-display text-2xl font-bold flex items-center gap-2">
              <Network className="w-5 h-5 text-[#d98a2b]" />
              <span>০১. চার-স্তরবিশিষ্ট অফলাইন সংযোগ মডেল</span>
            </h2>
            <div className="flex flex-wrap items-center gap-1 p-1 bg-white/5 rounded-md border border-white/10">
              {CONNECTION_SPECS.map((cs) => (
                <button
                  key={cs.id}
                  type="button"
                  onClick={() => setConnMode(cs.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                    connMode === cs.id
                      ? 'bg-[#d98a2b] text-[#111613]'
                      : 'text-[#c0c8c2] hover:text-white'
                  }`}
                >
                  {renderModeIcon(cs.id)}
                  <span>{cs.shortTitle}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-[#161c18] border border-white/10 rounded-md p-5 space-y-4">
              <div>
                <h3 className="font-display text-xl font-bold text-[#edf0ec]">{spec.title}</h3>
                <p className="mt-1 text-sm text-[#c0c8c2]">{spec.roleInHybrid}</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-white/10 text-sm">
                <div>
                  <div className="text-xs text-[#98a39b]">সাবনেট / ইন্টারফেস</div>
                  <div className="font-mono-tech text-xs text-[#edf0ec] mt-1">{spec.subnet}</div>
                </div>
                <div>
                  <div className="text-xs text-[#98a39b]">প্রটোকল স্ট্যাক</div>
                  <div className="font-mono-tech text-xs text-[#edf0ec] mt-1">{spec.transportProtocol}</div>
                </div>
                <div>
                  <div className="text-xs text-[#98a39b]">ভয়েস চ্যাট (PTT)</div>
                  <div className="text-[#edf0ec] mt-1">{spec.voiceSupport}</div>
                </div>
                <div>
                  <div className="text-xs text-[#98a39b]">ব্যাটারি খরচ</div>
                  <div className="text-[#edf0ec] mt-1">{spec.batteryImpact}</div>
                </div>
              </div>

              <div className="pt-3 border-t border-white/10 grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <div className="text-xs font-semibold text-[#5aa66c] mb-2">সংযোগ ধাপসমূহ</div>
                  <ol className="space-y-2 text-sm text-[#c7cfc9] list-decimal list-inside">
                    {spec.setupSteps.map((step, i) => (
                      <li key={i} className="leading-snug">{step}</li>
                    ))}
                  </ol>
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#dc4c3e] mb-2">বাস্তব সীমাবদ্ধতা</div>
                  <ul className="space-y-2 text-sm text-[#c7cfc9] list-disc list-inside">
                    {spec.limitations.map((lim, i) => (
                      <li key={i} className="leading-snug">{lim}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* Key stats sidebar */}
            <div className="bg-[#161c18] border border-white/10 rounded-md p-5 flex flex-col justify-between gap-4">
              <div className="space-y-4 tabular-nums">
                <div>
                  <div className="text-xs text-[#98a39b]">সর্বোচ্চ সুপারিশকৃত প্লেয়ার</div>
                  <div className="font-display text-3xl font-bold text-[#d98a2b] mt-0.5">
                    {spec.recommendedMaxPlayers} জন
                  </div>
                </div>
                <div className="border-t border-white/10 pt-3">
                  <div className="text-xs text-[#98a39b]">অনুমিত অফলাইন পিং</div>
                  <div className="font-display text-2xl font-bold text-[#edf0ec] mt-0.5">
                    {spec.expectedPingMs}
                  </div>
                </div>
                <div className="border-t border-white/10 pt-3">
                  <div className="text-xs text-[#98a39b]">প্রস্তাবিত টিক-রেট</div>
                  <div className="font-display text-2xl font-bold text-[#4b8bbe] mt-0.5">
                    {spec.tickRateHz} Hz
                  </div>
                </div>
              </div>
              <div className="pt-3 border-t border-white/10 text-xs text-[#b7c0ba] leading-relaxed">
                টিপস: একক Bluetooth-এ বড় ব্যাটেল রয়্যাল সম্ভব নয়। তাই BLE কেবল কাছের বন্ধুদের খুঁজে রুম PIN বিনিময় করবে, আর মূল ম্যাচ স্বয়ংক্রিয়ভাবে Hotspot/WiFi-এ চলবে।
              </div>
            </div>
          </div>
        </section>

        {/* 2. Packet Budget Calculator + Live QR Join Token */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Bandwidth Calculator */}
          <div className="bg-[#161c18] border border-white/10 rounded-md p-5 space-y-5">
            <h2 className="font-display text-xl font-bold flex items-center gap-2">
              <Cpu className="w-5 h-5 text-[#4b8bbe]" />
              <span>০২. হোস্ট ব্যান্ডউইথ ও ব্যাটারি ক্যালকুলেটর</span>
            </h2>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs mb-1.5 tabular-nums">
                  <span className="text-[#c0c8c2]">মোট প্লেয়ার সংখ্যা</span>
                  <span className="font-display font-bold text-[#edf0ec]">{players} জন</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={32}
                  value={players}
                  onChange={(e) => setPlayers(Number(e.target.value))}
                  className="w-full accent-[#d98a2b] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5 tabular-nums">
                  <span className="text-[#c0c8c2]">হোস্ট স্ন্যাপশট টিক-রেট (Hz)</span>
                  <span className="font-display font-bold text-[#edf0ec]">{tickRate} Hz</span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[15, 20, 30, 60].map((hz) => (
                    <button
                      key={hz}
                      type="button"
                      onClick={() => setTickRate(hz)}
                      className={`py-1.5 text-xs font-display font-semibold rounded border cursor-pointer transition-colors ${
                        tickRate === hz
                          ? 'bg-[#4b8bbe] text-white border-[#4b8bbe]'
                          : 'bg-white/5 text-[#c0c8c2] border-white/10 hover:text-white'
                      }`}
                    >
                      {hz} Hz
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center justify-between py-2 border-t border-b border-white/10 cursor-pointer text-sm">
                <span className="text-[#c7cfc9]">স্কোয়াড ভয়েস চ্যাট (Opus 14 kbps PTT)</span>
                <input
                  type="checkbox"
                  checked={voiceEnabled}
                  onChange={(e) => setVoiceEnabled(e.target.checked)}
                  className="w-4 h-4 accent-[#d98a2b]"
                />
              </label>
            </div>

            <div className="grid grid-cols-3 gap-3 tabular-nums">
              <div className="bg-black/25 rounded p-3 border border-white/8">
                <div className="text-[11px] text-[#98a39b]">হোস্ট আপলোড</div>
                <div className="font-display text-lg font-bold text-[#d98a2b] mt-0.5">{budget.hostUploadKbps} KB/s</div>
              </div>
              <div className="bg-black/25 rounded p-3 border border-white/8">
                <div className="text-[11px] text-[#98a39b]">ক্লায়েন্ট ডাউনলোড</div>
                <div className="font-display text-lg font-bold text-[#edf0ec] mt-0.5">{budget.clientDownKbps} KB/s</div>
              </div>
              <div className="bg-black/25 rounded p-3 border border-white/8">
                <div className="text-[11px] text-[#98a39b]">ক্লায়েন্ট আপলোড</div>
                <div className="font-display text-lg font-bold text-[#5aa66c] mt-0.5">{budget.clientUpKbps} KB/s</div>
              </div>
            </div>

            <div className="text-xs text-[#b7c0ba] flex items-start gap-2">
              {budget.overloaded && <ShieldAlert className="w-4 h-4 text-[#dc4c3e] shrink-0 mt-0.5" />}
              <span>
                {budget.overloaded
                  ? `সতর্কতা: ${spec.shortTitle} মোডে সর্বোচ্চ ${spec.recommendedMaxPlayers} জন সুপারিশকৃত। ${players} জনের জন্য একই ওয়াইফাই LAN বা মোবাইল হটস্পট ব্যবহার করুন।`
                  : `ব্যাটারি লোড: ${budget.batteryLevel}। ইন্টারেস্ট ম্যানেজমেন্ট চালু থাকায় প্রতি ক্লায়েন্ট কেবল নিকটবর্তী ${budget.visiblePlayers} জন প্লেয়ারের আপডেট পাবে।`}
              </span>
            </div>
          </div>

          {/* Real Scannable QR Join Token Generator */}
          <div className="bg-[#161c18] border border-white/10 rounded-md p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold">০৩. অফলাইন QR জয়েন টোকেন জেনারেটর</h2>
              <button
                type="button"
                onClick={() => copyText('json', joinPayload)}
                className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-white/8 hover:bg-white/15 rounded border border-white/12 cursor-pointer"
              >
                {copiedKey === 'json' ? <Check className="w-3.5 h-3.5 text-[#5aa66c]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'json' ? 'কপি হয়েছে' : 'JSON কপি'}</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-xs">
              <div>
                <label className="text-[#98a39b] block mb-1">হোস্ট নাম</label>
                <input
                  value={hostName}
                  onChange={(e) => setHostName(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-black/35 border border-white/15 rounded text-[#edf0ec] focus:outline-none focus:border-[#d98a2b]"
                />
              </div>
              <div>
                <label className="text-[#98a39b] block mb-1">রুম PIN</label>
                <input
                  value={roomPin}
                  maxLength={6}
                  onChange={(e) => setRoomPin(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-black/35 border border-white/15 rounded text-[#edf0ec] font-mono-tech focus:outline-none focus:border-[#d98a2b]"
                />
              </div>
              <div>
                <label className="text-[#98a39b] block mb-1">ম্যাপ সিড</label>
                <input
                  value={mapSeed}
                  onChange={(e) => setMapSeed(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-black/35 border border-white/15 rounded text-[#edf0ec] font-mono-tech focus:outline-none focus:border-[#d98a2b]"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4 pt-2">
              {qrUrl && (
                <img
                  src={qrUrl}
                  alt="Offline Match Join QR Code"
                  className="w-36 h-36 rounded border border-white/20 shrink-0 bg-[#edf0ec] p-1"
                />
              )}
              <pre className="flex-1 w-full bg-black/40 border border-white/10 rounded p-3 text-[11px] font-mono-tech text-[#c7cfc9] overflow-x-auto max-h-36">
                {joinPayload}
              </pre>
            </div>
          </div>
        </section>

        {/* 3. Engine & Native Radio Code Blueprints */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-bold">০৪. Godot 4, Unity 6 ও Android নেটিভ কোড ব্লুপ্রিন্ট</h2>
            <div className="flex flex-wrap items-center gap-1 p-1 bg-white/5 rounded-md border border-white/10">
              {CODE_BLUEPRINTS.map((cb) => (
                <button
                  key={cb.id}
                  type="button"
                  onClick={() => setActiveCodeId(cb.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded cursor-pointer transition-colors whitespace-nowrap ${
                    activeCodeId === cb.id ? 'bg-[#d98a2b] text-[#111613] font-semibold' : 'text-[#c0c8c2] hover:text-white'
                  }`}
                >
                  {cb.engine}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-[#161c18] border border-white/10 rounded-md overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
              <div>
                <div className="font-display font-bold text-[#edf0ec]">{activeCode.title}</div>
                <div className="text-xs text-[#a3aca6] mt-0.5">{activeCode.summary}</div>
              </div>
              <button
                type="button"
                onClick={() => copyText(activeCode.id, activeCode.code)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white/8 hover:bg-white/15 rounded border border-white/12 cursor-pointer shrink-0"
              >
                {copiedKey === activeCode.id ? <Check className="w-3.5 h-3.5 text-[#5aa66c]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === activeCode.id ? 'কপি হয়েছে' : 'কোড কপি'}</span>
              </button>
            </div>
            <pre className="p-4 text-xs font-mono-tech text-[#d8e0da] bg-black/45 overflow-x-auto leading-relaxed">
              <code>{activeCode.code}</code>
            </pre>
          </div>
        </section>

        {/* 4. Hardcore Weapons & Large Map Chunk Spec */}
        <section className="grid grid-cols-1 lg:grid-cols-5 gap-6 pb-8">
          <div className="lg:col-span-3 bg-[#161c18] border border-white/10 rounded-md p-5 overflow-x-auto">
            <h2 className="font-display text-xl font-bold mb-3">০৫. হার্ডকোর ব্যালিস্টিক ও ব্লিডিং ব্যালেন্স টেবিল</h2>
            <table className="w-full text-left text-xs tabular-nums">
              <thead>
                <tr className="border-b border-white/12 text-[#98a39b]">
                  <th className="py-2 pr-3 font-medium">অস্ত্র</th>
                  <th className="py-2 pr-3 font-medium">ড্যামেজ</th>
                  <th className="py-2 pr-3 font-medium">হেডশট</th>
                  <th className="py-2 pr-3 font-medium">আর্মার পেন</th>
                  <th className="py-2 pr-3 font-medium">ব্লিডিং ঝুঁকি</th>
                  <th className="py-2 font-medium">রেঞ্জ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8 text-[#d4dbd6]">
                {WEAPON_ORDER.map((id) => {
                  const w = WEAPONS[id];
                  return (
                    <tr key={id}>
                      <td className="py-2.5 pr-3 font-display font-semibold text-[#edf0ec]">
                        {w.name} <span className="text-[#98a39b] font-sans font-normal">· {w.bnCategory}</span>
                      </td>
                      <td className="py-2.5 pr-3">{w.damage}{w.pellets > 1 ? `×${w.pellets}` : ''}</td>
                      <td className="py-2.5 pr-3 text-[#d98a2b]">{w.headshotMult}×</td>
                      <td className="py-2.5 pr-3 text-[#4b8bbe]">{Math.round(w.armorPen * 100)}%</td>
                      <td className="py-2.5 pr-3 text-[#dc4c3e]">{Math.round(w.bleedChance * 100)}%</td>
                      <td className="py-2.5">{w.range}m</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="lg:col-span-2 bg-[#161c18] border border-white/10 rounded-md p-5 space-y-3">
            <h2 className="font-display text-xl font-bold flex items-center gap-2">
              <MapIcon className="w-5 h-5 text-[#5aa66c]" />
              <span>বড় ম্যাপ স্ট্রিমিং (2km × 2km)</span>
            </h2>
            <ul className="space-y-2.5 text-sm text-[#c7cfc9] leading-snug">
              <li><strong className="text-[#edf0ec]">৬৪টি চাঙ্ক গ্রিড:</strong> প্রতিটি ২৫৬মি × ২৫৬মি টাইল; প্লেয়ারের কেবল নিকটবর্তী ৩×৩ চাঙ্ক পূর্ণ ডিটেইলে র‍্যামে লোড থাকবে।</li>
              <li><strong className="text-[#edf0ec]">লো-পলি LOD ও GPU Instancing:</strong> ২০০মি+ দূরে গাছ ও বিল্ডিংয়ের সাধারণ বিলবোর্ড বা লো-পলি মেশ ব্যবহারে ৬০ FPS স্থির থাকে।</li>
              <li><strong className="text-[#edf0ec]">জিরো-অ্যাড অন-ডিভাইস ডেটা:</strong> কোনো বড় টেক্সচার ডাউনলোড ছাড়াই ভের্টেক্স-কালার ও ছোট প্রোসিডিউরাল অ্যাটলাসে APK ৫০ MB-এর নিচে রাখা যায়।</li>
              <li><strong className="text-[#edf0ec]">অফলাইন বট অপটিমাইজেশন:</strong> দূরের বটগুলো হালকা ওয়েপয়েন্ট ম্যাথে চলে; কাছাকাছি হলেই কেবল ফুল ফিজিক্স ও রে-কাস্ট চালু হয়।</li>
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
