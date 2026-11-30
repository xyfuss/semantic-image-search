import { useState } from 'react';
import type { formEvent } from 'react';

interface SearchBarProps {
  onSearch: (query: string) => void;
  onClear: () => void;
  active: boolean;
}

export default function SearchBar({ onSearch, onClear, active }: SearchbarProps) {
  const [text, setText] = useState("");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = text.trim();
    if (trimmed) onSearch(trimmed);
  }

  function handleClear() {
    setText("");
    onClear();
  }

  return (
    <form onSubmit={ handleSubmit }>
      <input

        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Describe what you're looking for..."
        maxLength={100}
      />
      <button type="submit">Search</button>
      {active && (
        <button type="button" onClick={handleClear}>
          Clear
        </button>
      )}
    </form>
  );
}
