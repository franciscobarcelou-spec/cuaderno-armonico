import React, { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Archive,
  CheckCircle2,
  CloudUpload,
  Download,
  ExternalLink,
  FileArchive,
  FileText,
  FolderOpen,
  HardDrive,
  Loader2,
  LogOut,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { SavedDrumPattern, SavedSong, StudioBackupPayload } from '../types/music';
import {
  DriveFileItem,
  deleteDriveFile,
  initDriveAuth,
  listAppDriveFiles,
  signInWithGoogleDrive,
  signOutGoogleDrive,
  uploadFileToDrive,
} from '../lib/googleDrive';
import { generateFirebaseZipPackage, triggerBrowserDownload } from '../lib/zipExporter';
import firebaseConfig from '../../firebase-applet-config.json';
import { PWAInstallButton } from './PWAControls';

interface ExportDriveHubProps {
  songs: SavedSong[];
  drumPatterns: SavedDrumPattern[];
  onImportBackup: (payload: StudioBackupPayload) => void;
}

const REFERENCE_PDFS = [
  {
    title: 'Fichas de escalas y acordes de guitarra (25 hojas)',
    subtitle: 'Do mayor, Do menor, quintas, sextas, séptimas, suspendidos, pentatónica y variaciones',
    href: '/assets/aistudio/fichas_escalas_y_acordes_guitarra_v8_resumen_765cf303.pdf',
  },
  {
    title: 'Todos los acordes por nota (12 hojas · 336 formas)',
    subtitle: '28 formas por cada nota de Do a Si con dedos, cejillas e inversiones',
    href: '/assets/aistudio/fichas_acordes_por_nota_v1_aaeeb2ab.pdf',
  },
  {
    title: 'Cuaderno de ritmos de batería (7 páginas)',
    subtitle: 'Guía rápida, grillas de 16 y 12 pasos, pentagramas con conteo y pentagramas libres',
    href: '/assets/aistudio/ritmos_bateria_e6a752e0.pdf',
  },
];

function formatBytes(sizeStr?: string): string {
  if (!sizeStr) return '';
  const bytes = Number(sizeStr);
  if (Number.isNaN(bytes) || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const ExportDriveHub: React.FC<ExportDriveHubProps> = ({
  songs,
  drumPatterns,
  onImportBackup,
}) => {
  const [isBuildingZip, setIsBuildingZip] = useState(false);
  const [zipSummary, setZipSummary] = useState<string | null>(null);
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Google Drive Auth & State (gated cleanly — never fake Drive items before sign-in)
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [driveFiles, setDriveFiles] = useState<DriveFileItem[]>([]);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [driveSuccess, setDriveSuccess] = useState<{ name: string; link?: string } | null>(null);
  const [driveError, setDriveError] = useState<string | null>(null);

  // Explicit confirmation dialogs for destructive / mutating Drive operations
  const [pendingDeleteFile, setPendingDeleteFile] = useState<DriveFileItem | null>(null);
  const [pendingOverwrite, setPendingOverwrite] = useState<{
    existingFile: DriveFileItem;
    blob: Blob;
    fileName: string;
  } | null>(null);

  const fetchFiles = async (token: string) => {
    setIsLoadingFiles(true);
    setDriveError(null);
    try {
      const files = await listAppDriveFiles(token);
      setDriveFiles(files);
    } catch (err) {
      if (err instanceof Error && err.message === 'UNAUTHORIZED') {
        setNeedsAuth(true);
        setAccessToken(null);
        setAuthNotice('Tu sesión de Google Drive expiró. Vuelve a iniciar sesión para continuar.');
      } else {
        setDriveError('No se pudo cargar la lista de archivos en Google Drive.');
      }
    } finally {
      setIsLoadingFiles(false);
    }
  };

  useEffect(() => {
    const unsubscribe = initDriveAuth(
      (signedInUser, token) => {
        setUser(signedInUser);
        setAccessToken(token);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
        void fetchFiles(token);
      },
      () => {
        setUser(null);
        setAccessToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    setAuthNotice(null);
    setDriveError(null);
    try {
      const result = await signInWithGoogleDrive();
      setUser(result.user);
      setAccessToken(result.accessToken);
      setNeedsAuth(false);
      await fetchFiles(result.accessToken);
    } catch {
      setAuthNotice(
        'El inicio de sesión fue cancelado o bloqueado por el navegador. Permite las ventanas emergentes e intenta nuevamente.'
      );
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleGoogleSignOut = async () => {
    await signOutGoogleDrive();
    setUser(null);
    setAccessToken(null);
    setNeedsAuth(true);
    setDriveFiles([]);
    setDriveSuccess(null);
  };

  const handleDownloadZip = async () => {
    setIsBuildingZip(true);
    setZipSummary(null);
    try {
      const { blob, fileName, fileCount } = await generateFirebaseZipPackage(songs, drumPatterns);
      triggerBrowserDownload(blob, fileName);
      setZipSummary(
        `Paquete ${fileName} descargado (${fileCount} archivos listos para Antigravity y Firebase Hosting).`
      );
    } catch {
      setZipSummary('No se pudo generar el archivo ZIP en este momento.');
    } finally {
      setIsBuildingZip(false);
    }
  };

  const handleDownloadJsonBackup = () => {
    const payload: StudioBackupPayload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      appName: 'Cuaderno Armónico',
      songs,
      drumPatterns,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    triggerBrowserDownload(blob, `respaldo-cuaderno-${new Date().toISOString().slice(0, 10)}.json`);
  };

  const handleImportJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as StudioBackupPayload;
      if (!Array.isArray(parsed.songs) || !Array.isArray(parsed.drumPatterns)) {
        throw new Error('Formato inválido');
      }
      onImportBackup(parsed);
      setImportNotice(
        `Respaldo importado: ${parsed.songs.length} canciones y ${parsed.drumPatterns.length} ritmos restaurados.`
      );
    } catch {
      setImportNotice('El archivo seleccionado no es un respaldo JSON válido de Cuaderno Armónico.');
    } finally {
      e.target.value = '';
    }
  };

  const executeDriveUpload = async (blob: Blob, fileName: string, overwriteId?: string) => {
    if (!accessToken) return;
    setIsUploading(true);
    setDriveError(null);
    setDriveSuccess(null);
    try {
      const uploaded = await uploadFileToDrive(
        accessToken,
        blob,
        fileName,
        'application/zip',
        overwriteId
      );
      setDriveSuccess({ name: uploaded.name, link: uploaded.webViewLink });
      await fetchFiles(accessToken);
    } catch (err) {
      if (err instanceof Error && err.message === 'UNAUTHORIZED') {
        setNeedsAuth(true);
        setAccessToken(null);
        setAuthNotice('Tu sesión expiró. Vuelve a iniciar sesión para subir el paquete ZIP.');
      } else {
        setDriveError('Error al subir el paquete ZIP a Google Drive. Inténtalo de nuevo.');
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handleUploadZipToDrive = async () => {
    if (!accessToken) return;
    setIsUploading(true);
    setDriveError(null);
    try {
      const { blob, fileName } = await generateFirebaseZipPackage(songs, drumPatterns);
      const existing = driveFiles.find((f) => f.name === fileName);
      if (existing) {
        // Mandatory explicit confirmation before overwriting user file on Drive
        setIsUploading(false);
        setPendingOverwrite({ existingFile: existing, blob, fileName });
        return;
      }
      await executeDriveUpload(blob, fileName);
    } catch {
      setIsUploading(false);
      setDriveError('No se pudo preparar el archivo ZIP para subir a Google Drive.');
    }
  };

  const handleConfirmDeleteDriveFile = async () => {
    if (!pendingDeleteFile || !accessToken) return;
    const target = pendingDeleteFile;
    setPendingDeleteFile(null);
    setDriveError(null);
    try {
      await deleteDriveFile(accessToken, target.id);
      setDriveFiles((prev) => prev.filter((f) => f.id !== target.id));
    } catch {
      setDriveError(`No se pudo eliminar "${target.name}" de Google Drive.`);
    }
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col gap-4 border-b border-[#E4E0D8] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#71717A]">
            Última plana · Exportación ZIP · Google Drive · Alojamiento en Firebase Hosting
          </p>
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#18181B] sm:text-3xl">
            Empaqueta tu aplicación en ZIP para Firebase Hosting y Google Drive
          </h1>
          <p className="mt-1 text-sm text-[#52525B]">
            Descarga el proyecto completo ya preconfigurado para Firebase Hosting (proyecto <span className="font-mono text-[#18181B]">{firebaseConfig.projectId}</span>) o súbelo directo a tu Google Drive para abrirlo y desplegarlo desde Antigravity.
          </p>
        </div>

        <PWAInstallButton variant="card" />
      </div>

      {/* Main 2-Column Split: Local ZIP Package + Google Drive Integration */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 items-stretch">
        {/* LEFT CARD: ZIP Export for Antigravity & Firebase Hosting */}
        <section className="flex flex-col justify-between rounded-2xl border border-[#E4E0D8] bg-white p-6 space-y-6">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#18181B] text-white shrink-0">
                <FileArchive className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-xl font-semibold text-[#18181B]">
                  Paquete ZIP para Firebase Hosting
                </h2>
                <p className="text-xs text-[#71717A]">
                  Proyecto completo preconfigurado para publicar con Firebase CLI
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[#EFECE4] bg-[#FAF9F6] p-4 space-y-2.5 text-xs text-[#3F3F46]">
              <p className="font-semibold text-[#18181B]">Contenido incluido dentro del .zip:</p>
              <ul className="space-y-1.5 list-disc pl-4">
                <li>Código fuente completo de la aplicación web + PWA instalable e íconos (<span className="font-mono">src/</span>, <span className="font-mono">public/</span>, <span className="font-mono">vite.config.ts</span>).</li>
                <li>Configuración lista para Firebase Hosting (<span className="font-mono">firebase.json</span>, <span className="font-mono">.firebaserc</span> y <span className="font-mono">firebase-applet-config.json</span>).</li>
                <li>Respaldo <span className="font-mono">datos-cuaderno.json</span> con tus <strong>{songs.length} canciones</strong> y <strong>{drumPatterns.length} ritmos de batería</strong>.</li>
                <li>Guía paso a paso <span className="font-mono">INSTRUCCIONES-FIREBASE-ANTIGRAVITY.md</span>.</li>
              </ul>
            </div>

            {zipSummary && (
              <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-700" />
                <span>{zipSummary}</span>
              </div>
            )}
          </div>

          <div className="space-y-3 pt-2 border-t border-[#EFECE4]">
            <button
              type="button"
              disabled={isBuildingZip}
              onClick={handleDownloadZip}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#18181B] px-5 py-3 text-sm font-medium text-white hover:bg-[#27272A] disabled:opacity-60 transition-colors min-h-[48px]"
            >
              {isBuildingZip ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              <span>{isBuildingZip ? 'Empaquetando archivos...' : 'Descargar paquete ZIP para Firebase'}</span>
            </button>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={handleDownloadJsonBackup}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#52525B] hover:text-[#18181B]"
              >
                <Archive className="h-3.5 w-3.5" />
                <span>Descargar solo respaldo JSON</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C83E2B] hover:underline"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Importar respaldo JSON</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportJsonFile}
                className="hidden"
              />
            </div>

            {importNotice && (
              <p className="text-xs text-[#3F3F46] bg-[#F3F1EC] rounded-lg px-3 py-2">
                {importNotice}
              </p>
            )}
          </div>
        </section>

        {/* RIGHT CARD: Real Google Drive Integration */}
        <section className="flex flex-col justify-between rounded-2xl border border-[#E4E0D8] bg-white p-6 space-y-5">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#C83E2B] text-white shrink-0">
                  <HardDrive className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#18181B]">
                    Integración con Google Drive
                  </h2>
                  <p className="text-xs text-[#71717A]">
                    Guarda tu ZIP en Drive para tomarlo desde Antigravity
                  </p>
                </div>
              </div>

              {!needsAuth && user && (
                <button
                  type="button"
                  onClick={handleGoogleSignOut}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E0D8] px-2.5 py-1.5 text-xs font-medium text-[#52525B] hover:text-[#18181B] whitespace-nowrap"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Desconectar</span>
                </button>
              )}
            </div>

            {isCheckingAuth ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#71717A]">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Verificando conexión con Google Drive...</span>
              </div>
            ) : needsAuth ? (
              /* Official Signed-Out Connect Screen (No fake data!) */
              <div className="rounded-xl border border-[#EFECE4] bg-[#FAF9F6] p-5 space-y-4">
                <div className="space-y-1.5">
                  <h3 className="text-sm font-semibold text-[#18181B]">
                    Conecta tu cuenta de Google Drive
                  </h3>
                  <p className="text-xs text-[#52525B] leading-relaxed">
                    Al iniciar sesión con Google, esta aplicación podrá crear y subir tu archivo ZIP de Firebase Hosting directamente a tu Google Drive (acceso limitado únicamente a los archivos creados por esta aplicación).
                  </p>
                </div>

                {authNotice && (
                  <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    {authNotice}
                  </p>
                )}

                <button
                  type="button"
                  disabled={isSigningIn}
                  onClick={handleGoogleSignIn}
                  className="gsi-material-button w-full"
                >
                  <div className="gsi-material-button-content-wrapper">
                    <div className="gsi-material-button-icon">
                      <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style={{ display: 'block' }}>
                        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                        <path fill="none" d="M0 0h48v48H0z" />
                      </svg>
                    </div>
                    <span className="gsi-material-button-contents">
                      {isSigningIn ? 'Conectando...' : 'Iniciar sesión con Google'}
                    </span>
                  </div>
                </button>
              </div>
            ) : (
              /* Authenticated Google Drive Workspace */
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#EFECE4] bg-[#FAF9F6] px-3.5 py-2.5 text-xs">
                  <span className="text-[#3F3F46] truncate">
                    Conectado como <strong>{user?.email ?? user?.displayName}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => accessToken && fetchFiles(accessToken)}
                    className="inline-flex items-center gap-1 text-[#52525B] hover:text-[#18181B]"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${isLoadingFiles ? 'animate-spin' : ''}`} />
                    <span>Actualizar</span>
                  </button>
                </div>

                <button
                  type="button"
                  disabled={isUploading}
                  onClick={handleUploadZipToDrive}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#C83E2B] px-5 py-3 text-sm font-medium text-white hover:bg-[#B23322] disabled:opacity-60 transition-colors min-h-[48px]"
                >
                  {isUploading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CloudUpload className="h-4 w-4" />
                  )}
                  <span>{isUploading ? 'Subiendo ZIP a Google Drive...' : 'Subir paquete ZIP a Google Drive'}</span>
                </button>

                {driveSuccess && (
                  <div className="flex items-start justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-700" />
                      <span>
                        <strong>{driveSuccess.name}</strong> guardado correctamente en tu Google Drive.
                      </span>
                    </div>
                    {driveSuccess.link && (
                      <a
                        href={driveSuccess.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold underline shrink-0"
                      >
                        <span>Abrir</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                )}

                {driveError && (
                  <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-900">
                    {driveError}
                  </p>
                )}

                {/* Real Files List in Drive */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#52525B]">
                    Archivos de esta app en tu Google Drive
                  </p>
                  {isLoadingFiles ? (
                    <div className="space-y-2">
                      <div className="h-11 rounded-lg bg-[#F3F1EC] animate-pulse" />
                      <div className="h-11 rounded-lg bg-[#F3F1EC] animate-pulse" />
                    </div>
                  ) : driveFiles.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-[#D6D1C7] p-4 text-center text-xs text-[#71717A]">
                      Todavía no has subido ningún paquete ZIP a Google Drive. Pulsa el botón de arriba para crear el primero.
                    </div>
                  ) : (
                    <ul className="divide-y divide-[#EFECE4] rounded-xl border border-[#E4E0D8]">
                      {driveFiles.map((file) => (
                        <li
                          key={file.id}
                          className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-medium text-[#18181B] truncate">{file.name}</p>
                            <p className="text-[11px] text-[#71717A] tabular-nums">
                              {formatBytes(file.size)}
                              {file.modifiedTime
                                ? ` · ${new Date(file.modifiedTime).toLocaleDateString('es-CL')}`
                                : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {file.webViewLink && (
                              <a
                                href={file.webViewLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-md border border-[#E4E0D8] bg-[#FAF9F6] px-2.5 py-1.5 text-[11px] font-medium text-[#18181B] hover:bg-[#F3F1EC]"
                              >
                                <FolderOpen className="h-3 w-3" />
                                <span>Ver en Drive</span>
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => setPendingDeleteFile(file)}
                              className="flex h-7 w-7 items-center justify-center rounded-md text-[#71717A] hover:text-[#C83E2B]"
                              title={`Eliminar ${file.name} de Google Drive`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Deployment Roadmap: Drive -> Antigravity -> Firebase Hosting */}
      <section className="rounded-2xl border border-[#E4E0D8] bg-white p-6 space-y-5">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#18181B]">
            Ruta rápida: Google Drive → Antigravity → Firebase Hosting
          </h2>
          <p className="text-xs text-[#52525B] mt-0.5">
            El paquete ya incluye <span className="font-mono">firebase.json</span> y <span className="font-mono">.firebaserc</span> apuntando a tu proyecto <span className="font-mono">{firebaseConfig.projectId}</span>.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-[#EFECE4] bg-[#FAF9F6] p-4 space-y-1.5">
            <p className="font-mono text-xs font-semibold text-[#C83E2B]">01. Sube o descarga el ZIP</p>
            <p className="text-sm font-semibold text-[#18181B]">Guarda en Google Drive</p>
            <p className="text-xs text-[#52525B] leading-relaxed">
              Pulsa &ldquo;Subir paquete ZIP a Google Drive&rdquo; para tener el código fuente, los archivos de Firebase y tus canciones sincronizadas en tu nube.
            </p>
          </div>
          <div className="rounded-xl border border-[#EFECE4] bg-[#FAF9F6] p-4 space-y-1.5">
            <p className="font-mono text-xs font-semibold text-[#C83E2B]">02. Compila en Antigravity</p>
            <p className="text-sm font-semibold text-[#18181B]">Genera la carpeta dist/</p>
            <p className="text-xs text-[#52525B] leading-relaxed">
              Descomprime <span className="font-mono">cuaderno-armonico-firebase</span> en Antigravity y ejecuta <span className="font-mono">npm install</span> seguido de <span className="font-mono">npm run build</span>.
            </p>
          </div>
          <div className="rounded-xl border border-[#EFECE4] bg-[#FAF9F6] p-4 space-y-1.5">
            <p className="font-mono text-xs font-semibold text-[#C83E2B]">03. Publica en Firebase</p>
            <p className="text-sm font-semibold text-[#18181B]">Web + PWA en .web.app</p>
            <p className="text-xs text-[#52525B] leading-relaxed">
              Ejecuta <span className="font-mono">npx firebase-tools login</span> y luego <span className="font-mono">npx firebase-tools deploy --only hosting</span>. Quedará publicada con HTTPS en <span className="font-mono">{firebaseConfig.projectId}.web.app</span>.
            </p>
          </div>
        </div>
      </section>

      {/* Original PDF Reference Sheets */}
      <section className="rounded-2xl border border-[#E4E0D8] bg-white p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#18181B]">
            Cuadernos PDF originales de referencia
          </h2>
          <p className="text-xs text-[#52525B]">
            Acceso directo a las hojas imprimibles base utilizadas para estructurar esta aplicación.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {REFERENCE_PDFS.map((pdf) => (
            <a
              key={pdf.href}
              href={pdf.href}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-start gap-3 rounded-xl border border-[#E4E0D8] bg-[#FAF9F6] p-4 hover:border-[#18181B] transition-colors"
            >
              <FileText className="h-5 w-5 text-[#C83E2B] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#18181B] group-hover:text-[#C83E2B] transition-colors">
                  {pdf.title}
                </p>
                <p className="mt-1 text-xs text-[#71717A] leading-relaxed">{pdf.subtitle}</p>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* Mandatory Confirmation Dialog: Overwrite existing Drive file */}
      {pendingOverwrite && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E4E0D8] bg-[#FAF9F6] p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-display text-lg font-semibold text-[#18181B]">
                ¿Actualizar archivo existente en Google Drive?
              </h3>
              <button
                type="button"
                onClick={() => setPendingOverwrite(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#52525B] hover:bg-[#EAE6DE]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm text-[#3F3F46]">
              Ya existe <strong>{pendingOverwrite.fileName}</strong> en tu Google Drive. ¿Deseas sobrescribir ese archivo con la versión nueva o subir una copia adicional?
            </p>
            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingOverwrite(null)}
                className="rounded-lg border border-[#D6D1C7] bg-white px-3.5 py-2 text-xs font-medium text-[#3F3F46]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  const { blob, fileName } = pendingOverwrite;
                  setPendingOverwrite(null);
                  const copyName = fileName.replace('.zip', `-${Date.now().toString().slice(-4)}.zip`);
                  void executeDriveUpload(blob, copyName);
                }}
                className="rounded-lg border border-[#18181B] bg-white px-3.5 py-2 text-xs font-medium text-[#18181B]"
              >
                Subir copia nueva
              </button>
              <button
                type="button"
                onClick={() => {
                  const { blob, fileName, existingFile } = pendingOverwrite;
                  setPendingOverwrite(null);
                  void executeDriveUpload(blob, fileName, existingFile.id);
                }}
                className="rounded-lg bg-[#C83E2B] px-4 py-2 text-xs font-medium text-white"
              >
                Sobrescribir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mandatory Confirmation Dialog: Delete Drive file */}
      {pendingDeleteFile && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E4E0D8] bg-[#FAF9F6] p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-display text-lg font-semibold text-[#18181B]">
                ¿Eliminar archivo de Google Drive?
              </h3>
              <button
                type="button"
                onClick={() => setPendingDeleteFile(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#52525B] hover:bg-[#EAE6DE]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm text-[#3F3F46]">
              Se eliminará permanentemente <strong>{pendingDeleteFile.name}</strong> de tu Google Drive. Esta acción no se puede deshacer.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingDeleteFile(null)}
                className="rounded-lg border border-[#D6D1C7] bg-white px-4 py-2 text-xs font-medium text-[#3F3F46]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteDriveFile}
                className="rounded-lg bg-[#C83E2B] px-4 py-2 text-xs font-medium text-white"
              >
                Eliminar de Drive
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
