import { useState } from "react";
import type { SessionStartRequest } from "../application/session";
import type { Progress } from "../application/progress";
import type { Category, QuestionBank, QuestionPack } from "../domain/question";
import { sessionLabel } from "./labels";

const categoryCards = [
  { category: "TWK", title: "Wawasan Kebangsaan", symbol: "▤", theme: "purple" },
  { category: "TIU", title: "Intelegensia Umum", symbol: "◇", theme: "mint" },
  { category: "TKP", title: "Karakteristik Pribadi", symbol: "◎", theme: "peach" },
] satisfies { category: Category; title: string; symbol: string; theme: string }[];

type QuizHomeProps = {
  bank: QuestionBank;
  progress: Progress;
  ready: boolean;
  onStart(request: SessionStartRequest): void;
  onResume(): void;
};

function PackCard({ pack, symbol, theme, ready, onStart }: {
  pack: QuestionPack;
  symbol: string;
  theme: string;
  ready: boolean;
  onStart(request: SessionStartRequest): void;
}) {
  function startPack() {
    onStart({ mode: pack.mode, packId: pack.id });
  }

  if (pack.description) {
    return (
      <button className="topic-pack" type="button" disabled={!ready} onClick={startPack}>
        <span>
          <strong>{pack.title}</strong>
          <span className="topic-pack-description">{pack.description}</span>
        </span>
        <span className="topic-pack-count">{pack.questionIds.length} soal</span>
      </button>
    );
  }

  return (
    <article className="category-card">
      <div className="card-topline">
        <span className={`card-icon card-icon-${theme}`} aria-hidden="true">{symbol}</span>
        <span className="card-meta">{pack.questionIds.length} soal</span>
      </div>
      <h3>{pack.title}</h3>
      <button className="button button-category" type="button" disabled={!ready}
        aria-label={`Mulai ${pack.title}`} onClick={startPack}>
        Mulai
      </button>
    </article>
  );
}

export function QuizHome({ bank, progress, ready, onStart, onResume }: QuizHomeProps) {
  const [selectedCategory, setSelectedCategory] = useState<Category>("TWK");
  const activeCategory = categoryCards.find(({ category }) => category === selectedCategory) ?? categoryCards[0];
  const topicPacks = bank.packs.filter((pack) =>
    pack.mode === "practice" && pack.category === selectedCategory && !pack.combinedTopics);
  const combinedPacks = bank.packs.filter((pack) =>
    pack.mode === "practice" && pack.category === selectedCategory && pack.combinedTopics);
  const mixedPacks = bank.packs.filter((pack) => pack.mode === "practice" && pack.category === "mixed");
  const tryoutPacks = bank.packs.filter((pack) => pack.mode === "tryout");

  return (
    <>
      <section className="hero" aria-labelledby="home-title">
        <div className="hero-content">
          <div className="hero-label"><span aria-hidden="true">✦</span> Persiapan CPNS</div>
          <h1 id="home-title">Latihan SKD</h1>
          <p>Latih satu materi, gabungkan materi dalam satu kategori, atau mulai simulasi SKD lengkap.</p>
          <div className="hero-actions">
            <a className="button hero-button" href="#materi">Pilih materi</a>
            <a className="button hero-link" href="#tryout">Pilih tryout</a>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-orbit hero-orbit-large" />
          <div className="hero-orbit hero-orbit-small" />
          <div className="art-card art-card-back" />
          <div className="art-card art-card-front">
            <div className="art-card-top"><i /><i /></div>
            <div className="art-card-line"><i /><b /><b /></div>
            <div className="art-card-line art-card-line-active"><i /><b /><b /></div>
            <div className="art-card-line"><i /><b /><b /></div>
          </div>
          <span className="art-sparkle">✦</span>
          <span className="art-star">✧</span>
        </div>
      </section>

      {progress.active && (
        <section className="resume-card" aria-labelledby="resume-title">
          <div>
            <h2 id="resume-title">Sesi belum selesai</h2>
            <p>{sessionLabel(progress.active.request, progress.active.packTitle)} · Soal {progress.active.position + 1} dari {progress.active.entries.length}</p>
          </div>
          <button className="button button-primary" type="button" onClick={onResume}>Lanjutkan sesi</button>
        </section>
      )}

      <section id="materi" className="home-section" aria-labelledby="categories-title">
        <div className="section-heading">
          <h2 id="categories-title">Latihan per kategori</h2>
          <p>Pembahasan muncul setelah tiap jawaban.</p>
        </div>
        <div className="category-filters" aria-label="Pilih kategori" role="group">
          {categoryCards.map(({ category, title }) => (
            <button key={category} className="button button-secondary" type="button"
              aria-label={`${category} — ${title}`} aria-pressed={category === selectedCategory}
              onClick={() => setSelectedCategory(category)}>{category}</button>
          ))}
        </div>
        <div className="section-heading practice-group-heading">
          <h3>Gabungan materi {selectedCategory}</h3>
          <p>15 soal dari semua materi {selectedCategory}.</p>
        </div>
        <div className="category-grid">
          {combinedPacks.map((pack) => (
            <PackCard key={pack.id} pack={pack} symbol="≋" theme={activeCategory.theme} ready={ready} onStart={onStart} />
          ))}
        </div>
        <div className="section-heading practice-group-heading">
          <h3>Paket per materi {selectedCategory}</h3>
        </div>
        <div className={selectedCategory === "TIU" ? "category-grid category-grid-topics" : "category-grid"}>
          {topicPacks.map((pack) => (
            <PackCard key={pack.id} pack={pack} symbol={activeCategory.symbol} theme={activeCategory.theme}
              ready={ready} onStart={onStart} />
          ))}
        </div>
      </section>

      <section className="home-section" aria-labelledby="mixed-title">
        <div className="section-heading">
          <h2 id="mixed-title">Latihan gabungan TWK, TIU, dan TKP</h2>
          <p>5 TWK, 5 TIU, dan 5 TKP di setiap paket.</p>
        </div>
        <div className="category-grid">
          {mixedPacks.map((pack) => (
            <PackCard key={pack.id} pack={pack} symbol="≋" theme="mint" ready={ready} onStart={onStart} />
          ))}
        </div>
      </section>

      <section id="tryout" className="home-section" aria-labelledby="tryout-title">
        <div className="section-heading">
          <h2 id="tryout-title">Tryout SKD</h2>
          <p>100 menit per paket. Pembahasan tersedia setelah selesai.</p>
        </div>
        <div className="category-grid">
          {tryoutPacks.map((pack) => (
            <PackCard key={pack.id} pack={pack} symbol="◷" theme="purple" ready={ready} onStart={onStart} />
          ))}
        </div>
      </section>

      <section className="home-section" aria-labelledby="retry-title">
        <article className="tool-card">
          <span className="card-icon card-icon-mint" aria-hidden="true">↺</span>
          <div className="tool-content">
            <h2 id="retry-title">Ulang Soal</h2>
            <p>{progress.retryIds.length > 0 ? `${progress.retryIds.length} soal perlu dilatih lagi.` : "Selesaikan latihan untuk mengisi daftar ulang."}</p>
            <button className="button button-secondary" type="button" disabled={!ready || progress.retryIds.length === 0}
              onClick={() => onStart({ mode: "retry" })}>Mulai ulang soal</button>
          </div>
        </article>
      </section>
    </>
  );
}
