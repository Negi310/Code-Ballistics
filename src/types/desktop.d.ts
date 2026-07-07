export {};

declare global {
  interface Window {
    codeBallisticsDesktop?: {
      platform: string;
      serverUrl: string | null;
    };
  }
}
