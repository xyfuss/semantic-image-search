import { useState, useEffect } from "react";
import Login from "./Login";
import Gallery from "./Gallery";
import Upload from "./Upload";
import SearchBar from "./SearchBar";
import { getToken, setToken } from "./api";

export default function App() {
  const [token, setTokenState] = useState(getToken());
  const [refresh, setRefresh] = useState(0);
  const [query, setQuery] = useState("");

  useEffect(() => {
    function handleExpired() {
      setTokenState(null);
    }
    window.addEventListener("auth-expired", handleExpired);
    return () => window.removeEventListener("auth-expired", handleExpired);
  }, []);

  function handleLogout() {
    setToken(null);
    setTokenState(null);
  }

  if (!token) {
    return <Login onLogin={() => setTokenState(getToken())} />;
  }

  return (
    <div>
      <button onClick={handleLogout}>Log out</button>
      <Upload
        onUploaded={() => {
          setQuery("");
          setRefresh((n) => n + 1);
        }}
      />
      <SearchBar
        key={`search-${refresh}`}
        onSearch={setQuery}
        onClear={() => setQuery("")}
        active={query !== ""}
      />
      <Gallery key={`gallery-${refresh}`} query={query} />
    </div>
  );
}
