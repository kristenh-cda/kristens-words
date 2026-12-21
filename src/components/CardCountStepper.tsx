type Props = {
  value: number;
  min?: number;
  max?: number;
  onChange: (v: number) => void;
};

export function CardCountStepper({ value, min = 1, max = 10, onChange }: Props) {
  return (
    <select aria-label="Number of words to display" value={value} onChange={(event) => onChange(Number(event.target.value))}
      className="h-12 rounded-full border border-gray-200 bg-white px-4 text-xl font-semibold text-gray-800">
      {Array.from({ length: max - min + 1 }, (_, index) => <option key={min + index} value={min + index}>{min + index}</option>)}
    </select>
  );
}
