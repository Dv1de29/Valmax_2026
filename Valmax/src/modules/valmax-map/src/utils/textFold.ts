const FOLD: Record<string, string> = { ă: 'a', â: 'a', î: 'i', ș: 's', ş: 's', ț: 't', ţ: 't', é: 'e', è: 'e', á: 'a', í: 'i', ó: 'o', ú: 'u', ü: 'u', ö: 'o' };

export function foldText(text: string): string {
  return text.toLowerCase().replace(/[ăâîșşțţéèáíóúüö]/g, (char) => FOLD[char] ?? char);
}
