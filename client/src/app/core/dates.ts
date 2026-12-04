/** Interpreta "2026-05-14" (con o sin hora) como fecha local, para que no se corra un día. */
export function parseLocalDate(value: string): Date {
  const [year, month, day] = value.substring(0, 10).split('-').map(Number);
  return new Date(year, month - 1, day);
}

/** Fecha legible, por ejemplo "14 de mayo de 2026". */
export function formatDate(value: string): string {
  return parseLocalDate(value).toLocaleDateString('es-CR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/** La fecha local en formato "AAAA-MM-DD". */
export function toIsoDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
