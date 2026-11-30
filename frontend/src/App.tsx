import { useState } from "react";
import Login from "./Login";
import Gallery from "./Gallery";
import Upload from "./Upload";
import { getToken, setToken } from "./api";

export default function App() {
  const [token, setTokenState] = useState(getToken());
  const [refresh, setRefresh] = useState(0);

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
      <Upload onUploaded={() => setRefresh((n) => n + 1)} />
      <Gallery key={refresh} />
    </div>
  );
}
