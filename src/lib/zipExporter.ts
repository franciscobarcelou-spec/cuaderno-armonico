import JSZip from 'jszip';
import { SavedDrumPattern, SavedSong, StudioBackupPayload } from '../types/music';
import firebaseConfig from '../../firebase-applet-config.json';

const rawSourceFiles = import.meta.glob<string>(
  [
    '../../index.html',
    '../../package.json',
    '../../tsconfig.json',
    '../../vite.config.ts',
    '../../firebase.json',
    '../../.firebaserc',
    '../../metadata.json',
    '../../firebase-applet-config.json',
    '../../INSTRUCCIONES-FIREBASE-ANTIGRAVITY.md',
    '../../public/icon.svg',
    '../**/*.{ts,tsx,css}',
  ],
  { query: '?raw', import: 'default' }
);

export interface ZipPackageResult {
  blob: Blob;
  fileName: string;
  fileCount: number;
}

export async function generateFirebaseZipPackage(
  songs: SavedSong[],
  drumPatterns: SavedDrumPattern[]
): Promise<ZipPackageResult> {
  const zip = new JSZip();
  const rootFolderName = 'cuaderno-armonico-firebase';
  const root = zip.folder(rootFolderName);
  if (!root) {
    throw new Error('No se pudo inicializar el paquete ZIP.');
  }

  let fileCount = 0;

  for (const [globPath, loader] of Object.entries(rawSourceFiles)) {
    const content = await loader();
    let relativePath: string;
    if (globPath.startsWith('../../')) {
      relativePath = globPath.slice(6);
    } else if (globPath.startsWith('../')) {
      relativePath = `src/${globPath.slice(3)}`;
    } else {
      relativePath = globPath;
    }
    root.file(relativePath, content);
    fileCount += 1;
  }

  const backupPayload: StudioBackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    appName: 'Cuaderno Armónico',
    songs,
    drumPatterns,
  };
  root.file('datos-cuaderno.json', JSON.stringify(backupPayload, null, 2));
  fileCount += 1;

  const projectId = firebaseConfig.projectId || 'gen-lang-client-0632752006';
  const dateTag = new Date().toISOString().slice(0, 10);
  const fileName = `cuaderno-armonico-firebase-${dateTag}.zip`;

  if (!root.file('INSTRUCCIONES-FIREBASE-ANTIGRAVITY.md')) {
    root.file(
      'INSTRUCCIONES-FIREBASE-ANTIGRAVITY.md',
      `# Cuaderno Armónico — Paquete para Firebase Hosting\n\nProyecto configurado: \`${projectId}\`\n\n1. \`npm install --legacy-peer-deps\`\n2. \`npm run build\`\n3. \`npx firebase-tools deploy --only hosting\`\n`
    );
    fileCount += 1;
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  return { blob, fileName, fileCount };
}

export function triggerBrowserDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
