'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  BookOpen,
  Camera,
  Coffee,
  Copy,
  Hotel,
  Languages,
  Loader2,
  MessageCircle,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  Train,
  Utensils,
  Volume2,
  X,
} from 'lucide-react';
import {
  CATEGORY_ORDER,
  PHRASES,
  type CategoryMeta,
  type Phrase,
  type PhraseCategory,
} from './phrasesData';

type Tab = 'phrases' | 'translate' | 'camera';
type TranslateDirection = 'ko' | 'ja';
type ChipId = 'favorites' | PhraseCategory;

interface FavoriteItem {
  jp: string;
  ro: string;
  ko: string;
  savedAt: number;
}

interface TextTranslateSuccess {
  translation: string;
  romaji: string;
}

interface ImageTranslateSuccess {
  original: string;
  translation: string;
  romaji: string;
  context: string;
}

const FAVORITES_KEY = 'japan-travel-favorites-v1';
const MAX_TEXT_LEN = 500;
const TRANSLATE_DEBOUNCE_MS = 700;
const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
]);

const CATEGORY_ICON: Record<PhraseCategory, typeof MessageCircle> = {
  basic: MessageCircle,
  cafe: Coffee,
  restaurant: Utensils,
  transport: Train,
  shopping: ShoppingBag,
  hotel: Hotel,
  emergency: AlertCircle,
};

function speakJapanese(text: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ja-JP';
    u.rate = 0.95;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  } catch {
    // speechSynthesis 미지원 환경은 조용히 무시
  }
}

async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof navigator === 'undefined') return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

// Canvas로 이미지 리사이즈 (최대 1200px, JPEG 0.85)
// 클라이언트 전용 — event handler 내부에서만 호출
async function resizeImage(file: File): Promise<{ base64: string; mediaType: 'image/jpeg' }> {
  const dataUrl: string = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => resolve(reader.result as string);
    reader.readAsDataURL(file);
  });

  const img: HTMLImageElement = await new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('이미지를 불러올 수 없어요.'));
    image.src = dataUrl;
  });

  const MAX = 1200;
  let { width, height } = img;
  if (width > MAX || height > MAX) {
    const ratio = Math.min(MAX / width, MAX / height);
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 컨텍스트를 만들 수 없어요.');
  ctx.drawImage(img, 0, 0, width, height);

  const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.85);
  const base64 = jpegDataUrl.replace(/^data:image\/jpeg;base64,/, '');
  return { base64, mediaType: 'image/jpeg' };
}

export default function JapanTravelApp() {
  const [activeTab, setActiveTab] = useState<Tab>('phrases');

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="mx-auto max-w-2xl px-4 pb-28 pt-4">
        {activeTab === 'phrases' && <PhrasesTab />}
        {activeTab === 'translate' && <TranslateTab />}
        {activeTab === 'camera' && <CameraTab />}
      </main>
      <TabBar active={activeTab} onChange={setActiveTab} />
    </div>
  );
}

function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-gray-100 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-2xl items-center gap-2 px-4 py-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#3182F6] to-[#1B64DA] text-white">
          <Sparkles size={16} strokeWidth={2.4} />
        </div>
        <div className="flex-1">
          <h1 className="text-base font-bold tracking-tight text-gray-900">일본 여행 도우미</h1>
          <p className="text-xs text-gray-500">회화 · 실시간 번역 · 이미지 OCR</p>
        </div>
      </div>
    </header>
  );
}

function TabBar({ active, onChange }: { active: Tab; onChange: (t: Tab) => void }) {
  const items: { id: Tab; label: string; Icon: typeof BookOpen }[] = [
    { id: 'phrases', label: '회화', Icon: BookOpen },
    { id: 'translate', label: '번역', Icon: Languages },
    { id: 'camera', label: '카메라', Icon: Camera },
  ];
  return (
    <nav
      aria-label="주요 탭"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-100 bg-white/95 backdrop-blur"
    >
      <div className="mx-auto grid max-w-2xl grid-cols-3">
        {items.map(({ id, label, Icon }) => {
          const isActive = active === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              aria-label={label}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center gap-0.5 py-2.5 text-xs font-semibold transition-colors ${
                isActive ? 'text-[#3182F6]' : 'text-gray-400'
              }`}
            >
              <Icon size={22} strokeWidth={isActive ? 2.4 : 2} />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

// ─────────────────────── Phrases ───────────────────────

function PhrasesTab() {
  const [search, setSearch] = useState('');
  const [activeChip, setActiveChip] = useState<ChipId>('basic');
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // localStorage 로드 (hydration 안전)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(FAVORITES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as FavoriteItem[];
        if (Array.isArray(parsed)) setFavorites(parsed);
      }
    } catch {
      // 손상된 localStorage는 무시
    }
  }, []);

  // 변경 시 저장
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    } catch {
      // 용량 초과 등은 무시
    }
  }, [favorites]);

  const favoriteKey = useCallback((jp: string, ko: string) => `${jp}::${ko}`, []);
  const favoriteSet = useMemo(
    () => new Set(favorites.map((f) => favoriteKey(f.jp, f.ko))),
    [favorites, favoriteKey]
  );

  const toggleFavorite = useCallback(
    (p: Phrase) => {
      const key = favoriteKey(p.jp, p.ko);
      setFavorites((prev) => {
        if (prev.some((f) => favoriteKey(f.jp, f.ko) === key)) {
          return prev.filter((f) => favoriteKey(f.jp, f.ko) !== key);
        }
        return [{ jp: p.jp, ro: p.ro, ko: p.ko, savedAt: Date.now() }, ...prev];
      });
    },
    [favoriteKey]
  );

  const visible = useMemo<Phrase[]>(() => {
    const q = search.trim().toLowerCase();
    let pool: Phrase[];
    if (activeChip === 'favorites') {
      pool = favorites.map((f) => ({
        jp: f.jp,
        ro: f.ro,
        ko: f.ko,
        category: 'basic' as PhraseCategory,
      }));
    } else {
      pool = PHRASES.filter((p) => p.category === activeChip);
    }
    if (!q) return pool;
    return pool.filter(
      (p) =>
        p.jp.toLowerCase().includes(q) ||
        p.ro.toLowerCase().includes(q) ||
        p.ko.toLowerCase().includes(q)
    );
  }, [activeChip, search, favorites]);

  const handleCopy = useCallback(async (p: Phrase) => {
    const ok = await copyToClipboard(`${p.jp}\n${p.ro}\n${p.ko}`);
    if (ok) {
      const key = `${p.jp}::${p.ko}`;
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((cur) => (cur === key ? null : cur)), 1200);
    }
  }, []);

  return (
    <section className="animate-fadeIn">
      {/* 검색 */}
      <div className="relative mb-4">
        <Search
          size={18}
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
        />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="한국어 · 일본어 · 로마자로 검색"
          aria-label="회화 검색"
          className="w-full rounded-2xl border border-gray-200 bg-white py-3.5 pl-11 pr-4 text-sm font-semibold text-gray-900 placeholder:text-gray-400 focus:border-[#3182F6] focus:outline-none focus:ring-2 focus:ring-blue-100"
        />
      </div>

      {/* 카테고리 칩 */}
      <div className="scrollbar-hide -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1">
        <CategoryChip
          id="favorites"
          label="즐겨찾기"
          count={favorites.length}
          active={activeChip === 'favorites'}
          onClick={() => setActiveChip('favorites')}
        />
        {CATEGORY_ORDER.map((c: CategoryMeta) => {
          const Icon = CATEGORY_ICON[c.id];
          return (
            <CategoryChip
              key={c.id}
              id={c.id}
              label={c.label}
              Icon={Icon}
              active={activeChip === c.id}
              onClick={() => setActiveChip(c.id)}
            />
          );
        })}
      </div>

      {/* 리스트 */}
      {visible.length === 0 ? (
        <EmptyCard
          message={
            activeChip === 'favorites'
              ? '즐겨찾기에 저장된 회화가 아직 없어요.'
              : '검색 결과가 없어요.'
          }
        />
      ) : (
        <ul className="flex flex-col gap-2">
          {visible.map((p, idx) => {
            const key = `${p.jp}::${p.ko}`;
            const isFav = favoriteSet.has(key);
            const justCopied = copiedKey === key;
            return (
              <li
                key={`${key}-${idx}`}
                className="animate-slideUp rounded-2xl border border-gray-100 bg-white p-4 shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="flex gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="break-keep text-lg font-bold leading-tight text-gray-900">
                      {p.jp}
                    </p>
                    <p className="mt-1 font-mono text-xs text-gray-400">{p.ro}</p>
                    <div className="my-3 h-px bg-gray-100" />
                    <p className="text-sm font-semibold text-gray-700">{p.ko}</p>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <IconButton
                      label={isFav ? '즐겨찾기 해제' : '즐겨찾기 추가'}
                      onClick={() => toggleFavorite(p)}
                      active={isFav}
                      highlight="amber"
                    >
                      <Star
                        size={16}
                        fill={isFav ? '#F59E0B' : 'transparent'}
                        strokeWidth={2.2}
                      />
                    </IconButton>
                    <IconButton label="듣기" onClick={() => speakJapanese(p.jp)}>
                      <Volume2 size={16} strokeWidth={2.2} />
                    </IconButton>
                    <IconButton
                      label={justCopied ? '복사됨' : '복사'}
                      onClick={() => void handleCopy(p)}
                      active={justCopied}
                    >
                      <Copy size={16} strokeWidth={2.2} />
                    </IconButton>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function CategoryChip({
  label,
  count,
  Icon,
  active,
  onClick,
  id,
}: {
  label: string;
  count?: number;
  Icon?: typeof MessageCircle;
  active: boolean;
  onClick: () => void;
  id: ChipId;
}) {
  const isFav = id === 'favorites';
  if (isFav) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        className={`flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-all ${
          active
            ? 'bg-gradient-to-r from-[#F59E0B] to-[#D97706] text-white shadow-sm'
            : 'border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100'
        }`}
      >
        <Star size={14} fill="currentColor" strokeWidth={2} />
        <span>{label}</span>
        {typeof count === 'number' && count > 0 && (
          <span
            className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
              active ? 'bg-white/25 text-white' : 'bg-amber-200 text-amber-900'
            }`}
          >
            {count}
          </span>
        )}
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
        active
          ? 'bg-[#3182F6] text-white shadow-sm'
          : 'border border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
      }`}
    >
      {Icon && <Icon size={14} strokeWidth={2.2} />}
      <span>{label}</span>
    </button>
  );
}

function IconButton({
  label,
  onClick,
  children,
  active,
  highlight,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  active?: boolean;
  highlight?: 'amber' | 'blue';
}) {
  const activeClass =
    active && highlight === 'amber'
      ? 'border-amber-200 bg-amber-50 text-amber-600'
      : active
        ? 'border-blue-200 bg-blue-50 text-[#3182F6]'
        : 'border-gray-200 bg-white text-gray-500 hover:bg-gray-50';
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors focus:outline-none focus:ring-2 focus:ring-blue-100 ${activeClass}`}
    >
      {children}
    </button>
  );
}

function EmptyCard({ message }: { message: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-8 text-center">
      <p className="text-sm font-semibold text-gray-500">{message}</p>
    </div>
  );
}

// ─────────────────────── Translate ───────────────────────

function TranslateTab() {
  const [direction, setDirection] = useState<TranslateDirection>('ko');
  const [inputText, setInputText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [romaji, setRomaji] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedWhat, setCopiedWhat] = useState<'jp' | 'ko' | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  // 디바운싱 번역
  useEffect(() => {
    const text = inputText.trim();
    if (!text) {
      setTranslatedText('');
      setRomaji('');
      setError(null);
      setLoading(false);
      return;
    }

    const timer = window.setTimeout(() => {
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      setLoading(true);
      setError(null);

      fetch('/api/translate-text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, from: direction }),
        signal: ctrl.signal,
      })
        .then(async (res) => {
          const data = (await res.json()) as Partial<TextTranslateSuccess> & {
            error?: string;
          };
          if (!res.ok) {
            throw new Error(data.error ?? '번역에 실패했어요.');
          }
          setTranslatedText(data.translation ?? '');
          setRomaji(data.romaji ?? '');
        })
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          setError(err instanceof Error ? err.message : '알 수 없는 오류가 발생했어요.');
          setTranslatedText('');
          setRomaji('');
        })
        .finally(() => {
          if (abortRef.current === ctrl) setLoading(false);
        });
    }, TRANSLATE_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [inputText, direction]);

  const swap = () => {
    const nextDir: TranslateDirection = direction === 'ko' ? 'ja' : 'ko';
    setDirection(nextDir);
    // 결과가 있으면 입력으로 이동
    const nextInput = translatedText || '';
    setInputText(nextInput);
    setTranslatedText('');
    setRomaji('');
    setError(null);
  };

  const fromLabel = direction === 'ko' ? '한국어' : '日本語';
  const toLabel = direction === 'ko' ? '日本語' : '한국어';

  const handleCopy = async (what: 'jp' | 'ko') => {
    const resultIsJapanese = direction === 'ko';
    const payload =
      what === 'jp'
        ? resultIsJapanese
          ? translatedText
          : inputText
        : resultIsJapanese
          ? inputText
          : translatedText;
    const ok = await copyToClipboard(payload);
    if (ok) {
      setCopiedWhat(what);
      window.setTimeout(() => setCopiedWhat((cur) => (cur === what ? null : cur)), 1200);
    }
  };

  const resultIsJapanese = direction === 'ko';
  const japaneseOutput = resultIsJapanese ? translatedText : inputText;

  return (
    <section className="animate-fadeIn">
      {/* 방향 헤더 */}
      <div className="mb-3 flex items-center justify-between rounded-2xl border border-gray-100 bg-white px-4 py-3 shadow-sm">
        <div className="flex-1 text-sm font-bold text-gray-700">{fromLabel}</div>
        <button
          type="button"
          onClick={swap}
          aria-label="번역 방향 바꾸기"
          title="방향 바꾸기"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EBF3FF] text-[#3182F6] transition-colors hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-200"
        >
          <ArrowLeftRight size={16} strokeWidth={2.4} />
        </button>
        <div className="flex-1 text-right text-sm font-bold text-gray-700">{toLabel}</div>
      </div>

      {/* 입력 */}
      <div className="relative mb-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
        <textarea
          value={inputText}
          onChange={(e) => setInputText(e.target.value.slice(0, MAX_TEXT_LEN))}
          placeholder={direction === 'ko' ? '번역할 한국어를 입력해 주세요' : '번역する日本語を入力してください'}
          aria-label="번역 입력"
          rows={4}
          className="w-full resize-none bg-transparent text-base font-semibold text-gray-900 placeholder:text-gray-400 focus:outline-none"
        />
        <div className="mt-2 flex items-center justify-between">
          <span className="text-xs font-semibold text-gray-400">
            {inputText.length} / {MAX_TEXT_LEN}
          </span>
          {inputText && (
            <button
              type="button"
              onClick={() => setInputText('')}
              aria-label="입력 지우기"
              className="flex items-center gap-1 text-xs font-semibold text-gray-400 hover:text-gray-600"
            >
              <X size={14} /> 지우기
            </button>
          )}
        </div>
      </div>

      {/* 결과 */}
      {error ? (
        <div className="animate-slideUp rounded-2xl border border-red-100 bg-red-50 p-4">
          <p className="text-sm font-bold text-red-700">번역 실패</p>
          <p className="mt-1 text-sm text-red-600">{error}</p>
        </div>
      ) : loading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <Loader2 size={18} className="animate-spin text-[#3182F6]" />
          <span className="text-sm font-semibold text-gray-500">번역 중이에요…</span>
        </div>
      ) : translatedText ? (
        <div
          className="animate-slideUp rounded-2xl border border-blue-100 p-5 shadow-sm"
          style={{
            background: 'linear-gradient(135deg, #EBF3FF 0%, #F8FAFF 100%)',
          }}
        >
          <p className="break-keep text-xl font-bold leading-snug text-gray-900">
            {translatedText}
          </p>
          {romaji && (
            <p className="mt-2 font-mono text-xs text-gray-500">{romaji}</p>
          )}
          <div className="mt-4 flex gap-2">
            {resultIsJapanese && (
              <button
                type="button"
                onClick={() => speakJapanese(japaneseOutput)}
                aria-label="일본어 듣기"
                className="flex items-center gap-1.5 rounded-full bg-white/80 px-3.5 py-1.5 text-xs font-bold text-[#3182F6] transition-colors hover:bg-white"
              >
                <Volume2 size={14} strokeWidth={2.4} /> 듣기
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleCopy('jp')}
              aria-label="번역 결과 복사"
              className="flex items-center gap-1.5 rounded-full bg-white/80 px-3.5 py-1.5 text-xs font-bold text-gray-700 transition-colors hover:bg-white"
            >
              <Copy size={14} strokeWidth={2.4} />
              {copiedWhat === 'jp' ? '복사됨' : '복사'}
            </button>
          </div>
        </div>
      ) : (
        <EmptyCard message="텍스트를 입력하면 자동으로 번역돼요." />
      )}
    </section>
  );
}

// ─────────────────────── Camera ───────────────────────

function CameraTab() {
  const [preview, setPreview] = useState<string | null>(null);
  const [fileRef, setFileRef] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ImageTranslateSuccess | null>(null);
  const [copiedWhat, setCopiedWhat] = useState<'jp' | 'ko' | null>(null);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const albumInputRef = useRef<HTMLInputElement>(null);

  const reset = () => {
    setPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setFileRef(null);
    setResult(null);
    setError(null);
    if (cameraInputRef.current) cameraInputRef.current.value = '';
    if (albumInputRef.current) albumInputRef.current.value = '';
  };

  const handleFile = (file: File | null | undefined) => {
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setError('지원하지 않는 이미지 형식이에요. (JPEG, PNG, GIF, WEBP)');
      return;
    }
    setError(null);
    setResult(null);
    setFileRef(file);
    setPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
  };

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const translate = async () => {
    if (!fileRef) return;
    setLoading(true);
    setError(null);
    try {
      const { base64, mediaType } = await resizeImage(fileRef);
      const res = await fetch('/api/translate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64, mediaType }),
      });
      const data = (await res.json()) as Partial<ImageTranslateSuccess> & { error?: string };
      if (!res.ok) throw new Error(data.error ?? '이미지 번역에 실패했어요.');
      setResult({
        original: data.original ?? '',
        translation: data.translation ?? '',
        romaji: data.romaji ?? '',
        context: data.context ?? '',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : '알 수 없는 오류가 발생했어요.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (what: 'jp' | 'ko', text: string) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedWhat(what);
      window.setTimeout(() => setCopiedWhat((cur) => (cur === what ? null : cur)), 1200);
    }
  };

  return (
    <section className="animate-fadeIn">
      {/* 숨겨진 input */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
      <input
        ref={albumInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      {!preview && !result && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="flex flex-col items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-[#3182F6] to-[#1B64DA] p-6 text-white shadow-sm transition-transform hover:scale-[0.99] focus:outline-none focus:ring-2 focus:ring-blue-300"
            >
              <Camera size={26} strokeWidth={2.2} />
              <span className="text-sm font-bold">카메라 촬영</span>
            </button>
            <button
              type="button"
              onClick={() => albumInputRef.current?.click()}
              className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white p-6 text-gray-700 shadow-sm transition-transform hover:scale-[0.99] focus:outline-none focus:ring-2 focus:ring-blue-200"
            >
              <BookOpen size={26} strokeWidth={2.2} />
              <span className="text-sm font-bold">앨범에서 선택</span>
            </button>
          </div>
          <div className="mt-4 rounded-2xl border border-amber-100 bg-amber-50 p-4">
            <p className="text-sm font-bold text-amber-800">촬영 팁</p>
            <ul className="mt-2 list-disc pl-5 text-xs font-semibold text-amber-700">
              <li>글자가 잘 보이도록 정면에서 가까이 촬영해 주세요.</li>
              <li>흔들림과 그림자를 피하면 정확도가 올라가요.</li>
              <li>메뉴판, 간판, 주의사항 라벨 등 어떤 이미지든 OK!</li>
            </ul>
          </div>
        </>
      )}

      {preview && !result && (
        <div className="animate-slideUp">
          <div className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="선택한 이미지 미리보기" className="max-h-80 w-full object-contain" />
            <button
              type="button"
              onClick={reset}
              aria-label="이미지 취소"
              title="취소"
              className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-gray-700 shadow-sm hover:bg-white"
            >
              <X size={16} strokeWidth={2.4} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => void translate()}
            disabled={loading}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#3182F6] to-[#1B64DA] px-4 py-4 text-sm font-bold text-white shadow-sm transition-opacity hover:opacity-95 focus:outline-none focus:ring-2 focus:ring-blue-300 disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                이미지를 분석하고 있어요…
              </>
            ) : (
              <>
                <Sparkles size={16} strokeWidth={2.4} />
                AI로 번역하기
              </>
            )}
          </button>

          {error && (
            <div className="mt-3 animate-slideUp rounded-2xl border border-red-100 bg-red-50 p-4">
              <p className="text-sm font-bold text-red-700">번역 실패</p>
              <p className="mt-1 text-sm text-red-600">{error}</p>
              <button
                type="button"
                onClick={() => void translate()}
                className="mt-3 rounded-full bg-red-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-red-700"
              >
                다시 시도
              </button>
            </div>
          )}
        </div>
      )}

      {result && (
        <div className="animate-slideUp space-y-3">
          {result.context && (
            <div className="rounded-2xl border border-amber-100 bg-amber-50 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-amber-600">상황</p>
              <p className="mt-1 text-sm font-semibold text-amber-800">{result.context}</p>
            </div>
          )}

          {result.original && (
            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              <p className="text-xs font-bold uppercase tracking-wide text-gray-400">원문 (日本語)</p>
              <p className="mt-2 whitespace-pre-wrap break-keep text-lg font-bold leading-snug text-gray-900">
                {result.original}
              </p>
              {result.romaji && (
                <p className="mt-2 font-mono text-xs text-gray-500">{result.romaji}</p>
              )}
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => speakJapanese(result.original)}
                  className="flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-bold text-[#3182F6] hover:bg-gray-50"
                >
                  <Volume2 size={14} strokeWidth={2.4} /> 듣기
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopy('jp', result.original)}
                  className="flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-bold text-gray-700 hover:bg-gray-50"
                >
                  <Copy size={14} strokeWidth={2.4} />
                  {copiedWhat === 'jp' ? '복사됨' : '복사'}
                </button>
              </div>
            </div>
          )}

          <div
            className="rounded-2xl border border-blue-100 p-5 shadow-sm"
            style={{
              background: 'linear-gradient(135deg, #EBF3FF 0%, #F8FAFF 100%)',
            }}
          >
            <p className="text-xs font-bold uppercase tracking-wide text-[#3182F6]">번역</p>
            <p className="mt-2 whitespace-pre-wrap break-keep text-xl font-bold leading-snug text-gray-900">
              {result.translation || '(번역할 일본어 텍스트를 찾지 못했어요)'}
            </p>
            {result.translation && (
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopy('ko', result.translation)}
                  className="flex items-center gap-1.5 rounded-full bg-white/80 px-3.5 py-1.5 text-xs font-bold text-gray-700 hover:bg-white"
                >
                  <Copy size={14} strokeWidth={2.4} />
                  {copiedWhat === 'ko' ? '복사됨' : '복사'}
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={reset}
            className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm font-bold text-gray-700 hover:bg-gray-50"
          >
            다른 이미지 번역하기
          </button>
        </div>
      )}
    </section>
  );
}
