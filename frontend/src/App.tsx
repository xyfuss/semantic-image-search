import { useState } from "react";
import Login from "./Login";
import Gallery from "./Gallery";
import { getToken, setToken } from "./api";

export default function App() {
  const [token, setTokenState] = useState(getToken());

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
      <Gallery />
    </div>
  );
}
