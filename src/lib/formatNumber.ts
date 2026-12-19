import i18n from 'i18next';

/**
 * Número con decimales en el formato del idioma: 66,2 en español, 66.2 en
 * inglés. Antes se pintaba con toFixed (siempre punto) junto a textos con
 * coma ("Ligero (-63,5 kg)") y en la misma pantalla convivían los dos.
 */
export function fmtDecimal(n: number, maxDecimals = 1, minDecimals = 0): string {
  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';
  return n.toLocaleString(locale, { minimumFractionDigits: minDecimals, maximumFractionDigits: maxDecimals, useGrouping: false });
}
