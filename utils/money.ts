export const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
};

export const parseCurrencyInput = (value: string): number => {
  // Remove non-numeric chars except comma/dot
  const cleaned = value.replace(/[^\d.,]/g, '');
  // Replace comma with dot for float parsing
  const standard = cleaned.replace(',', '.');
  return parseFloat(standard) || 0;
};