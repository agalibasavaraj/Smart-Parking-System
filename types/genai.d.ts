declare module '@google/genai' {
  export const Modality: { IMAGE: string };

  type GenerateContentArgs = {
    model?: string;
    contents?: any;
    config?: any;
  };

  export class GoogleGenAI {
    constructor(opts?: { apiKey?: string });
    models: {
      generateContent: (args?: GenerateContentArgs) => Promise<any>;
    };
  }

  export default GoogleGenAI;
}
