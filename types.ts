
export interface JSAItem {
  id: string;
  step: string;
  hazards: string;
  controls: string;
  riskProbability: number; // 1 (Low), 2 (Medium), 3 (High)
  riskSeverity: number;    // 1 (Low), 2 (Medium), 3 (High)
}

export interface JSADocument {
  id: string;
  title: string; // Job Position
  department: string;
  supervisor: string;
  date: string;
  items: JSAItem[];
  updatedAt: number;
}

export interface AICompletionResponse {
  items: {
    step: string;
    hazards: string;
    controls: string;
    riskProbability: number;
    riskSeverity: number;
  }[];
}
