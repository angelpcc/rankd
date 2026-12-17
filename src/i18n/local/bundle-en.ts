// Todos los textos en inglés juntos, para que Vite los saque a UN solo archivo
// que se descarga cuando alguien usa la app en inglés (ver ./index.ts).
type Module = { default?: Record<string, string> };

const modules = import.meta.glob<Module>('./en/*.ts', { eager: true });

export default Object.values(modules).reduce<Record<string, string>>(
  (acc, m) => (m.default ? { ...acc, ...m.default } : acc),
  {},
);
