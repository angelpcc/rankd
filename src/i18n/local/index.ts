// Textos de la app, por idioma.
//
// El español va DENTRO del archivo principal: es el idioma de casi todo el
// público y el de respaldo cuando falta una frase. El inglés se descarga solo
// cuando alguien lo usa (loadLanguage): antes iban los dos idiomas enteros en
// el archivo principal, y cada visitante descargaba ~4.900 frases que no iba a
// leer.

type Bundle = Record<string, string>;
type Module = { default?: Bundle };

const merge = (modules: Record<string, Module>): Bundle =>
  Object.values(modules).reduce<Bundle>((acc, m) => (m.default ? { ...acc, ...m.default } : acc), {});

const es = merge(import.meta.glob<Module>('./es/*.ts', { eager: true }));

// Import dinámico: Vite lo saca a un archivo aparte que se pide al usarlo.
const lazy: Record<string, () => Promise<{ default: Bundle }>> = {
  en: () => import('./bundle-en'),
};

export const SUPPORTED = ['es', 'en'] as const;

const messages: Record<string, { translation: Bundle }> = {
  es: { translation: es },
};

export default messages;

/** Carga los textos de un idioma que no viene en el archivo principal. */
export async function loadBundle(lang: string): Promise<Bundle | null> {
  const load = lazy[lang];
  return load ? (await load()).default : null;
}
