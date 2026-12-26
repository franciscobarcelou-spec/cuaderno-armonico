import { useEffect, useState } from 'react';
import { BookMarked, Drum, FolderArchive, Guitar } from 'lucide-react';
import {
  PatternSlot,
  SavedDrumPattern,
  SavedSong,
  StrumPatternCode,
  StudioBackupPayload,
} from './types/music';
import { STRUM_PATTERNS, getChordById } from './data/guitarData';
import { createDefaultDrumPattern } from './data/drumData';
import { GuitarExplorer } from './components/GuitarExplorer';
import { PatternBuilderBar } from './components/PatternBuilderBar';
import { SongRegistry } from './components/SongRegistry';
import { DrumStudio } from './components/DrumStudio';
import { ExportDriveHub } from './components/ExportDriveHub';
import { OfflineIndicator, PWAInstallButton } from './components/PWAControls';

type AppTab = 'guitarra' | 'canciones' | 'bateria' | 'exportar';

const STORAGE_SONGS_KEY = 'cuaderno_armonico_songs_v1';
const STORAGE_DRUMS_KEY = 'cuaderno_armonico_drums_v1';

function loadSavedSongs(): SavedSong[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_SONGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadSavedDrums(): SavedDrumPattern[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_DRUMS_KEY);
    if (!raw) return [createDefaultDrumPattern()];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [createDefaultDrumPattern()];
  } catch {
    return [createDefaultDrumPattern()];
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('guitarra');
  const [selectedChordId, setSelectedChordId] = useState<string>('0-mayor');

  // Pattern Builder state
  const [patternSlots, setPatternSlots] = useState<PatternSlot[]>([]);
  const [patternRhythm, setPatternRhythm] = useState<StrumPatternCode>('P');
  const [patternBpm, setPatternBpm] = useState<number>(STRUM_PATTERNS.P.defaultBpm);
  const [songTitleDraft, setSongTitleDraft] = useState<string>('');

  // Persisted library state
  const [songs, setSongs] = useState<SavedSong[]>(() => loadSavedSongs());
  const [drumPatterns, setDrumPatterns] = useState<SavedDrumPattern[]>(() => loadSavedDrums());

  // Subtle ephemeral feedback banner
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_SONGS_KEY, JSON.stringify(songs));
    } catch {
      // ignore quota error
    }
  }, [songs]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_DRUMS_KEY, JSON.stringify(drumPatterns));
    } catch {
      // ignore quota error
    }
  }, [drumPatterns]);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2800);
  };

  const handleAddChordToPattern = (chordId: string) => {
    const chord = getChordById(chordId);
    setPatternSlots((prev) => [
      ...prev,
      {
        uid: `slot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        chordId,
        bars: 1,
      },
    ]);
    showToast(`${chord.shortName} agregado al patrón`);
  };

  const handleLoadProgressionToPattern = (
    chordIds: string[],
    title?: string,
    rhythmCode?: StrumPatternCode
  ) => {
    setPatternSlots(
      chordIds.map((chordId, idx) => ({
        uid: `slot-${Date.now()}-${idx}`,
        chordId,
        bars: 1,
      }))
    );
    if (title) setSongTitleDraft(title);
    if (rhythmCode) {
      setPatternRhythm(rhythmCode);
      setPatternBpm(STRUM_PATTERNS[rhythmCode].defaultBpm);
    }
    showToast('Progresión cargada en el constructor de patrón');
  };

  const handleSaveSong = (draft: Omit<SavedSong, 'id' | 'createdAt' | 'updatedAt'>) => {
    const now = new Date().toISOString();
    const created: SavedSong = {
      ...draft,
      id: `song-${Date.now()}`,
      createdAt: now,
      updatedAt: now,
    };
    setSongs((prev) => [created, ...prev]);
    setSongTitleDraft('');
    setActiveTab('canciones');
    showToast(`"${created.title}" guardada en tu registro de canciones`);
  };

  const handleUpdateSong = (updated: SavedSong) => {
    setSongs((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
  };

  const handleDeleteSong = (songId: string) => {
    setSongs((prev) => prev.filter((s) => s.id !== songId));
  };

  const handleDuplicateSong = (song: SavedSong) => {
    const now = new Date().toISOString();
    const copy: SavedSong = {
      ...song,
      id: `song-${Date.now()}`,
      title: `${song.title} (copia)`,
      slots: song.slots.map((sl, i) => ({ ...sl, uid: `slot-${Date.now()}-${i}` })),
      createdAt: now,
      updatedAt: now,
    };
    setSongs((prev) => [copy, ...prev]);
    showToast(`Copia creada: "${copy.title}"`);
  };

  const handleEditInGuitar = (song: SavedSong) => {
    setPatternSlots(song.slots.map((s, idx) => ({ ...s, uid: `slot-${Date.now()}-${idx}` })));
    setPatternRhythm(song.rhythmCode);
    setPatternBpm(song.bpm);
    setSongTitleDraft(song.title);
    if (song.slots[0]) {
      setSelectedChordId(song.slots[0].chordId);
    }
    setActiveTab('guitarra');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCreateStarterSong = () => {
    const now = new Date().toISOString();
    const starter: SavedSong = {
      id: `song-${Date.now()}`,
      title: 'Progresión base en Do mayor',
      keyLabel: 'Do mayor',
      style: 'Pop acústico · Práctica',
      bpm: 76,
      rhythmCode: 'P',
      slots: [
        { uid: `st-1-${Date.now()}`, chordId: '0-mayor', bars: 1 },
        { uid: `st-2-${Date.now()}`, chordId: '7-mayor', bars: 1 },
        { uid: `st-3-${Date.now()}`, chordId: '9-menor', bars: 1 },
        { uid: `st-4-${Date.now()}`, chordId: '5-mayor', bars: 1 },
      ],
      notes: 'Cambia de acorde en el tiempo 1. Prueba improvisar encima con la pentatónica mayor de Do.',
      linkedDrumId: drumPatterns[0]?.id,
      createdAt: now,
      updatedAt: now,
    };
    setSongs((prev) => [starter, ...prev]);
    showToast('Canción base agregada al registro');
  };

  const handleSaveDrumPattern = (pattern: SavedDrumPattern) => {
    setDrumPatterns((prev) => {
      const exists = prev.some((p) => p.id === pattern.id);
      if (exists) {
        return prev.map((p) => (p.id === pattern.id ? pattern : p));
      }
      return [pattern, ...prev];
    });
  };

  const handleDeleteDrumPattern = (id: string) => {
    setDrumPatterns((prev) => prev.filter((p) => p.id !== id));
  };

  const handleImportBackup = (payload: StudioBackupPayload) => {
    setSongs(payload.songs);
    if (payload.drumPatterns.length > 0) {
      setDrumPatterns(payload.drumPatterns);
    }
    showToast('Respaldo restaurado correctamente');
  };

  const navItems: { id: AppTab; label: string; icon: typeof Guitar }[] = [
    { id: 'guitarra', label: 'Guitarra', icon: Guitar },
    { id: 'canciones', label: 'Canciones', icon: BookMarked },
    { id: 'bateria', label: 'Batería', icon: Drum },
    { id: 'exportar', label: 'Exportar', icon: FolderArchive },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#18181B]">
      {/* Top Bar: Strict 3-zone contract */}
      <header className="sticky top-0 z-30 h-[56px] md:h-[64px] border-b border-[#E4E0D8] bg-[#FAF9F6]/95 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('guitarra')}
            className="font-display text-lg font-semibold tracking-tight text-[#18181B] whitespace-nowrap shrink-0"
          >
            Cuaderno Armónico
          </button>

          {/* Zone 2: 4 clean single-line text nav links (Desktop) */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Navegación principal">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'text-[#18181B]' : 'text-[#52525B] hover:text-[#18181B]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-[#C83E2B]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary contextual action */}
          <div className="flex items-center shrink-0">
            <PWAInstallButton variant="header" />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-24 sm:px-6 sm:py-8 md:pb-12 lg:px-8 space-y-8">
        {activeTab === 'guitarra' && (
          <>
            <PatternBuilderBar
              slots={patternSlots}
              rhythmCode={patternRhythm}
              bpm={patternBpm}
              songTitleDraft={songTitleDraft}
              drumPatterns={drumPatterns}
              onChangeSlots={setPatternSlots}
              onChangeRhythm={setPatternRhythm}
              onChangeBpm={setPatternBpm}
              onChangeTitleDraft={setSongTitleDraft}
              onSelectChord={setSelectedChordId}
              onSaveSong={handleSaveSong}
            />

            <GuitarExplorer
              selectedChordId={selectedChordId}
              onSelectChord={setSelectedChordId}
              onAddChordToPattern={handleAddChordToPattern}
              onLoadProgressionToPattern={handleLoadProgressionToPattern}
            />
          </>
        )}

        {activeTab === 'canciones' && (
          <SongRegistry
            songs={songs}
            drumPatterns={drumPatterns}
            onUpdateSong={handleUpdateSong}
            onDeleteSong={handleDeleteSong}
            onDuplicateSong={handleDuplicateSong}
            onEditInGuitar={handleEditInGuitar}
            onGoToGuitar={() => setActiveTab('guitarra')}
            onCreateStarterSong={handleCreateStarterSong}
          />
        )}

        {activeTab === 'bateria' && (
          <DrumStudio
            savedPatterns={drumPatterns}
            onSavePattern={handleSaveDrumPattern}
            onDeletePattern={handleDeleteDrumPattern}
          />
        )}

        {activeTab === 'exportar' && (
          <ExportDriveHub
            songs={songs}
            drumPatterns={drumPatterns}
            onImportBackup={handleImportBackup}
          />
        )}
      </main>

      {/* Quiet Footer (Desktop) */}
      <footer className="hidden md:block border-t border-[#E4E0D8] bg-[#FAF9F6]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 text-xs text-[#71717A] lg:px-8">
          <span>Cuaderno Armónico · Atlas de guitarra, canciones y ritmos de batería</span>
          <button
            type="button"
            onClick={() => {
              setActiveTab('exportar');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-medium text-[#18181B] hover:text-[#C83E2B] transition-colors"
          >
            Exportar ZIP y Google Drive para Firebase →
          </button>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar (Thumb Zone, compact 56px height) */}
      <nav
        aria-label="Navegación móvil"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#E4E0D8] bg-[#FAF9F6]/95 backdrop-blur-md md:hidden pb-safe"
      >
        <div className="grid h-14 grid-cols-4 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`flex flex-col items-center justify-center min-h-[44px] transition-colors ${
                  active ? 'text-[#C83E2B]' : 'text-[#52525B]'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="mt-0.5 text-[10px] font-medium tracking-tight">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Ephemeral Action Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 right-4 z-50 rounded-lg bg-[#18181B] px-4 py-2.5 text-xs font-medium text-white shadow-lg md:bottom-6 md:right-6"
        >
          {toast}
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
