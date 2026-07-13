import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.tsx";
import { Button } from "../components/ui";
import { Field, AuthShell } from "./Login";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await register(name, email, password);
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mendaftar.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Daftar Akun">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Nama" value={name} onChange={setName} />
        <Field label="Email" value={email} onChange={setEmail} type="email" />
        <Field label="Password (min 6 karakter)" value={password} onChange={setPassword} type="password" />
        {error && <p className="text-sm text-rose-600">{error}</p>}
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? "Memproses…" : "Daftar"}
        </Button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-500">
        Sudah punya akun?{" "}
        <Link to="/login" className="font-medium text-indigo-600">
          Masuk
        </Link>
      </p>
    </AuthShell>
  );
}
