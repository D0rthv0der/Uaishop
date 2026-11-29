"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Landmark,
  Leaf,
  Mountain,
  Wallet,
  Wrench,
  Tractor,
  RotateCcw,
} from "lucide-react";
import { ListingPhoto } from "@/components/ListingPhoto";
import { OPERATION_TYPE_ORDER, sortTipoServicos } from "@/lib/operationTypes";
import { formatBRL } from "@/lib/money";
import {
  recommendTractors,
  type DecisionAnswers,
  type ScoreableTractor,
} from "@/lib/scoreTractor";

type Answers = DecisionAnswers;

const STORAGE_KEY = "uaishop:apoio-decisao";

const EMPTY_ANSWERS: Answers = {
  tamanho: "",
  cultura: "",
  terreno: "",
  orcamento: "",
  tipoServico: "",
};

type StoredDecision = {
  answers: Answers;
  step: number;
  finished: boolean;
};

function readStoredDecision(): StoredDecision | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<StoredDecision>;
    if (!data || typeof data !== "object") return null;
    const answers = { ...EMPTY_ANSWERS, ...(data.answers ?? {}) };
    const step = typeof data.step === "number" && data.step >= 0 ? data.step : 0;
    const finished = Boolean(data.finished);
    return { answers, step, finished };
  } catch {
    return null;
  }
}

function writeStoredDecision(value: StoredDecision) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch {
    // Storage cheio ou bloqueado: o fluxo segue sem persistência.
  }
}

function clearStoredDecision() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

type DecisionTractor = ScoreableTractor & {
  id: string;
  titulo: string;
  images: { image_url: string }[];
  model: ScoreableTractor["model"] & { brand: { nome: string } };
};

type StepOption = {
  value: string;
  label: string;
  hint?: string;
};

const STEPS: {
  key: keyof Answers;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  required: boolean;
  options?: StepOption[];
  inputType?: "number";
  skipLabel?: string;
}[] = [
  {
    key: "tamanho",
    title: "Qual é o total da área de trabalho?",
    subtitle: "Isso ajuda a estimar a potência ideal do trator.",
    icon: <Landmark className="w-6 h-6" />,
    required: true,
    options: [
      { value: "pequena", label: "Pequena", hint: "Até 50 hectares" },
      { value: "media", label: "Média", hint: "51 a 200 hectares" },
      { value: "grande", label: "Grande", hint: "Acima de 200 hectares" },
    ],
  },
  {
    key: "cultura",
    title: "Qual a cultura ou atividade principal?",
    subtitle: "Cada lavoura pede um trator diferente.",
    icon: <Leaf className="w-6 h-6" />,
    required: true,
    options: [
      { value: "hortifruti", label: "Hortifruti", hint: "Horta e verdura" },
      { value: "cafe", label: "Café / Perenes", hint: "Café e fruta" },
      { value: "graos", label: "Grãos", hint: "Soja, milho e similares" },
      { value: "pecuaria", label: "Pecuária", hint: "Pasto e gado" },
      { value: "misto", label: "Misto / Outros", hint: "Várias culturas" },
    ],
  },
  {
    key: "terreno",
    title: "Como é o terreno da propriedade?",
    subtitle: "Terrenos irregulares pedem mais tração e potência.",
    icon: <Mountain className="w-6 h-6" />,
    required: false,
    skipLabel: "Pular esta pergunta",
    options: [
      { value: "plano", label: "Plano", hint: "Áreas mais planas" },
      { value: "ondulado", label: "Ondulado", hint: "Suaves elevações" },
      { value: "irregular", label: "Acidentado", hint: "Morros e irregularidades" },
    ],
  },
  {
    key: "orcamento",
    title: "Qual o seu orçamento máximo?",
    subtitle: "Opcional — usamos para priorizar opções dentro da faixa.",
    icon: <Wallet className="w-6 h-6" />,
    required: false,
    inputType: "number",
    skipLabel: "Não informar orçamento",
  },
  {
    key: "tipoServico",
    title: "Qual o principal tipo de serviço?",
    subtitle: "Vamos cruzar com os anúncios do catálogo.",
    icon: <Wrench className="w-6 h-6" />,
    required: false,
    skipLabel: "Qualquer serviço",
    options: OPERATION_TYPE_ORDER.map((nome) => ({ value: nome, label: nome })),
  },
];

export default function DecisionClient({
  tractors,
  servicos,
  catalogLimited = false,
}: {
  tractors: DecisionTractor[];
  servicos?: string[];
  catalogLimited?: boolean;
}) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>(EMPTY_ANSWERS);
  const [finished, setFinished] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const stored = readStoredDecision();
      if (stored) {
        setAnswers(stored.answers);
        setStep(Math.min(stored.step, STEPS.length - 1));
        setFinished(stored.finished);
      }
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!ready) return;
    writeStoredDecision({ answers, step, finished });
  }, [answers, step, finished, ready]);

  const steps = useMemo(() => {
    const tipos: StepOption[] = sortTipoServicos(
      (servicos?.length ? servicos : [...OPERATION_TYPE_ORDER]).map((nome) => ({
        nome,
      }))
    ).map((servico) => ({ value: servico.nome, label: servico.nome }));

    return STEPS.map((item) =>
      item.key === "tipoServico" ? { ...item, options: tipos } : item
    );
  }, [servicos]);

  const current = steps[step];
  const progress = finished
    ? 100
    : Math.round(((step + 1) / steps.length) * 100);

  const recommended = useMemo(() => {
    if (!finished) return [];
    return recommendTractors(tractors, answers);
  }, [finished, tractors, answers]);

  function setAnswer(key: keyof Answers, value: string) {
    setAnswers((prev) => ({ ...prev, [key]: value }));
  }

  function canContinue() {
    if (!current.required) return true;
    if (current.inputType === "number") {
      return answers.orcamento.trim() !== "" && Number(answers.orcamento) > 0;
    }
    return Boolean(answers[current.key]);
  }

  function goNext() {
    if (current.required && !canContinue()) return;
    if (step < steps.length - 1) {
      setStep((s) => s + 1);
      return;
    }
    setFinished(true);
  }

  function skip() {
    setAnswer(current.key, "");
    if (step < steps.length - 1) setStep((s) => s + 1);
    else setFinished(true);
  }

  function restart() {
    clearStoredDecision();
    setAnswers(EMPTY_ANSWERS);
    setStep(0);
    setFinished(false);
  }

  if (!ready) {
    return (
      <div className="rounded-2xl border border-earth-200 bg-white p-8 text-center text-sm text-earth-500 shadow-sm">
        Carregando suas respostas...
      </div>
    );
  }

  if (finished) {
    return (
      <div className="space-y-8">
        <div className="rounded-2xl border border-earth-200 bg-white p-5 shadow-sm sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold text-earth-900">
                Tratores para a sua fazenda
              </h2>
              <p className="text-earth-500 mt-1">
                Os que mais combinam com o que você respondeu.
                {catalogLimited
                  ? " A lista usa os anúncios mais recentes; os mais antigos não entram nesta conta."
                  : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={restart}
              className="inline-flex items-center gap-2 text-sm font-semibold text-primary-700 hover:text-primary-900"
            >
              <RotateCcw className="w-4 h-4" /> Responder de novo
            </button>
          </div>
        </div>

        {recommended.length === 0 ? (
          <div className="bg-white p-10 rounded-2xl border border-earth-200 text-center shadow-sm">
            <Tractor className="w-14 h-14 text-earth-300 mx-auto mb-4" />
            <p className="text-earth-700 font-semibold">
              Nenhum trator à venda combina bem com o que você respondeu.
            </p>
            <p className="text-sm text-earth-500 mt-2 mb-6">
              Tente ampliar o orçamento, o tipo de serviço ou o porte informado.
            </p>
            <button
              type="button"
              onClick={restart}
              className="bg-primary-700 hover:bg-primary-800 text-white font-bold px-5 py-2.5 rounded-lg"
            >
              Ajustar respostas
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {recommended.map((tractor, index) => (
              <div
                key={tractor.id}
                className="bg-white rounded-2xl shadow-sm border border-earth-200 overflow-hidden flex flex-col"
              >
                <div className="relative h-48 bg-earth-100">
                  <ListingPhoto
                    src={tractor.images[0]?.image_url}
                    alt={tractor.titulo}
                    mode="thumb"
                    wrapperClassName="absolute inset-0"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute top-3 left-3 bg-primary-700 text-white px-2.5 py-1 text-xs font-bold rounded-md">
                    {index === 0 ? "Melhor para você" : `#${index + 1}`}
                  </div>
                  <div className="absolute top-3 right-3 bg-white/95 text-primary-800 px-2.5 py-1 text-xs font-bold rounded-md border border-primary-100">
                    {tractor.compatibility}% combina
                  </div>
                </div>

                <div className="p-5 flex-grow flex flex-col">
                  <div className="text-xs font-semibold uppercase tracking-wide text-earth-400 mb-1">
                    {tractor.model.brand.nome}
                  </div>
                  <h3 className="text-lg font-bold text-earth-900 mb-2">
                    {tractor.titulo}
                  </h3>
                  <div className="text-xl font-extrabold text-primary-700 mb-3">
                    {formatBRL(tractor.preco)}
                  </div>
                  <div className="text-sm text-earth-600 mb-5 flex-grow space-y-1">
                    <p>
                      Potência:{" "}
                      <span className="font-semibold text-earth-900">
                        {tractor.model.potencia} cv
                      </span>
                    </p>
                    <p>
                      Tração:{" "}
                      <span className="font-semibold text-earth-900">
                        {tractor.model.tracao}
                      </span>
                    </p>
                    <p>
                      Serviço:{" "}
                      <span className="font-semibold text-earth-900">
                        {tractor.tipo_servico}
                      </span>
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Link
                      href={`/anuncios/${tractor.id}`}
                      className="flex-1 text-center bg-primary-700 hover:bg-primary-800 text-white font-semibold py-2.5 rounded-lg transition-colors"
                    >
                      Ver anúncio
                    </Link>
                    <Link
                      href={`/comparar?ids=${tractor.id}`}
                      className="flex-1 text-center bg-white border border-earth-300 text-earth-700 hover:bg-earth-50 font-semibold py-2.5 rounded-lg transition-colors"
                    >
                      Comparar
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-6">
        <div className="flex items-center justify-between text-sm text-earth-500 mb-2">
          <span>
            Pergunta {step + 1} de {steps.length}
          </span>
          <span>{progress}%</span>
        </div>
        <div className="h-2 rounded-full bg-earth-200 overflow-hidden">
          <div
            className="h-full bg-primary-600 transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="rounded-2xl border border-earth-200 bg-white p-5 shadow-sm sm:p-8">
        <div className="flex items-start gap-3 mb-8">
          <div className="w-12 h-12 rounded-xl bg-primary-50 text-primary-700 flex items-center justify-center flex-shrink-0">
            {current.icon}
          </div>
          <div>
            <h2 className="text-xl font-extrabold leading-tight text-earth-900 sm:text-2xl">
              {current.title}
            </h2>
            <p className="text-earth-500 mt-1">{current.subtitle}</p>
          </div>
        </div>

        {current.inputType === "number" ? (
          <div className="space-y-4">
            <input
              type="number"
              min={0}
              step={1000}
              value={answers.orcamento}
              onChange={(e) => setAnswer("orcamento", e.target.value)}
              placeholder="Ex: 250000"
              className="w-full px-4 py-3 border border-earth-300 rounded-xl text-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
            />
            <p className="text-sm text-earth-500">
              Informe o valor máximo em reais que pretende investir.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {current.options?.map((option) => {
              const selected = answers[current.key] === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setAnswer(current.key, option.value)}
                  className={`text-left rounded-xl border px-4 py-4 transition-all ${
                    selected
                      ? "border-primary-600 bg-primary-50 ring-1 ring-primary-600"
                      : "border-earth-200 hover:border-primary-300 hover:bg-earth-50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-bold text-earth-900">
                        {option.label}
                      </div>
                      {option.hint && (
                        <div className="text-sm text-earth-500 mt-1">
                          {option.hint}
                        </div>
                      )}
                    </div>
                    {selected && (
                      <span className="w-6 h-6 rounded-full bg-primary-700 text-white flex items-center justify-center flex-shrink-0">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-8 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg font-semibold text-earth-600 hover:bg-earth-50 disabled:opacity-40 disabled:pointer-events-none"
          >
            <ArrowLeft className="w-4 h-4" /> Voltar
          </button>

          <div className="flex flex-col sm:flex-row gap-2">
            {!current.required && (
              <button
                type="button"
                onClick={skip}
                className="px-4 py-2.5 rounded-lg font-semibold text-earth-500 hover:text-earth-800 hover:bg-earth-50"
              >
                {current.skipLabel || "Pular"}
              </button>
            )}
            <button
              type="button"
              onClick={goNext}
              disabled={current.required && !canContinue()}
              className="inline-flex items-center justify-center gap-2 bg-primary-700 hover:bg-primary-800 disabled:opacity-50 disabled:pointer-events-none text-white font-bold px-5 py-2.5 rounded-lg transition-colors"
            >
              {step === steps.length - 1 ? "Ver tratores" : "Continuar"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
