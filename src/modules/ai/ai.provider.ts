export type CompleteJsonParams = {
  system: string;
  user: string;
  model?: string;
};

export interface AIProvider {
  completeJson(params: CompleteJsonParams): Promise<string>;
}
