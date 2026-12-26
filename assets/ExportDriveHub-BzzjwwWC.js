var e=`import React, { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Archive,
  CheckCircle2,
  CloudUpload,
  Download,
  ExternalLink,
  FolderOpen,
  HardDrive,
  Loader2,
  LogOut,
  Moon,
  RefreshCw,
  Sun,
  Trash2,
  Upload,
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
import { PWAInstallButton } from './PWAControls';
import type { AppTheme } from '../hooks/useTheme';

interface ExportDriveHubProps {
  songs: SavedSong[];
  drumPatterns: SavedDrumPattern[];
  onImportBackup: (payload: StudioBackupPayload) => void;
  theme: AppTheme;
  onToggleTheme: () => void;
}

function formatBytes(sizeStr?: string): string {
  if (!sizeStr) return '';
  const bytes = Number(sizeStr);
  if (Number.isNaN(bytes) || bytes <= 0) return '';
  if (bytes < 1024) return \`\${bytes} B\`;
  if (bytes < 1024 * 1024) return \`\${(bytes / 1024).toFixed(1)} KB\`;
  return \`\${(bytes / (1024 * 1024)).toFixed(2)} MB\`;
}

export const ExportDriveHub: React.FC<ExportDriveHubProps> = ({
  songs,
  drumPatterns,
  onImportBackup,
  theme,
  onToggleTheme,
}) => {
  const [isBuildingZip, setIsBuildingZip] = useState(false);
  const [zipSummary, setZipSummary] = useState<string | null>(null);
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Google Drive Auth & State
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
      setZipSummary(\`Paquete \${fileName} descargado (\${fileCount} archivos).\`);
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
    triggerBrowserDownload(blob, \`respaldo-cuaderno-\${new Date().toISOString().slice(0, 10)}.json\`);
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
        \`Respaldo importado: \${parsed.songs.length} canciones y \${parsed.drumPatterns.length} ritmos restaurados.\`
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
        setIsUploading(false);
        setPendingOverwrite({ existingFile: existing, blob, fileName });
        return;
      }
      await executeDriveUpload(blob, fileName);
    } catch {
      setIsUploading(false);
      setDriveError('No se pudo preparar el archivo ZIP para Google Drive.');
    }
  };

  const handleConfirmDeleteDriveFile = async () => {
    if (!pendingDeleteFile || !accessToken) return;
    try {
      await deleteDriveFile(accessToken, pendingDeleteFile.id);
      setPendingDeleteFile(null);
      await fetchFiles(accessToken);
    } catch {
      setDriveError('No se pudo eliminar el archivo de Google Drive.');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
          Respaldo y Aplicación
        </h1>
        <p className="text-xs text-[var(--text-muted)]">
          Guarda tus {songs.length} canciones y {drumPatterns.length} ritmos en JSON, ZIP o Google Drive.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Card 1: Local Backup & ZIP */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Archive className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">Respaldo local</h2>
              <p className="text-xs text-[var(--text-muted)]">Exporta o restaura tus datos en este dispositivo</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleDownloadJsonBackup}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] min-h-[44px]"
            >
              <Download className="h-4 w-4" />
              <span>Exportar respaldo JSON</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-chip)] min-h-[44px]"
            >
              <Upload className="h-4 w-4" />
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

          <button
            type="button"
            onClick={handleDownloadZip}
            disabled={isBuildingZip}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-chip)] disabled:opacity-60 min-h-[42px]"
          >
            {isBuildingZip ? <Loader2 className="h-4 w-4 animate-spin" /> : <FolderOpen className="h-4 w-4" />}
            <span>{isBuildingZip ? 'Generando ZIP...' : 'Descargar paquete completo (.zip)'}</span>
          </button>

          {importNotice && (
            <p className="rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--emerald)]">
              {importNotice}
            </p>
          )}
          {zipSummary && (
            <p className="rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-muted)]">
              {zipSummary}
            </p>
          )}
        </section>

        {/* Card 2: PWA & Appearance */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">Apariencia y PWA</h2>
              <p className="text-xs text-[var(--text-muted)]">Personaliza el tema e instala la app en tu dispositivo</p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
            <div className="flex items-center gap-2.5">
              {theme === 'dark' ? (
                <Moon className="h-4 w-4 text-[var(--accent)]" />
              ) : (
                <Sun className="h-4 w-4 text-[var(--amber)]" />
              )}
              <div>
                <div className="text-xs font-semibold text-[var(--text-primary)]">
                  {theme === 'dark' ? 'Modo Dark Studio' : 'Modo Claro'}
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  {theme === 'dark' ? 'Alto contraste para ensayar con poca luz' : 'Estética papel cálido de cuaderno'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleTheme}
              className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-chip)]"
            >
              Cambiar
            </button>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 space-y-2.5">
            <div className="text-xs font-semibold text-[var(--text-primary)]">Instalación como App (PWA)</div>
            <p className="text-[11px] text-[var(--text-muted)]">
              Ábrela a pantalla completa sin barra de navegador y úsala sin conexión a internet.
            </p>
            <PWAInstallButton variant="card" />
          </div>
        </section>
      </div>

      {/* Card 3: Google Drive */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--amber-soft)] text-[var(--amber)]">
              <HardDrive className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">Google Drive</h2>
              <p className="text-xs text-[var(--text-muted)]">
                {user ? \`Conectado como \${user.email}\` : 'Guarda tus respaldos ZIP en tu propia cuenta de Drive'}
              </p>
            </div>
          </div>

          {!isCheckingAuth && !needsAuth && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleUploadZipToDrive}
                disabled={isUploading}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
              >
                {isUploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CloudUpload className="h-3.5 w-3.5" />}
                <span>Subir respaldo</span>
              </button>
              <button
                type="button"
                onClick={() => accessToken && void fetchFiles(accessToken)}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                aria-label="Actualizar lista"
              >
                <RefreshCw className={\`h-4 w-4 \${isLoadingFiles ? 'animate-spin' : ''}\`} />
              </button>
              <button
                type="button"
                onClick={handleGoogleSignOut}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2 text-[var(--text-muted)] hover:text-red-400"
                aria-label="Cerrar sesión"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {isCheckingAuth ? (
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Verificando sesión de Google...</span>
          </div>
        ) : needsAuth ? (
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isSigningIn}
              className="gsi-material-button"
            >
              <span className="gsi-material-button-content-wrapper">
                {isSigningIn ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                <span>{isSigningIn ? 'Conectando...' : 'Conectar con Google Drive'}</span>
              </span>
            </button>
            {authNotice && <p className="text-xs text-[var(--amber)]">{authNotice}</p>}
          </div>
        ) : (
          <div className="space-y-2">
            {driveSuccess && (
              <div className="flex items-center justify-between gap-2 rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--emerald)]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Subido: {driveSuccess.name}</span>
                </span>
                {driveSuccess.link && (
                  <a
                    href={driveSuccess.link}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 underline"
                  >
                    Abrir <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            )}

            {driveError && <p className="text-xs text-red-400">{driveError}</p>}

            {driveFiles.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">
                No hay respaldos de Cuaderno Armónico en tu Google Drive todavía.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                {driveFiles.map((file) => (
                  <div key={file.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                        {file.name}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        {formatBytes(file.size)}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {file.webViewLink && (
                        <a
                          href={file.webViewLink}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                          aria-label="Abrir en Drive"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setPendingDeleteFile(file)}
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-muted)] hover:text-red-400"
                        aria-label="Eliminar de Drive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Confirm Overwrite Modal */}
      {pendingOverwrite && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 space-y-4">
            <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
              ¿Reemplazar respaldo existente?
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Ya existe <strong>{pendingOverwrite.fileName}</strong> en Google Drive.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingOverwrite(null)}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = pendingOverwrite;
                  setPendingOverwrite(null);
                  void executeDriveUpload(target.blob, target.fileName, target.existingFile.id);
                }}
                className="rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-white"
              >
                Reemplazar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Modal */}
      {pendingDeleteFile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 space-y-4">
            <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
              ¿Eliminar archivo de Google Drive?
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Se eliminará <strong>{pendingDeleteFile.name}</strong> de tu Drive.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDeleteFile(null)}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDeleteDriveFile()}
                className="rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold text-white"
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
`;export{e as default};