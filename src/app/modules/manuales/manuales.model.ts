export interface PreguntaManual {
  question: string;
  answer: string;
}

export interface ArticuloManual {
  id: string;
  title: string;
  summary: string;
  route: string;
  permission?: string;
  keywords: string[];
  before: string;
  steps: string[];
  result: string;
  faq: PreguntaManual[];
  related: string[];
}

export interface CapituloManual {
  id: string;
  number: number;
  title: string;
  description: string;
  icon: string;
  articles: ArticuloManual[];
}

export interface DocumentoManual {
  version: string;
  updatedAt: string;
  title: string;
  organization: string;
  introduction: string;
  gettingStarted: string[];
  glossary: { term: string; definition: string }[];
  chapters: CapituloManual[];
}

export interface ResultadoManual {
  article: ArticuloManual;
  chapter: CapituloManual;
}
