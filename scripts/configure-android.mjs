import fs from 'node:fs';
import path from 'node:path';

const manifestPath = path.resolve('android/app/src/main/AndroidManifest.xml');

if (!fs.existsSync(manifestPath)) {
  console.log('AndroidManifest.xml not found, skipping patch.');
  process.exit(0);
}

let manifest = fs.readFileSync(manifestPath, 'utf8');

// Ensure landscape orientation and hardware-accelerated WebGL on MainActivity
if (!manifest.includes('android:screenOrientation')) {
  manifest = manifest.replace(
    /<activity\b/,
    '<activity\n            android:screenOrientation="sensorLandscape"',
  );
}

if (!manifest.includes('android:hardwareAccelerated')) {
  manifest = manifest.replace(
    /<application\b/,
    '<application\n        android:hardwareAccelerated="true"',
  );
}

const neededPermissions = [
  'android.permission.INTERNET',
  'android.permission.ACCESS_NETWORK_STATE',
  'android.permission.WAKE_LOCK',
];

for (const perm of neededPermissions) {
  if (!manifest.includes(perm)) {
    manifest = manifest.replace(
      '</manifest>',
      `    <uses-permission android:name="${perm}" />\n</manifest>`,
    );
  }
}

fs.writeFileSync(manifestPath, manifest, 'utf8');
console.log('Configured AndroidManifest.xml for landscape WebGL gameplay.');
