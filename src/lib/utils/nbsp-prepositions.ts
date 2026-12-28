const PARTICLE_SPACE =
  /(?<=^|[^\p{L}\p{N}])(в|и|с|к|о|у|а|от|до|на|по|за|из|не|для|при|без)(?: |\u00A0)(?=\S)/giu;

export function nbspPrepositions(text: string): string {
  return text.replace(PARTICLE_SPACE, "$1\u00A0");
}
