import React, { useEffect, useState } from 'react';
import { CheckCircle2, ShieldX, X } from 'lucide-react';
import { OreraLogo } from './OreraLogo';

interface CardVerifyViewProps {
  token: string;
  onClose: () => void;
}

export const CardVerifyView: React.FC<CardVerifyViewProps> = ({ token, onClose }) => {
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<{
    valid: boolean;
    cardNumber?: string;
    memberName?: string;
    memberRole?: string;
    status?: string;
    expiresAt?: string;
    error?: string;
  } | null>(null);

  useEffect(() => {
    const verify = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/cards/verify/${encodeURIComponent(token)}`);
        setResult(await res.json());
      } catch {
        setResult({ valid: false, error: 'Erro ao verificar cartão.' });
      } finally {
        setLoading(false);
      }
    };
    verify();
  }, [token]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-200 pb-4">
          <OreraLogo variant="header" />
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-stone-500">
            A verificar autenticidade do cartão...
          </p>
        ) : result?.valid ? (
          <div className="mt-5 space-y-4 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-700" />
            <h2 className="text-lg font-bold text-stone-950">Cartão Autêntico e Activo</h2>
            <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 text-left text-sm space-y-1.5">
              <p>
                <strong>Titular:</strong> {result.memberName}
              </p>
              <p>
                <strong>Número do Cartão:</strong>{' '}
                <span className="font-mono">{result.cardNumber}</span>
              </p>
              <p>
                <strong>Função Associativa:</strong> {result.memberRole}
              </p>
              <p>
                <strong>Validade:</strong>{' '}
                {result.expiresAt ? new Date(result.expiresAt).toLocaleDateString('pt-PT') : '—'}
              </p>
            </div>
            <p className="text-xs text-stone-500">
              Verificação pública protegida: nenhum dado pessoal sensível é exposto.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-3 text-center">
            <ShieldX className="mx-auto h-10 w-10 text-red-700" />
            <h2 className="text-lg font-bold text-stone-950">Cartão Não Válido</h2>
            <p className="text-sm text-stone-600">
              {result?.error || 'Este cartão encontra-se suspenso, expirado ou não foi reconhecido.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
