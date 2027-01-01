import { useEffect, useRef } from 'react';
import { MAPS } from '../game/constants';
import { HudSnapshot } from '../game/types';
import { riverCenterZ } from '../game/world';

interface MinimapProps {
  snap: HudSnapshot;
}

export function Minimap({ snap }: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const mapCfg = MAPS[snap.mapId];
    const size = 152;
    const half = size / 2;
    const scale = half / snap.worldRadius;

    ctx.clearRect(0, 0, size, size);

    // Water background
    ctx.fillStyle = mapCfg.id === 'desert' ? '#3d2a24' : mapCfg.id === 'alpine' ? '#243c4d' : mapCfg.id === 'vice_city' ? '#123e54' : '#1b3540';
    ctx.fillRect(0, 0, size, size);

    // Island / Basin base shape tinted to map biome
    ctx.fillStyle = mapCfg.id === 'desert' ? '#a66d48' : mapCfg.id === 'alpine' ? '#626c73' : mapCfg.id === 'rooppur' ? '#485c44' : mapCfg.id === 'hatirjheel' ? '#3d6340' : mapCfg.id === 'vice_city' ? '#49584a' : '#3a5934';
    ctx.beginPath();
    ctx.arc(half, half, snap.worldRadius * 0.89 * scale, 0, Math.PI * 2);
    ctx.fill();

    // Winding River / Canal / Oasis
    if (mapCfg.riverEnabled) {
      ctx.strokeStyle = mapCfg.id === 'desert' ? '#228fa1' : mapCfg.id === 'alpine' ? '#285f78' : '#266b85';
      ctx.lineWidth = Math.max(4, mapCfg.riverWidth * 1.45 * scale);
      ctx.beginPath();
      for (let x = -snap.worldRadius * 0.86; x <= snap.worldRadius * 0.86; x += 8) {
        const rz = riverCenterZ(x, mapCfg);
        const mx = half + x * scale;
        const my = half + rz * scale;
        if (x === -snap.worldRadius * 0.86) ctx.moveTo(mx, my);
        else ctx.lineTo(mx, my);
      }
      ctx.stroke();
    }

    // Roads per distinct biome
    ctx.strokeStyle = mapCfg.id === 'desert' ? 'rgba(218, 198, 178, 0.5)' : 'rgba(202, 206, 208, 0.58)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    if (mapCfg.id === 'alpine') {
      // Metro City grid
      [0, -92, 92].forEach((rx) => {
        ctx.moveTo(half + rx * scale, half - 175 * scale);
        ctx.lineTo(half + rx * scale, half + 178 * scale);
      });
      [26, 102, -108].forEach((rz) => {
        ctx.moveTo(half - 165 * scale, half + rz * scale);
        ctx.lineTo(half + 165 * scale, half + rz * scale);
      });
    } else if (mapCfg.id === 'rooppur') {
      // Rooppur NPP Boulevard Grid
      [-12, 84].forEach((rx) => {
        ctx.moveTo(half + rx * scale, half - 196 * scale);
        ctx.lineTo(half + rx * scale, half + 198 * scale);
      });
      [26, 112, -104].forEach((rz) => {
        ctx.moveTo(half - 168 * scale, half + rz * scale);
        ctx.lineTo(half + 168 * scale, half + rz * scale);
      });
    } else if (mapCfg.id === 'hatirjheel') {
      [-10, 88].forEach((rx) => {
        ctx.moveTo(half + rx * scale, half - 196 * scale);
        ctx.lineTo(half + rx * scale, half + 198 * scale);
      });
      [42, 118, -110].forEach((rz) => {
        ctx.moveTo(half - 170 * scale, half + rz * scale);
        ctx.lineTo(half + 170 * scale, half + rz * scale);
      });
    } else if (mapCfg.id === 'vice_city') {
      [-12, 92, -124].forEach((rx) => {
        ctx.moveTo(half + rx * scale, half - 205 * scale);
        ctx.lineTo(half + rx * scale, half + 205 * scale);
      });
      [44, 122, -114].forEach((rz) => {
        ctx.moveTo(half - 205 * scale, half + rz * scale);
        ctx.lineTo(half + 205 * scale, half + rz * scale);
      });
    } else if (mapCfg.id === 'desert') {
      ctx.moveTo(half, half - 185 * scale);
      ctx.lineTo(half, half + 188 * scale);
      ctx.moveTo(half - 165 * scale, half + 42 * scale);
      ctx.lineTo(half + 165 * scale, half + 42 * scale);
      ctx.moveTo(half - 155 * scale, half - 112 * scale);
      ctx.lineTo(half + 155 * scale, half - 112 * scale);
    } else {
      ctx.moveTo(half, half - 172 * scale);
      ctx.lineTo(half, half + 175 * scale);
      for (let x = -170; x <= 170; x += 20) {
        const y = 40 + Math.sin(x * 0.015) * 10;
        if (x === -170) ctx.moveTo(half + x * scale, half + y * scale);
        else ctx.lineTo(half + x * scale, half + y * scale);
      }
      ctx.moveTo(half - 150 * scale, half - 108 * scale);
      ctx.lineTo(half + 150 * scale, half - 108 * scale);
    }
    ctx.stroke();

    // Elevated Flyover highlight strip in Metro City
    if (mapCfg.id === 'alpine') {
      ctx.strokeStyle = '#ffd58a';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(half - 154 * scale, half + 26 * scale);
      ctx.lineTo(half + 154 * scale, half + 26 * scale);
      ctx.stroke();
    }

    // Grand Arch Bridges across river
    if (mapCfg.riverEnabled) {
      if (mapCfg.id === 'rooppur') {
        // Hardinge Bridge (rust-red) + Lalon Shah Bridge (concrete)
        const bzH = riverCenterZ(-12, mapCfg);
        ctx.fillStyle = '#c94c3c';
        ctx.fillRect(half - 12 * scale - 3.2, half + bzH * scale - 6.5, 6.4, 13);
        const bzL = riverCenterZ(84, mapCfg);
        ctx.fillStyle = '#d4d8db';
        ctx.fillRect(half + 84 * scale - 3.2, half + bzL * scale - 6.5, 6.4, 13);
      } else if (mapCfg.id === 'hatirjheel') {
        const bz1 = riverCenterZ(-10, mapCfg);
        ctx.fillStyle = '#f2f4f5';
        ctx.fillRect(half - 10 * scale - 3.4, half + bz1 * scale - 7.5, 6.8, 15);
        const bz2 = riverCenterZ(88, mapCfg);
        ctx.fillStyle = '#cfd5d8';
        ctx.fillRect(half + 88 * scale - 3.2, half + bz2 * scale - 7, 6.4, 14);
      } else if (mapCfg.id === 'vice_city') {
        const bz1 = riverCenterZ(-12, mapCfg);
        ctx.fillStyle = '#e6ebef';
        ctx.fillRect(half - 12 * scale - 3.5, half + bz1 * scale - 7.5, 7, 15);
        const bz2 = riverCenterZ(92, mapCfg);
        ctx.fillStyle = '#e6ebef';
        ctx.fillRect(half + 92 * scale - 3.5, half + bz2 * scale - 7.5, 7, 15);
      } else {
        const bz = riverCenterZ(0, mapCfg);
        ctx.fillStyle = mapCfg.id === 'desert' ? '#48e8ff' : mapCfg.id === 'alpine' ? '#d4d8db' : '#c95646';
        ctx.fillRect(half - 3.6, half + bz * scale - 6.5, 7.2, 13);
      }
    }

    // Landmark & building footprints per biome
    if (mapCfg.id === 'alpine') {
      ctx.fillStyle = 'rgba(182, 206, 224, 0.8)';
      [
        [-36, 66], [-64, 66], [36, 66], [66, 66], [-36, -80], [36, -80],
        [-126, 64], [126, 64], [-36, 134], [36, 134], [-126, -78], [126, -78],
      ].forEach(([bx, bz]) => {
        ctx.fillRect(half + bx * scale - 3, half + bz * scale - 2.6, 6, 5.2);
      });
    } else if (mapCfg.id === 'rooppur') {
      // 4 Cooling Towers (pale circles)
      ctx.fillStyle = '#d0d4d2';
      [[-92, 48], [-92, 86], [-136, 48], [-136, 86]].forEach(([cx, cz]) => {
        ctx.beginPath();
        ctx.arc(half + cx * scale, half + cz * scale, 3.2, 0, Math.PI * 2);
        ctx.fill();
      });
      // Twin Reactor Domes (white with green ring)
      [[-36, 56], [26, 56]].forEach(([rx, rz]) => {
        ctx.fillStyle = '#edf0ee';
        ctx.beginPath();
        ctx.arc(half + rx * scale, half + rz * scale, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1b6d48';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      });
      // Turbine Halls + Switchyard + Green City towers
      ctx.fillStyle = '#9aa8b0';
      [[-36, 90], [26, 90]].forEach(([tx, tz]) => {
        ctx.fillRect(half + tx * scale - 4, half + tz * scale - 2.2, 8, 4.4);
      });
      ctx.fillStyle = '#8b8372';
      ctx.fillRect(half + 132 * scale - 6, half + 68 * scale - 5, 12, 10);
      ctx.fillStyle = '#9fc4a6';
      [[-58, 152], [-24, 152], [24, 152], [58, 152], [-118, 148], [118, 148]].forEach(([gx, gz]) => {
        ctx.fillRect(half + gx * scale - 2.6, half + gz * scale - 2.2, 5.2, 4.4);
      });
      // North Helipad
      ctx.strokeStyle = '#e3b448';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(half - 12 * scale, half - 142 * scale, 3.2, 0, Math.PI * 2);
      ctx.stroke();
    } else if (mapCfg.id === 'hatirjheel') {
      // Amphitheater arc
      ctx.fillStyle = '#e8f0ed';
      const amZ = riverCenterZ(36, mapCfg) + mapCfg.riverWidth + 14;
      ctx.beginPath();
      ctx.arc(half + 36 * scale, half + amZ * scale, 4.4, 0, Math.PI);
      ctx.fill();
      // Water Taxi Ghat
      ctx.fillStyle = '#e6a825';
      const wtZ = riverCenterZ(-56, mapCfg) + mapCfg.riverWidth * 0.72;
      ctx.fillRect(half - 56 * scale - 3.5, half + wtZ * scale - 2, 7, 4);
      // Enterable Multi-floor Houses
      ctx.fillStyle = '#e6decb';
      [[-38, 76], [18, 82], [-86, 78], [126, 78], [-46, 152], [34, 152], [-42, -142], [36, -142]].forEach(([hx, hz]) => {
        ctx.fillRect(half + hx * scale - 2.6, half + hz * scale - 2.2, 5.2, 4.4);
      });
      // Glass Towers
      ctx.fillStyle = '#8cb7d1';
      [[-92, -144], [122, -140], [128, 152], [-118, 148]].forEach(([tx, tz]) => {
        ctx.fillRect(half + tx * scale - 3.4, half + tz * scale - 3, 6.8, 6);
      });
    } else if (mapCfg.id === 'vice_city') {
      // Airport Runway strip
      const rx1 = half + 42 * scale;
      const rx2 = half + 218 * scale;
      const ry = half + 178 * scale;
      ctx.fillStyle = '#2b3036';
      ctx.fillRect(rx1, ry - 4.5, rx2 - rx1, 9);
      ctx.strokeStyle = '#e8c456';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(rx1 + 2, ry);
      ctx.lineTo(rx2 - 2, ry);
      ctx.stroke();
      ctx.setLineDash([]);

      // City skyline blocks
      ctx.fillStyle = 'rgba(170, 198, 214, 0.72)';
      [
        [34, 152], [-156, 82], [148, -94], [-154, -92],
      ].forEach(([bx, bz]) => {
        ctx.fillRect(half + bx * scale - 3, half + bz * scale - 2.6, 6, 5.2);
      });

      // Key Landmarks: Bank (B), Deposit (D), Safe House (H), Police (P)
      const drawBadge = (wx: number, wz: number, bg: string, fg: string, label: string) => {
        const lx = half + wx * scale;
        const ly = half + wz * scale;
        ctx.fillStyle = bg;
        ctx.fillRect(lx - 4.5, ly - 4.5, 9, 9);
        ctx.fillStyle = fg;
        ctx.font = 'bold 7px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, lx, ly + 0.4);
      };
      drawBadge(34, 80, '#d98a2b', '#111613', 'B');
      drawBadge(144, 80, '#3ca367', '#ffffff', 'D');
      drawBadge(-68, 80, '#3897c9', '#ffffff', 'H');
      drawBadge(-68, -148, '#264b8c', '#ff7b72', 'P');
      drawBadge(142, -148, '#264b8c', '#ff7b72', 'P');
      drawBadge(-68, 158, '#264b8c', '#ff7b72', 'P');
    } else if (mapCfg.id === 'desert') {
      ctx.fillStyle = 'rgba(72, 232, 255, 0.78)';
      [
        [-32, 20], [34, 22], [-36, 78], [36, 78], [-92, 16], [94, 18], [-34, -88], [34, -88], [0, 146],
      ].forEach(([bx, bz]) => {
        ctx.beginPath();
        ctx.arc(half + bx * scale, half + bz * scale, 2.8, 0, Math.PI * 2);
        ctx.fill();
      });
    } else {
      ctx.fillStyle = 'rgba(222, 198, 162, 0.84)';
      [
        [-26, 20], [26, 18], [-32, 66], [30, 68], [-82, 22], [82, 24],
        [-28, -90], [28, -90], [-84, -92], [84, -92], [-38, 136], [38, 136],
      ].forEach(([bx, bz]) => {
        ctx.fillRect(half + bx * scale - 2.2, half + bz * scale - 1.8, 4.4, 3.6);
      });
      // Mosque dome marker + wooden river ghat
      ctx.fillStyle = '#48a87c';
      ctx.beginPath();
      ctx.arc(half, half - 148 * scale, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }

    if (!(mapCfg.id === 'vice_city' && !snap.isMultiplayer)) {
      // Current shrinking storm zone circle
      ctx.strokeStyle = snap.zoneShrinking ? '#58c4ff' : '#4b8bbe';
      ctx.lineWidth = snap.zoneShrinking ? 2.4 : 1.8;
      ctx.beginPath();
      ctx.arc(
        half + snap.zoneCenterX * scale,
        half + snap.zoneCenterZ * scale,
        snap.zoneRadius * scale,
        0,
        Math.PI * 2,
      );
      ctx.stroke();

      // Next safe zone circle
      ctx.strokeStyle = 'rgba(245, 249, 252, 0.82)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(
        half + snap.nextZoneCenterX * scale,
        half + snap.nextZoneCenterZ * scale,
        snap.nextZoneRadius * scale,
        0,
        Math.PI * 2,
      );
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Entities
    for (const ent of snap.minimapEntities) {
      const ex = half + ent.x * scale;
      const ey = half + ent.z * scale;
      if (ent.kind === 'vehicle') {
        ctx.fillStyle = '#d4dbd6';
        ctx.fillRect(ex - 2.2, ey - 2.2, 4.4, 4.4);
      } else if (ent.kind === 'ambulance') {
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(ex - 3.2, ey - 3.2, 6.4, 6.4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ex - 0.8, ey - 2.2, 1.6, 4.4);
        ctx.fillRect(ex - 2.2, ey - 0.8, 4.4, 1.6);
      } else if (ent.kind === 'hospital') {
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(ex - 5, ey - 5, 10, 10);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ex - 1.2, ey - 3.4, 2.4, 6.8);
        ctx.fillRect(ex - 3.4, ey - 1.2, 6.8, 2.4);
      } else if (ent.kind === 'bank') {
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(ex - 4.8, ey - 4.8, 9.6, 9.6);
        ctx.fillStyle = '#111613';
        ctx.font = 'bold 7px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('৳', ex, ey + 0.5);
      } else if (ent.kind === 'atm') {
        ctx.fillStyle = '#0ea5e9';
        ctx.beginPath();
        ctx.arc(ex, ey, 2.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (ent.kind === 'mobile_shop') {
        ctx.fillStyle = '#06b6d4';
        ctx.fillRect(ex - 3.5, ey - 4.5, 7, 9);
        ctx.fillStyle = '#082f49';
        ctx.fillRect(ex - 2.2, ey - 3, 4.4, 5.2);
      } else if (ent.kind === 'gun_shop') {
        ctx.fillStyle = '#d97706';
        ctx.fillRect(ex - 4.2, ey - 4.2, 8.4, 8.4);
        ctx.fillStyle = '#111613';
        ctx.font = 'bold 7px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('G', ex, ey + 0.5);
      } else if (ent.kind === 'safehouse') {
        ctx.fillStyle = '#10b981';
        ctx.fillRect(ex - 4.4, ey - 4.4, 8.8, 8.8);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 7px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('H', ex, ey + 0.5);
      } else if (ent.kind === 'hotel') {
        ctx.fillStyle = '#a855f7';
        ctx.fillRect(ex - 4.8, ey - 4.8, 9.6, 9.6);
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 6.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('5★', ex, ey + 0.5);
      } else if (ent.kind === 'airdrop') {
        ctx.fillStyle = '#d98a2b';
        ctx.beginPath();
        ctx.moveTo(ex, ey - 4.5);
        ctx.lineTo(ex + 4.5, ey);
        ctx.lineTo(ex, ey + 4.5);
        ctx.lineTo(ex - 4.5, ey);
        ctx.closePath();
        ctx.fill();
      } else if (ent.kind === 'ping') {
        ctx.strokeStyle = ent.pingType === 'enemy' ? '#dc4c3e' : '#d98a2b';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(ex, ey, 4.5, 0, Math.PI * 2);
        ctx.stroke();
      } else if (ent.kind === 'ally') {
        ctx.fillStyle = '#4b8bbe';
        ctx.beginPath();
        ctx.arc(ex, ey, 2.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (ent.kind === 'enemy') {
        ctx.fillStyle = 'rgba(220, 76, 62, 0.82)';
        ctx.beginPath();
        ctx.arc(ex, ey, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Player cone & marker
    const px = half + snap.playerX * scale;
    const py = half + snap.playerZ * scale;
    const lookX = -Math.sin(snap.playerYaw);
    const lookZ = -Math.cos(snap.playerYaw);
    const heading = Math.atan2(lookZ, lookX);

    ctx.fillStyle = 'rgba(217, 138, 43, 0.28)';
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.arc(px, py, 20, heading - 0.45, heading + 0.45);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#edf0ec';
    ctx.beginPath();
    ctx.arc(px, py, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }, [snap]);

  return (
    <div className="bg-[#111613]/90 border border-white/15 rounded-md p-1.5">
      <div className="flex items-center justify-between text-[11px] text-[#b7c0ba] px-1 pb-1 font-display tabular-nums">
        <span>{snap.mapName}</span>
        <span>{snap.headingDeg}°</span>
      </div>
      <canvas
        ref={canvasRef}
        width={152}
        height={152}
        className="block w-[132px] h-[132px] md:w-[152px] md:h-[152px] rounded-sm border border-white/10"
      />
    </div>
  );
}
