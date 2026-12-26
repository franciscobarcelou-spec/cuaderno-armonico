var e=`import { useEffect, useState } from 'react';
import { BookMarked, Drum, FolderArchive, Guitar, Moon, Sun } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AccidentalPreference,
  NotationSystem,
  PatternSlot,
  SavedDrumPattern,
  SavedSong,
  StrumPatternCode,
  StudioBackupPayload,
  TuningId,
} from './types/music';
import { STRUM_PATTERNS, getChordById } from './data/guitarData';
import { getChordDisplayShortName } from './lib/musicTheory';
import { audioEngine } from './lib/audioEngine';
import { createDefaultDrumPattern } from './data/drumData';
import { GuitarExplorer } from './components/GuitarExplorer';
import { PatternBuilderBar } from './components/PatternBuilderBar';
import { SongRegistry } from './components/SongRegistry';
import { DrumStudio } from './components/DrumStudio';
import { ExportDriveHub } from './components/ExportDriveHub';
import { OfflineIndicator, PWAInstallButton } from './components/PWAControls';
import { useTheme } from './hooks/useTheme';

type AppTab = 'guitarra' | 'canciones' | 'bateria' | 'exportar';

const STORAGE_SONGS_KEY = 'cuaderno_armonico_songs_v1';
const STORAGE_DRUMS_KEY = 'cuaderno_armonico_drums_v1';
const STORAGE_NOTATION_KEY = 'cuaderno_armonico_notation_v1';
const STORAGE_TUNING_KEY = 'cuaderno_armonico_tuning_v1';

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

function loadSavedNotation(): NotationSystem {
  try {
    const raw = window.localStorage.getItem(STORAGE_NOTATION_KEY);
    return raw === 'american' ? 'american' : 'spanish';
  } catch {
    return 'spanish';
  }
}

function loadSavedTuning(): TuningId {
  try {
    const raw = window.localStorage.getItem(STORAGE_TUNING_KEY);
    const valid: TuningId[] = ['standard', 'drop_d', 'eb_standard', 'd_standard', 'dadgad', 'open_g', 'open_d'];
    return raw && valid.includes(raw as TuningId) ? (raw as TuningId) : 'standard';
  } catch {
    return 'standard';
  }
}

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<AppTab>('guitarra');
  const [selectedChordId, setSelectedChordId] = useState<string>('0-mayor');
  const [notation, setNotation] = useState<NotationSystem>(() => loadSavedNotation());
  const [accidentalPref, setAccidentalPref] = useState<AccidentalPreference>('auto');
  const [tuningId, setTuningId] = useState<TuningId>(() => loadSavedTuning());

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
    audioEngine.setTuning(tuningId);
    try {
      window.localStorage.setItem(STORAGE_TUNING_KEY, tuningId);
    } catch {
      // ignore
    }
  }, [tuningId]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_NOTATION_KEY, notation);
    } catch {
      // ignore
    }
  }, [notation]);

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
    }, 2600);
  };

  const handleAddChordToPattern = (chordId: string) => {
    const chord = getChordById(chordId);
    setPatternSlots((prev) => [
      ...prev,
      {
        uid: \`slot-\${Date.now()}-\${Math.random().toString(36).slice(2, 6)}\`,
        chordId,
        bars: 1,
      },
    ]);
    showToast(\`\${getChordDisplayShortName(chord, notation, accidentalPref)} agregado al patrón\`);
  };

  const handleLoadProgressionToPattern = (
    chordIds: string[],
    title?: string,
    rhythmCode?: StrumPatternCode
  ) => {
    setPatternSlots(
      chordIds.map((chordId, idx) => ({
        uid: \`slot-\${Date.now()}-\${idx}\`,
        chordId,
        bars: 1,
      }))
    );
    if (title) setSongTitleDraft(title);
    if (rhythmCode) {
      setPatternRhythm(rhythmCode);
      setPatternBpm(STRUM_PATTERNS[rhythmCode].defaultBpm);
    }
    showToast('Progresión cargada en el reproductor');
  };

  const handleSaveSong = (draft: Omit<SavedSong, 'id' | 'createdAt' | 'updatedAt'>) => {
    const now = new Date().toISOString();
    const created: SavedSong = {
      ...draft,
      id: \`song-\${Date.now()}\`,
      createdAt: now,
      updatedAt: now,
    };
    setSongs((prev) => [created, ...prev]);
    setSongTitleDraft('');
    setActiveTab('canciones');
    showToast(\`"\${created.title}" guardada en Canciones\`);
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
      id: \`song-\${Date.now()}\`,
      title: \`\${song.title} (copia)\`,
      slots: song.slots.map((sl, i) => ({ ...sl, uid: \`slot-\${Date.now()}-\${i}\` })),
      createdAt: now,
      updatedAt: now,
    };
    setSongs((prev) => [copy, ...prev]);
    showToast(\`Copia creada: "\${copy.title}"\`);
  };

  const handleEditInGuitar = (song: SavedSong) => {
    setPatternSlots(song.slots.map((s, idx) => ({ ...s, uid: \`slot-\${Date.now()}-\${idx}\` })));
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
      id: \`song-\${Date.now()}\`,
      title: 'Progresión base en Do mayor',
      keyLabel: 'Do mayor',
      style: 'Pop acústico · Práctica',
      bpm: 76,
      rhythmCode: 'P',
      slots: [
        { uid: \`st-1-\${Date.now()}\`, chordId: '0-mayor', bars: 1 },
        { uid: \`st-2-\${Date.now()}\`, chordId: '7-mayor', bars: 1 },
        { uid: \`st-3-\${Date.now()}\`, chordId: '9-menor', bars: 1 },
        { uid: \`st-4-\${Date.now()}\`, chordId: '5-mayor', bars: 1 },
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
    { id: 'exportar', label: 'Respaldo', icon: FolderArchive },
  ];

  const hasFloatingPlayer = patternSlots.length > 0;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Minimal Studio Header */}
      <header className="sticky top-0 z-30 h-14 md:h-16 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 backdrop-blur-md pt-safe">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setActiveTab('guitarra')}
            className="flex items-center gap-2.5 font-display text-base sm:text-lg font-semibold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent)] font-sans text-xs font-bold text-white">
              CA
            </span>
            <span>Cuaderno Armónico</span>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1.5" aria-label="Navegación principal">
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
                  className={\`relative rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 \${
                    active
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]'
                  }\`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Header Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setNotation((prev) => (prev === 'spanish' ? 'american' : 'spanish'))}
              className="flex h-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 font-mono text-[11px] font-bold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
              aria-label="Cambiar notación musical"
              title={notation === 'spanish' ? 'Cambiar a cifrado americano (C D E)' : 'Cambiar a notación española (Do Re Mi)'}
            >
              {notation === 'spanish' ? 'Do·Re' : 'C·D'}
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
              aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              title={theme === 'dark' ? 'Modo claro' : 'Dark Studio'}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <PWAInstallButton variant="header" />
          </div>
        </div>
      </header>

      {/* Main Content with Smooth Tab Transitions */}
      <main
        className={\`mx-auto w-full max-w-7xl flex-1 px-3.5 py-4 sm:px-6 sm:py-6 lg:px-8 \${
          hasFloatingPlayer ? 'pb-40 md:pb-28' : 'pb-24 md:pb-12'
        }\`}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
          >
            {activeTab === 'guitarra' && (
              <GuitarExplorer
                selectedChordId={selectedChordId}
                notation={notation}
                accidentalPref={accidentalPref}
                tuningId={tuningId}
                onChangeNotation={setNotation}
                onChangeAccidentalPref={setAccidentalPref}
                onChangeTuningId={setTuningId}
                onSelectChord={setSelectedChordId}
                onAddChordToPattern={handleAddChordToPattern}
                onLoadProgressionToPattern={handleLoadProgressionToPattern}
              />
            )}

            {activeTab === 'canciones' && (
              <SongRegistry
                songs={songs}
                drumPatterns={drumPatterns}
                notation={notation}
                accidentalPref={accidentalPref}
                tuningId={tuningId}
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
                theme={theme}
                onToggleTheme={toggleTheme}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Persistent Floating Mini-Player + Bottom Sheet */}
      <PatternBuilderBar
        slots={patternSlots}
        rhythmCode={patternRhythm}
        bpm={patternBpm}
        songTitleDraft={songTitleDraft}
        drumPatterns={drumPatterns}
        notation={notation}
        accidentalPref={accidentalPref}
        tuningId={tuningId}
        onChangeSlots={setPatternSlots}
        onChangeRhythm={setPatternRhythm}
        onChangeBpm={setPatternBpm}
        onChangeTitleDraft={setSongTitleDraft}
        onSelectChord={setSelectedChordId}
        onSaveSong={handleSaveSong}
      />

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Navegación móvil"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md md:hidden pb-safe"
      >
        <div className="grid h-14 grid-cols-4 items-center px-2">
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
                className={\`relative flex flex-col items-center justify-center rounded-xl py-1.5 min-h-[46px] transition-colors \${
                  active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                }\`}
              >
                {active && (
                  <motion.span
                    layoutId="mobile-tab-pill"
                    className="absolute inset-x-1 inset-y-1 rounded-xl bg-[var(--accent-soft)] -z-10"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
                <Icon className="h-5 w-5" />
                <span className="mt-0.5 text-[10px] font-semibold tracking-tight">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Ephemeral Action Toast */}
      {toast && (
        <div
          role="status"
          className="fixed top-16 left-1/2 -translate-x-1/2 z-50 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] shadow-xl"
        >
          {toast}
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
`;export{e as default};