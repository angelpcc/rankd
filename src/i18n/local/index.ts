// Spanish is the bundled fallback. English is loaded only when requested.
const modules = import.meta.glob<{ default: Record<string, string> }>('./es/*.ts', { eager: true });
const translation = Object.assign({}, ...Object.values(modules).map(module => module.default));
export default { es: { translation } };
