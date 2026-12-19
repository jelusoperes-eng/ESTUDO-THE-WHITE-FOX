import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  FolderSync,
  Link2,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { DEFAULT_DRIVE_REFERENCE_URL } from '../data/careersConfig';
import {
  CareerProfileConfig,
  MateriaSubject,
  QuestionItem,
  ReferenceSourceItem,
} from '../types/pcmg';

interface ReferenceSourcesPanelProps {
  careerConfig: CareerProfileConfig;
  materiasCatalog: MateriaSubject[];
  referenceSources: ReferenceSourceItem[];
  nomeGuerra: string;
  onAddOrUpdateSource: (source: ReferenceSourceItem, extractedQuestions?: QuestionItem[]) => void;
  onToggleSourceActive: (id: string) => void;
  onDeleteSource: (id: string) => void;
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler o arquivo PDF.'));
    reader.onload = () => {
      const res = String(reader.result || '');
      const commaIdx = res.indexOf(',');
      resolve(commaIdx >= 0 ? res.slice(commaIdx + 1) : res);
    };
    reader.readAsDataURL(file);
  });
}

export const ReferenceSourcesPanel: React.FC<ReferenceSourcesPanelProps> = ({
  careerConfig,
  materiasCatalog,
  referenceSources,
  nomeGuerra,
  onAddOrUpdateSource,
  onToggleSourceActive,
  onDeleteSource,
}) => {
  const [linkTitle, setLinkTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [pdfTitle, setPdfTitle] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const subtopicsPayload = useMemo(() => {
    const list: Array<{ id: string; discipline: string; code: string; title: string }> = [];
    for (const subj of materiasCatalog) {
      for (const item of subj.items) {
        list.push({
          id: item.id,
          discipline: subj.name,
          code: item.code,
          title: item.title,
        });
      }
    }
    return list.slice(0, 120);
  }, [materiasCatalog]);

  const processMaterial = async (payload: {
    sourceId: string;
    title: string;
    kind: 'pdf' | 'link';
    url?: string;
    pdfBase64?: string;
  }) => {
    setBusyId(payload.sourceId);
    setFeedback(null);
    try {
      const resp = await fetch('/api/materials/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceId: payload.sourceId,
          title: payload.title,
          kind: payload.kind,
          url: payload.url || '',
          pdfBase64: payload.pdfBase64 || '',
          careerLabel: careerConfig.label,
          banca: careerConfig.banca,
          disciplines: careerConfig.disciplines.map((d) => d.discipline),
          subtopics: subtopicsPayload,
          nomeGuerra,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error || 'Falha ao processar material de referência.');
      }
      const source = data.source as ReferenceSourceItem;
      const questions = Array.isArray(data.questions) ? (data.questions as QuestionItem[]) : [];
      onAddOrUpdateSource(source, questions);
      setFeedback({
        type: 'ok',
        text:
          questions.length > 0
            ? `Material "${source.title}" processado! ${questions.length} questão(ões) extraída(s) e vinculada(s) ao Edital Verticalizado, Questões e Matérias.`
            : `Material "${source.title}" salvo e ativado nas Fontes & Referências.`,
      });
      return true;
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao processar a fonte.',
      });
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const handleUploadPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 11.5 * 1024 * 1024) {
      setFeedback({
        type: 'err',
        text: 'O PDF deve ter no máximo 11,5 MB para extração automática.',
      });
      if (fileRef.current) fileRef.current.value = '';
      return;
    }
    try {
      const base64 = await readFileAsBase64(file);
      const customTitle = pdfTitle.trim() || file.name.replace(/\.pdf$/i, '');
      const ok = await processMaterial({
        sourceId: `src-pdf-${Date.now()}`,
        title: customTitle,
        kind: 'pdf',
        pdfBase64: base64,
      });
      if (ok) setPdfTitle('');
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao ler PDF.',
      });
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleAttachLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUrl = linkUrl.trim();
    if (!cleanUrl) return;
    const ok = await processMaterial({
      sourceId: `src-link-${Date.now()}`,
      title: linkTitle.trim(),
      kind: 'link',
      url: cleanUrl,
    });
    if (ok) {
      setLinkTitle('');
      setLinkUrl('');
    }
  };

  const handleSyncSource = async (src: ReferenceSourceItem) => {
    if (!src.url) return;
    await processMaterial({
      sourceId: src.id,
      title: src.title,
      kind: 'link',
      url: src.url,
    });
  };

  const totalActive = referenceSources.filter((s) => s.active).length;

  return (
    <div className="space-y-4">
      <div
        className="rounded-xl border p-4"
        style={{
          backgroundColor: 'var(--bg-superficie)',
          borderColor: 'var(--borda)',
        }}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3
              className="font-display text-sm font-extrabold flex items-center gap-1.5"
              style={{ color: 'var(--marca)' }}
            >
              <Sparkles className="h-4 w-4" style={{ color: 'var(--primaria)' }} aria-hidden="true" />
              <span>Fontes & Referências Ativas ({totalActive})</span>
            </h3>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--texto-secundario)' }}>
              Os resumos didáticos, o Tutor Fox e o extrator automático de questões priorizam todos os
              PDFs e links marcados como ativos abaixo para{' '}
              <strong style={{ color: 'var(--texto-principal)' }}>{careerConfig.label}</strong>.
            </p>
          </div>
          <a
            href={DEFAULT_DRIVE_REFERENCE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition-colors hover:opacity-85"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--borda)',
              color: 'var(--primaria)',
            }}
          >
            <span>Abrir Pasta Drive</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>
      </div>

      {feedback && (
        <div
          className="rounded-xl border px-3.5 py-2.5 text-xs font-semibold"
          style={{
            backgroundColor: feedback.type === 'ok' ? 'var(--sucesso-bg)' : 'var(--erro-bg)',
            borderColor: feedback.type === 'ok' ? 'var(--sucesso)' : 'var(--erro)',
            color: feedback.type === 'ok' ? 'var(--sucesso)' : 'var(--erro)',
          }}
        >
          {feedback.text}
        </div>
      )}

      {/* Upload PDF & Attach Link */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Upload PDF */}
        <div
          className="rounded-xl border p-3.5 space-y-2.5"
          style={{
            backgroundColor: 'var(--bg-superficie)',
            borderColor: 'var(--borda)',
          }}
        >
          <p className="text-xs font-extrabold uppercase tracking-wide" style={{ color: 'var(--marca)' }}>
            Enviar PDF (Apostila, Edital ou Prova)
          </p>
          <input
            type="text"
            value={pdfTitle}
            onChange={(e) => setPdfTitle(e.target.value)}
            placeholder="Título opcional (ex: Simulado CRS 2024)"
            className="w-full rounded-lg border px-3 py-1.5 text-xs outline-none"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--borda)',
              color: 'var(--texto-principal)',
            }}
          />
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf"
            onChange={handleUploadPdf}
            className="hidden"
          />
          <button
            type="button"
            disabled={busyId !== null}
            onClick={() => fileRef.current?.click()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-60"
            style={{ backgroundColor: '#15457F' }}
          >
            {busyId?.startsWith('src-pdf-') ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              {busyId?.startsWith('src-pdf-')
                ? 'Lendo PDF e extraindo questões...'
                : 'Selecionar PDF e Extrair Questões'}
            </span>
          </button>
          <p className="text-[10px]" style={{ color: 'var(--texto-secundario)' }}>
            Máx. 11,5 MB. Questões prontas encontradas são enviadas automaticamente para Questões e Matérias.
          </p>
        </div>

        {/* Attach HTTPS Link */}
        <form
          onSubmit={handleAttachLink}
          className="rounded-xl border p-3.5 space-y-2.5"
          style={{
            backgroundColor: 'var(--bg-superficie)',
            borderColor: 'var(--borda)',
          }}
        >
          <p className="text-xs font-extrabold uppercase tracking-wide" style={{ color: 'var(--marca)' }}>
            Anexar Link HTTPS ou Pasta do Drive
          </p>
          <input
            type="text"
            value={linkTitle}
            onChange={(e) => setLinkTitle(e.target.value)}
            placeholder="Nome do material (ex: Resumo Direitos Humanos)"
            className="w-full rounded-lg border px-3 py-1.5 text-xs outline-none"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--borda)',
              color: 'var(--texto-principal)',
            }}
          />
          <div className="flex gap-2">
            <input
              type="url"
              required
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://..."
              className="flex-1 min-w-0 rounded-lg border px-3 py-1.5 text-xs outline-none"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--borda)',
                color: 'var(--texto-principal)',
              }}
            />
            <button
              type="submit"
              disabled={busyId !== null}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-white cursor-pointer shrink-0 disabled:opacity-60"
              style={{ backgroundColor: '#0F766E' }}
            >
              {busyId?.startsWith('src-link-') ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>Anexar</span>
            </button>
          </div>
          <p className="text-[10px]" style={{ color: 'var(--texto-secundario)' }}>
            Suporta páginas HTTPS públicas, PDFs diretos e pastas públicas do Google Drive.
          </p>
        </form>
      </div>

      {/* Sources List */}
      <div className="space-y-2.5">
        {referenceSources.map((src) => {
          const isSyncing = busyId === src.id;
          return (
            <div
              key={src.id}
              className="rounded-xl border p-3.5 space-y-2"
              style={{
                backgroundColor: src.active ? 'var(--bg-card)' : 'var(--bg-superficie)',
                borderColor: src.active ? 'var(--primaria)' : 'var(--borda)',
                opacity: src.active ? 1 : 0.72,
              }}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <span
                    className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                    style={{
                      backgroundColor: 'var(--destaque-suave)',
                      color: 'var(--primaria)',
                    }}
                  >
                    {src.kind === 'pdf' ? (
                      <FileText className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Link2 className="h-4 w-4" aria-hidden="true" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className="text-xs sm:text-sm font-extrabold"
                        style={{ color: 'var(--texto-principal)' }}
                      >
                        {src.title}
                      </span>
                      {(src.isDefault || src.id === 'src-drive-default') && (
                        <span
                          className="rounded px-1.5 py-0.5 text-[10px] font-bold"
                          style={{
                            backgroundColor: 'var(--destaque-suave)',
                            color: 'var(--marca)',
                          }}
                        >
                          Pré-carregado
                        </span>
                      )}
                      {typeof src.extractedQuestionCount === 'number' && src.extractedQuestionCount > 0 && (
                        <span
                          className="rounded px-1.5 py-0.5 text-[10px] font-bold"
                          style={{
                            backgroundColor: 'var(--sucesso-bg)',
                            color: 'var(--sucesso)',
                          }}
                        >
                          {src.extractedQuestionCount} questões extraídas
                        </span>
                      )}
                    </div>
                    {src.url && (
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-0.5 block truncate text-[11px] underline"
                        style={{ color: 'var(--primaria)' }}
                      >
                        {src.url}
                      </a>
                    )}
                    {src.statusNote && (
                      <p className="mt-1 text-[11px]" style={{ color: 'var(--texto-secundario)' }}>
                        {src.statusNote}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {src.url && (
                    <button
                      type="button"
                      disabled={busyId !== null}
                      onClick={() => handleSyncSource(src)}
                      title="Sincronizar e extrair questões deste link"
                      className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                      style={{
                        backgroundColor: 'var(--bg-superficie)',
                        borderColor: 'var(--borda)',
                        color: 'var(--marca)',
                      }}
                    >
                      {isSyncing ? (
                        <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                      ) : (
                        <FolderSync className="h-3 w-3" aria-hidden="true" />
                      )}
                      <span>{isSyncing ? 'Sincronizando...' : 'Sincronizar'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onToggleSourceActive(src.id)}
                    className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold cursor-pointer"
                    style={{
                      backgroundColor: src.active ? 'var(--sucesso-bg)' : 'var(--bg-superficie)',
                      borderColor: src.active ? 'var(--sucesso)' : 'var(--borda)',
                      color: src.active ? 'var(--sucesso)' : 'var(--texto-secundario)',
                    }}
                  >
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    <span>{src.active ? 'Ativo' : 'Pausado'}</span>
                  </button>

                  {!(src.isDefault || src.id === 'src-drive-default') && (
                    <button
                      type="button"
                      onClick={() => onDeleteSource(src.id)}
                      aria-label={`Remover ${src.title}`}
                      className="rounded-lg border p-1.5 cursor-pointer hover:opacity-80"
                      style={{
                        backgroundColor: 'var(--bg-superficie)',
                        borderColor: 'var(--borda)',
                        color: 'var(--erro)',
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              {src.extractedText && (
                <p
                  className="line-clamp-2 rounded-lg border px-2.5 py-1.5 text-[11px] leading-relaxed"
                  style={{
                    backgroundColor: 'var(--bg-superficie)',
                    borderColor: 'var(--borda)',
                    color: 'var(--texto-secundario)',
                  }}
                >
                  {src.extractedText}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
