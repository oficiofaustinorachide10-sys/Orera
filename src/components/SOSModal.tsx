import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  PhoneCall,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';

interface SOSModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SOSModal: React.FC<SOSModalProps> = ({ isOpen, onClose }) => {
  const [mode, setMode] = useState<'form' | 'lookup'>('form');
  const [phone, setPhone] = useState('');
  const [violenceType, setViolenceType] = useState('Violência Doméstica');
  const [urgency, setUrgency] = useState<'critica' | 'alta' | 'media'>('critica');
  const [description, setDescription] = useState('');
  const [reporterName, setReporterName] = useState('');
  const [location, setLocation] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successRef, setSuccessRef] = useState<{ referenceCode: string; message: string } | null>(
    null,
  );

  // Status lookup state
  const [lookupCode, setLookupCode] = useState('');
  const [lookupResult, setLookupResult] = useState<{
    referenceCode: string;
    status: string;
    updatedAt: string;
  } | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/sos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone,
          violenceType,
          urgency,
          description,
          reporterName,
          location,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Não foi possível enviar o pedido. Tente novamente.');
      } else {
        setSuccessRef({
          referenceCode: data.referenceCode,
          message: data.message,
        });
        setPhone('');
        setDescription('');
        setReporterName('');
        setLocation('');
      }
    } catch {
      setErrorMsg('Falha de ligação. Verifique a sua internet e tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    setLookupResult(null);
    if (!lookupCode.trim()) return;
    setLookupLoading(true);
    try {
      const res = await fetch(
        `/api/sos/status/${encodeURIComponent(lookupCode.trim().toUpperCase())}`,
      );
      const data = await res.json();
      if (!res.ok) {
        setLookupError(data.error || 'Código não encontrado.');
      } else {
        setLookupResult(data);
      }
    } catch {
      setLookupError('Erro ao consultar o estado do pedido.');
    } finally {
      setLookupLoading(false);
    }
  };

  const handleQuickExit = () => {
    setSuccessRef(null);
    setErrorMsg(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/70 p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sos-modal-title"
    >
      <div className="my-auto w-full max-w-xl rounded-2xl border border-stone-200 bg-white shadow-2xl overflow-hidden">
        {/* Urgent Header */}
        <div className="flex items-center justify-between gap-4 border-b border-red-200 bg-red-50 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-700 text-white">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="sos-modal-title" className="text-lg font-bold text-stone-900">
                Pedido de Socorro e Apoio Imediato
              </h2>
              <p className="text-xs text-red-900">
                Sem cadastro obrigatório · Atendimento confidencial pela equipa ORERA
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleQuickExit}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-100 transition-colors whitespace-nowrap shrink-0"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Saída Rápida
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="flex items-center justify-between border-b border-stone-200 bg-stone-50 px-5 py-2.5 sm:px-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMode('form')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                mode === 'form'
                  ? 'bg-white text-stone-900 shadow-sm border border-stone-200'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Enviar Pedido de Socorro
            </button>
            <button
              type="button"
              onClick={() => setMode('lookup')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                mode === 'lookup'
                  ? 'bg-white text-stone-900 shadow-sm border border-stone-200'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Consultar Código
            </button>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1 text-xs text-stone-500">
            <Lock className="h-3 w-3" aria-hidden="true" />
            Acesso restrito à coordenação
          </span>
        </div>

        {mode === 'lookup' ? (
          <div className="p-5 sm:p-6">
            <p className="text-sm text-stone-600 leading-relaxed">
              Se já enviou um pedido de socorro anteriormente, introduza o seu código (ex.:{' '}
              <span className="font-mono font-medium text-stone-900">SOS-2026-1234</span>) para
              verificar o estado do atendimento. Por segurança, nenhum dado pessoal é exibido aqui.
            </p>
            <form onSubmit={handleLookup} className="mt-4 flex gap-2">
              <input
                type="text"
                value={lookupCode}
                onChange={(e) => setLookupCode(e.target.value)}
                placeholder="Ex: SOS-2026-4821"
                className="flex-1 rounded-lg border border-stone-300 px-3.5 py-2.5 font-mono text-sm text-stone-900 focus:border-[#4C1D95] focus:outline-none"
              />
              <button
                type="submit"
                disabled={lookupLoading}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#4C1D95] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#3B0764] disabled:opacity-60"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                {lookupLoading ? 'A procurar...' : 'Verificar'}
              </button>
            </form>

            {lookupError && (
              <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                {lookupError}
              </p>
            )}

            {lookupResult && (
              <div className="mt-4 rounded-xl border border-stone-200 bg-stone-50 p-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-semibold text-stone-900">
                    {lookupResult.referenceCode}
                  </span>
                  <span className="text-xs font-semibold text-[#4C1D95]">
                    Estado: {lookupResult.status}
                  </span>
                </div>
                <p className="mt-2 text-xs text-stone-600">
                  Última atualização:{' '}
                  {new Date(lookupResult.updatedAt).toLocaleString('pt-PT')}
                </p>
              </div>
            )}
          </div>
        ) : successRef ? (
          <div className="p-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-xl font-bold text-stone-900">
              Pedido Recebido com Confidencialidade
            </h3>
            <p className="mt-2 text-sm text-stone-600 leading-relaxed">{successRef.message}</p>
            <div className="mt-5 rounded-xl border border-stone-200 bg-stone-50 p-4">
              <p className="text-xs text-stone-500">Guarde o seu código de acompanhamento:</p>
              <p className="mt-1 font-mono text-2xl font-bold tracking-wider text-[#4C1D95] tabular-nums">
                {successRef.referenceCode}
              </p>
            </div>
            <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
              <button
                type="button"
                onClick={handleQuickExit}
                className="rounded-lg bg-stone-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-stone-800"
              >
                Fechar e Voltar em Segurança
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
            <p className="text-sm leading-relaxed text-stone-700">
              Não precisa de criar conta nem fazer login. Conte-nos o que está a acontecer e deixe
              o seu número de telemóvel para que a nossa equipa de apoio entre em contacto consigo.
            </p>

            {errorMsg && (
              <div
                className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
                role="alert"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="sos-phone"
                  className="block text-xs font-semibold text-stone-800 mb-1.5"
                >
                  Número de Telemóvel / WhatsApp *
                </label>
                <div className="relative">
                  <PhoneCall
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
                    aria-hidden="true"
                  />
                  <input
                    id="sos-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Ex: +258 84 000 0000"
                    className="w-full rounded-lg border border-stone-300 bg-white pl-9 pr-3 py-2.5 text-sm text-stone-900 focus:border-red-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="sos-type"
                  className="block text-xs font-semibold text-stone-800 mb-1.5"
                >
                  Tipo de Situação *
                </label>
                <select
                  id="sos-type"
                  value={violenceType}
                  onChange={(e) => setViolenceType(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 focus:border-[#4C1D95] focus:outline-none"
                >
                  <option value="Violência Doméstica">Violência Doméstica</option>
                  <option value="Violência Baseada no Género">Violência Baseada no Género</option>
                  <option value="Assédio ou Abuso">Assédio ou Abuso</option>
                  <option value="Casamento Prematuro / Forçado">Casamento Prematuro / Forçado</option>
                  <option value="Apoio Psicológico ou Jurídico">Apoio Psicológico ou Jurídico</option>
                  <option value="Outro Pedido de Proteção">Outro Pedido de Proteção</option>
                </select>
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-stone-800 mb-1.5">
                Nível de Urgência
              </span>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'critica', label: 'Imediata (Perigo)' },
                  { id: 'alta', label: 'Alta (Hoje)' },
                  { id: 'media', label: 'Orientação' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setUrgency(opt.id as 'critica' | 'alta' | 'media')}
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                      urgency === opt.id
                        ? opt.id === 'critica'
                          ? 'border-red-700 bg-red-700 text-white'
                          : 'border-[#4C1D95] bg-[#4C1D95] text-white'
                        : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="sos-desc"
                className="block text-xs font-semibold text-stone-800 mb-1.5"
              >
                Conte o que está a acontecer *
              </label>
              <textarea
                id="sos-desc"
                required
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Descreva a situação, se está segura neste momento e a melhor forma ou horário para a equipa ligar..."
                className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-red-600 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="sos-name"
                  className="block text-xs font-medium text-stone-700 mb-1.5"
                >
                  Nome ou Iniciais (Opcional)
                </label>
                <input
                  id="sos-name"
                  type="text"
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                  placeholder="Pode deixar em branco"
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-[#4C1D95] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="sos-location"
                  className="block text-xs font-medium text-stone-700 mb-1.5"
                >
                  Bairro / Cidade / Província (Opcional)
                </label>
                <input
                  id="sos-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Para agilizar o apoio local"
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-[#4C1D95] focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-2 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
              <p className="text-xs text-stone-500">
                Sigilo garantido. Apenas coordenadoras autorizadas acedem a este registo.
              </p>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-700 px-5 py-3 text-sm font-semibold text-white hover:bg-red-800 transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <PhoneCall className="h-4 w-4" aria-hidden="true" />
                {submitting ? 'A enviar pedido...' : 'Enviar Pedido de Socorro'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
