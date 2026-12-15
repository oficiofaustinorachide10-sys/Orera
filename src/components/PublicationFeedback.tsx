import React, { useEffect, useState } from 'react';
import { MessageSquare, Send, Star, Trash2, User } from 'lucide-react';
import { authFetch } from '../lib/authClient';
import type {
  PublicationComment,
  PublicationEntityType,
  PublicationSummary,
  SessionData,
} from '../types/orera';

interface EngagementBadgeProps {
  summary?: PublicationSummary;
  onClick?: () => void;
}

export const PublicationEngagementBadge: React.FC<EngagementBadgeProps> = ({
  summary,
  onClick,
}) => {
  const avg = summary?.averageStars ?? 0;
  const ratingsCount = summary?.ratingsCount ?? 0;
  const commentsCount = summary?.commentsCount ?? 0;

  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-3 rounded-full border border-purple-100 bg-[#FAF7FF] px-3 py-1 text-[11px] font-semibold text-[#2E1065] hover:border-purple-300 transition-colors"
      title="Avaliar com estrelas e ver comentários"
    >
      <span className="inline-flex items-center gap-1 tabular-nums">
        <Star
          className={`h-3.5 w-3.5 ${
            ratingsCount > 0 ? 'fill-amber-400 text-amber-500' : 'text-purple-400'
          }`}
          aria-hidden="true"
        />
        <span>{ratingsCount > 0 ? `${avg} (${ratingsCount})` : 'Dar estrelas'}</span>
      </span>
      <span className="h-3 w-px bg-purple-200" aria-hidden="true" />
      <span className="inline-flex items-center gap-1 tabular-nums text-[#5B21B6]">
        <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{commentsCount}</span>
      </span>
    </button>
  );
};

interface PublicationFeedbackPanelProps {
  entityType: PublicationEntityType;
  entityId: number;
  session: SessionData | null;
  onRequireAuth: () => void;
  onEngagementUpdated?: () => Promise<void>;
}

export const PublicationFeedbackPanel: React.FC<PublicationFeedbackPanelProps> = ({
  entityType,
  entityId,
  session,
  onRequireAuth,
  onEngagementUpdated,
}) => {
  const [summary, setSummary] = useState<PublicationSummary>({
    averageStars: 0,
    ratingsCount: 0,
    totalStars: 0,
    commentsCount: 0,
    userRating: null,
  });
  const [comments, setComments] = useState<PublicationComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [hoverStar, setHoverStar] = useState<number | null>(null);
  const [submittingStar, setSubmittingStar] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const loadFeedback = async () => {
    setLoading(true);
    try {
      const url = `./api/publications/${entityType}/${entityId}/feedback`;
      const res = session ? await authFetch(url).catch(() => fetch(url)) : await fetch(url);
      if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
        const json = await res.json();
        if (json.summary) setSummary(json.summary);
        if (Array.isArray(json.comments)) setComments(json.comments);
      }
    } catch {
      // Static fallback environments omit backend comments
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeedback();
  }, [entityType, entityId, session?.user.id]);

  const handleRateStars = async (stars: number) => {
    if (!session) {
      onRequireAuth();
      return;
    }
    setSubmittingStar(true);
    setFeedbackMsg(null);
    try {
      const res = await authFetch(`/api/publications/${entityType}/${entityId}/stars`, {
        method: 'POST',
        body: JSON.stringify({ rating: stars }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedbackMsg({ ok: false, text: json.error || 'Erro ao registar estrelas.' });
      } else {
        setSummary(json.summary);
        setFeedbackMsg({ ok: true, text: `Atribuiu ${stars} estrela(s) a esta publicação.` });
        if (onEngagementUpdated) await onEngagementUpdated();
      }
    } catch {
      setFeedbackMsg({ ok: false, text: 'Inicie sessão com conta Google para atribuir estrelas.' });
    } finally {
      setSubmittingStar(false);
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) {
      onRequireAuth();
      return;
    }
    if (!commentText.trim()) return;
    setSubmittingComment(true);
    setFeedbackMsg(null);
    try {
      const res = await authFetch(`/api/publications/${entityType}/${entityId}/comments`, {
        method: 'POST',
        body: JSON.stringify({ content: commentText.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedbackMsg({ ok: false, text: json.error || 'Erro ao publicar comentário.' });
      } else {
        setCommentText('');
        setSummary(json.summary);
        setComments((prev) => [json.comment, ...prev]);
        if (onEngagementUpdated) await onEngagementUpdated();
      }
    } catch {
      setFeedbackMsg({ ok: false, text: 'Não foi possível enviar o comentário.' });
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    try {
      const res = await authFetch(`/api/publications/comments/${commentId}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (res.ok) {
        setComments((prev) => prev.filter((c) => c.id !== commentId));
        if (json.summary) setSummary(json.summary);
        if (onEngagementUpdated) await onEngagementUpdated();
      }
    } catch {
      // Ignore error
    }
  };

  const activeStarValue = hoverStar ?? summary.userRating ?? 0;
  const isModerator =
    session &&
    ['editor', 'coordenador', 'administrador', 'superadministrador'].includes(session.user.role);

  return (
    <div className="mt-6 border-t border-purple-100 pt-6 space-y-5">
      {/* Star Rating Bar (Replaces Likes) */}
      <div className="rounded-2xl border border-purple-100 bg-[#FAF7FF]/80 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#5B21B6]">
            Avaliação por Estrelas
          </p>
          <p className="mt-0.5 text-xs text-stone-600">
            {summary.ratingsCount > 0
              ? `Média de ${summary.averageStars} / 5 (${summary.ratingsCount} avaliação${
                  summary.ratingsCount > 1 ? 'ões' : ''
                } · ${summary.totalStars} ★)`
              : 'Seja a primeira pessoa a dar estrelas a esta publicação.'}
          </p>
        </div>

        <div className="flex items-center gap-1.5" role="group" aria-label="Dar estrelas">
          {[1, 2, 3, 4, 5].map((starValue) => {
            const filled = activeStarValue >= starValue;
            return (
              <button
                key={starValue}
                type="button"
                disabled={submittingStar}
                onMouseEnter={() => setHoverStar(starValue)}
                onMouseLeave={() => setHoverStar(null)}
                onClick={() => handleRateStars(starValue)}
                aria-label={`Dar ${starValue} estrela${starValue > 1 ? 's' : ''}`}
                className="rounded-lg p-1.5 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B21B6]"
              >
                <Star
                  className={`h-6 w-6 transition-colors ${
                    filled
                      ? 'fill-amber-400 text-amber-500'
                      : 'text-purple-300 hover:text-amber-400'
                  }`}
                />
              </button>
            );
          })}
          {summary.userRating && (
            <span className="ml-2 text-xs font-bold text-[#4C1D95]">
              Sua nota: {summary.userRating}★
            </span>
          )}
        </div>
      </div>

      {feedbackMsg && (
        <div
          className={`rounded-xl border px-3.5 py-2 text-xs ${
            feedbackMsg.ok
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          {feedbackMsg.text}
        </div>
      )}

      {/* Comments Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="font-serif text-base font-bold text-[#2E1065] flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-[#5B21B6]" aria-hidden="true" />
            <span>Comentários ({summary.commentsCount})</span>
          </h4>
        </div>

        {session ? (
          <form onSubmit={handlePostComment} className="space-y-2.5">
            <textarea
              rows={2}
              required
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder={`Comentar como ${session.user.displayName}...`}
              className="w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-[#5B21B6] focus:outline-none"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submittingComment || !commentText.trim()}
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#5B21B6] to-[#4C1D95] px-4 py-2 text-xs font-semibold text-white hover:from-[#4C1D95] hover:to-[#3B0764] disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                {submittingComment ? 'A publicar...' : 'Publicar Comentário'}
              </button>
            </div>
          </form>
        ) : (
          <div className="rounded-xl border border-purple-100 bg-purple-50/50 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <p className="text-xs text-stone-600">
              Entre com a sua conta Google para comentar e atribuir estrelas às publicações da ORERA.
            </p>
            <button
              type="button"
              onClick={onRequireAuth}
              className="rounded-full bg-[#4C1D95] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3B0764] shrink-0"
            >
              Entrar com Conta Google
            </button>
          </div>
        )}

        {loading ? (
          <p className="text-xs text-stone-500">A carregar comentários...</p>
        ) : comments.length === 0 ? (
          <p className="text-xs text-stone-500">Ainda não existem comentários nesta publicação.</p>
        ) : (
          <div className="space-y-3">
            {comments.map((c) => {
              const canDelete = Boolean(session && (c.userId === session.user.id || isModerator));
              return (
                <div
                  key={c.id}
                  className="rounded-xl border border-purple-100 bg-white p-3.5 text-sm space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="h-7 w-7 rounded-full overflow-hidden bg-purple-100 flex items-center justify-center shrink-0">
                        {c.authorAvatar ? (
                          <img
                            src={c.authorAvatar}
                            alt={c.authorName}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <User className="h-3.5 w-3.5 text-[#5B21B6]" aria-hidden="true" />
                        )}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-[#2E1065]">{c.authorName}</p>
                        <p className="text-[10px] text-stone-400">
                          {new Date(c.createdAt).toLocaleDateString('pt-PT', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </p>
                      </div>
                    </div>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDeleteComment(c.id)}
                        className="rounded-lg p-1 text-stone-400 hover:bg-red-50 hover:text-red-700"
                        aria-label="Eliminar comentário"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="text-xs leading-relaxed text-stone-700 whitespace-pre-line pl-9">
                    {c.content}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
