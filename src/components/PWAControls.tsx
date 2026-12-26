import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ variant?: 'header' | 'card' }> = ({ variant = 'header' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'card') {
      return (
        <p className="text-sm text-[#52525B]">
          Aplicación instalada en este dispositivo (modo independiente activo).
        </p>
      );
    }
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          variant === 'header'
            ? 'inline-flex items-center gap-2 rounded-lg border border-[#D6D1C7] bg-white px-3.5 py-2 text-xs font-medium text-[#18181B] hover:bg-[#F3F1EC] transition-colors whitespace-nowrap shrink-0 min-h-[40px]'
            : 'inline-flex items-center gap-2 rounded-lg bg-[#18181B] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#27272A] transition-colors whitespace-nowrap shrink-0 min-h-[44px]'
        }
      >
        {isIOS ? <Smartphone className="h-4 w-4" /> : <Download className="h-4 w-4" />}
        <span>{isInstallable ? 'Instalar App' : 'Instalar como App'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E4E0D8] bg-[#FAF9F6] p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <h3 id="pwa-guide-title" className="font-display text-lg font-semibold text-[#18181B]">
                Instalar Cuaderno Armónico
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#52525B] hover:bg-[#EAE6DE]"
                aria-label="Cerrar instrucciones"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {isIOS ? (
              <ol className="mt-4 space-y-2.5 text-sm text-[#3F3F46] list-decimal pl-5">
                <li>Pulsa el botón <strong>Compartir</strong> en la barra inferior de Safari.</li>
                <li>Desliza hacia abajo y elige <strong>Añadir a pantalla de inicio</strong>.</li>
                <li>Confirma con <strong>Añadir</strong> para abrirlo sin barra de navegador y sin conexión.</li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2.5 text-sm text-[#3F3F46] list-decimal pl-5">
                <li>En Chrome, Edge o Android, abre el menú del navegador o el ícono de instalación en la barra de direcciones.</li>
                <li>Selecciona <strong>Instalar aplicación</strong> o <strong>Añadir a pantalla de inicio</strong>.</li>
                <li>Una vez alojada en Netlify con HTTPS, el botón de instalación directa se activará automáticamente.</li>
              </ol>
            )}
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 w-full rounded-lg bg-[#18181B] py-2.5 text-sm font-medium text-white hover:bg-[#27272A] transition-colors"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 left-4 z-50 flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-900 shadow-md md:bottom-5"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>Modo sin conexión activo · Tus acordes y canciones siguen disponibles.</span>
    </div>
  );
};
