var e=`import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const DRIVE_SCOPES = ['https://www.googleapis.com/auth/drive.file'];

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
for (const scope of DRIVE_SCOPES) {
  provider.addScope(scope);
}

// Strict in-memory access token cache (never written to localStorage or sessionStorage)
let isSigningIn = false;
let cachedAccessToken: string | null = null;

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  webViewLink?: string;
}

export const initDriveAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.();
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure?.();
    }
  });
};

export const signInWithGoogleDrive = async (): Promise<{
  user: User;
  accessToken: string;
}> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('No se pudo obtener el token de acceso para Google Drive.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const getDriveAccessToken = (): string | null => cachedAccessToken;

export const signOutGoogleDrive = async (): Promise<void> => {
  await auth.signOut();
  cachedAccessToken = null;
};

export async function listAppDriveFiles(accessToken: string): Promise<DriveFileItem[]> {
  const url =
    'https://www.googleapis.com/drive/v3/files?' +
    new URLSearchParams({
      q: 'trashed = false',
      fields: 'files(id,name,mimeType,size,modifiedTime,webViewLink)',
      orderBy: 'modifiedTime desc',
      pageSize: '20',
    }).toString();

  const res = await fetch(url, {
    headers: { Authorization: \`Bearer \${accessToken}\` },
  });

  if (res.status === 401) {
    cachedAccessToken = null;
    throw new Error('UNAUTHORIZED');
  }
  if (!res.ok) {
    throw new Error(\`Error al consultar Google Drive (\${res.status})\`);
  }
  const data = (await res.json()) as { files?: DriveFileItem[] };
  return data.files ?? [];
}

export async function uploadFileToDrive(
  accessToken: string,
  blob: Blob,
  fileName: string,
  mimeType: string,
  existingFileId?: string
): Promise<DriveFileItem> {
  const metadata = existingFileId
    ? { name: fileName, mimeType }
    : {
        name: fileName,
        mimeType,
        description: 'Paquete ZIP de Cuaderno Armónico listo para Antigravity y Netlify',
      };

  const form = new FormData();
  form.append(
    'metadata',
    new Blob([JSON.stringify(metadata)], { type: 'application/json' })
  );
  form.append('file', blob, fileName);

  const endpoint = existingFileId
    ? \`https://www.googleapis.com/upload/drive/v3/files/\${encodeURIComponent(
        existingFileId
      )}?uploadType=multipart&fields=id,name,mimeType,size,modifiedTime,webViewLink\`
    : 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,size,modifiedTime,webViewLink';

  const res = await fetch(endpoint, {
    method: existingFileId ? 'PATCH' : 'POST',
    headers: {
      Authorization: \`Bearer \${accessToken}\`,
    },
    body: form,
  });

  if (res.status === 401) {
    cachedAccessToken = null;
    throw new Error('UNAUTHORIZED');
  }
  if (!res.ok) {
    throw new Error(\`No se pudo subir el archivo a Google Drive (\${res.status})\`);
  }
  return (await res.json()) as DriveFileItem;
}

export async function deleteDriveFile(accessToken: string, fileId: string): Promise<void> {
  const res = await fetch(
    \`https://www.googleapis.com/drive/v3/files/\${encodeURIComponent(fileId)}\`,
    {
      method: 'DELETE',
      headers: {
        Authorization: \`Bearer \${accessToken}\`,
      },
    }
  );
  if (res.status === 401) {
    cachedAccessToken = null;
    throw new Error('UNAUTHORIZED');
  }
  if (!res.ok && res.status !== 204) {
    throw new Error(\`No se pudo eliminar el archivo de Google Drive (\${res.status})\`);
  }
}
`;export{e as default};