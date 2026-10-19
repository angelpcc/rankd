const modules = import.meta.glob<{ default: Record<string, string> }>('./en/*.ts', { eager: true });
const translation: Record<string, string> = Object.assign({}, ...Object.values(modules).map(module => module.default));
export default translation;
