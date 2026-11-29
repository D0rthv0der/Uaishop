export type DecisionAnswers = {
  tamanho: string;
  cultura: string;
  terreno: string;
  orcamento: string;
  tipoServico: string;
};

export type ScoreableTractor = {
  preco: number;
  tipo_servico: string;
  model: {
    potencia: number;
    tracao: string;
  };
};

export const DECISION_MIN_SCORE = 45;

export function scoreTractor(tractor: ScoreableTractor, answers: DecisionAnswers) {
  let score = 50;
  let minPotencia = 0;
  let maxPotencia = 9999;

  if (answers.tamanho === "pequena") maxPotencia = 90;
  if (answers.tamanho === "media") {
    minPotencia = 70;
    maxPotencia = 150;
  }
  if (answers.tamanho === "grande") minPotencia = 110;

  if (answers.cultura === "hortifruti" || answers.cultura === "cafe") {
    maxPotencia = Math.min(maxPotencia, 90);
  }
  if (answers.cultura === "graos") {
    minPotencia = Math.max(minPotencia, 95);
  }
  if (answers.cultura === "pecuaria") {
    minPotencia = Math.max(minPotencia, 60);
    maxPotencia = Math.min(maxPotencia, 160);
  }

  if (answers.terreno === "irregular" || answers.terreno === "ondulado") {
    minPotencia = Math.max(minPotencia, 70);
  }

  // Área e cultura podem puxar a faixa para lados opostos. Sem isso o intervalo fica vazio.
  if (minPotencia > maxPotencia) {
    const baixo = maxPotencia;
    maxPotencia = minPotencia;
    minPotencia = baixo;
  }

  const pot = tractor.model.potencia;
  if (pot >= minPotencia && pot <= maxPotencia) score += 30;
  else if (pot >= minPotencia - 20 && pot <= maxPotencia + 30) score += 10;
  else score -= 25;

  const mid = (minPotencia + Math.min(maxPotencia, 400)) / 2;
  score += Math.max(0, 15 - Math.abs(pot - mid) / 10);

  if (answers.terreno === "irregular") {
    if (String(tractor.model.tracao).toLowerCase().includes("4")) score += 12;
    else score -= 8;
  }

  if (answers.tipoServico) {
    if (
      String(tractor.tipo_servico)
        .toLowerCase()
        .includes(answers.tipoServico.toLowerCase())
    ) {
      score += 15;
    } else {
      score -= 5;
    }
  }

  const maxPreco = answers.orcamento ? parseFloat(answers.orcamento) : NaN;
  if (!isNaN(maxPreco) && maxPreco > 0) {
    if (tractor.preco <= maxPreco) score += 12;
    else if (tractor.preco <= maxPreco * 1.15) score += 2;
    else score -= 20;
  }

  return Math.round(Math.max(0, Math.min(100, score)));
}

export function recommendTractors<T extends ScoreableTractor>(
  tractors: T[],
  answers: DecisionAnswers,
  minScore = DECISION_MIN_SCORE
) {
  return tractors
    .map((tractor) => ({
      ...tractor,
      compatibility: scoreTractor(tractor, answers),
    }))
    .filter((tractor) => tractor.compatibility >= minScore)
    .sort((a, b) => b.compatibility - a.compatibility);
}
