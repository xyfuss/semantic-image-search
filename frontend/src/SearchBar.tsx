import { useState } from 'react';
import type { FormEvent } from 'react';

interface SearchBarProps {
  onSearch: (query: string) => void;
  onClear: () => void;
  active: boolean;
}

export default function SearchBar({ onSearch, onClear, active }: SearchBarProps) {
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
        placeholder="Input Query"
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
