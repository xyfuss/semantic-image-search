import { useState } from "react";
import type { FormEvent } from "react";
import { request, setToken } from "./api";
import type { TokenResponse } from "./types";

interface LoginProps {
  onLogin: () => void;
}

export default function Login({ onLogin }: LoginProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"login" | "register">("login");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      if (mode === "register") {
        await request("/auth/register", {
          method: "POST",
          body: JSON.stringify({ username, password })
        });
      }
      const data = await request<TokenResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ username, password })
      });
      setToken(data.access_token);
      onLogin();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <h1>{mode === "login" ? "Login" : "Create account"}</h1>

      <input
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        placeholder="Username"
      />
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Password"
      />

      {error && <p style={{color: "crimson"}}>{error}</p>}

      <button type="submit">{mode === "login" ? "Log in" : "Register"}</button>
      <button
        type="button"
        onClick={() => setMode(mode === "login" ? "register" : "login")}
      >
        {mode === "login" ? "Need an account?" : "Have an account?"}
      </button>
     </form>
  )

}
