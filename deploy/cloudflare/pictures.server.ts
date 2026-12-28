import manifest from "./dist/pictures.json";
export const pictures = () => manifest as Record<string, string>;
