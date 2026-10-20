declare module "jsfxr" {
  export const sfxr: {
    generate(preset: string, options?: { sound_vol?: number; sample_rate?: number; sample_size?: number }): unknown;
    toWebAudio(synth: unknown, ctx: AudioContext): AudioBufferSourceNode | undefined;
    toAudio(synth: unknown): { play(): void };
    play(synth: unknown): void;
  };
}
