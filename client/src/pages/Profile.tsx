import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.tsx";
import { api } from "../api";
import { Card, Button, ConfirmDialog, useToast } from "../components/ui";
import { Field } from "./Login";

export default function Profile() {
  const { user, updateUser, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.name ?? "");
  const [photo, setPhoto] = useState(user?.photo ?? "");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const body: { name?: string; photo?: string | null; password?: string } = {
        name: name || undefined,
        photo: photo || null,
      };
      if (password) body.password = password;
      const { user: updated } = await api.put<{ user: typeof user }>("/auth/me", body);
      updateUser(updated as never);
      setPassword("");
      toast.show("Profil berhasil diperbarui.", "success");
    } catch (err) {
      toast.show(err instanceof Error ? err.message : "Gagal menyimpan.", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  if (!user) return null;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Profil Saya</h1>
      <Card className="mx-auto max-w-md">
        <div className="mb-4 flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-indigo-100 text-2xl font-bold text-indigo-600 dark:bg-indigo-900/40">
            {(user.name || "U").charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="font-semibold">{user.name}</p>
            <p className="text-sm text-slate-500">{user.email}</p>
          </div>
        </div>
        <form onSubmit={save} className="space-y-4">
          <Field label="Nama" value={name} onChange={setName} />
          <Field label="URL Foto (opsional)" value={photo ?? ""} onChange={setPhoto} />
          <Field label="Password baru (opsional)" value={password} onChange={setPassword} type="password" />
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? "Menyimpan…" : "Simpan Perubahan"}
          </Button>
        </form>
        <Button variant="danger" className="mt-4 w-full" onClick={() => setConfirmLogout(true)}>
          Keluar dari Akun
        </Button>
      </Card>

      <ConfirmDialog
        open={confirmLogout}
        title="Keluar dari Akun"
        message="Sesi login akan berakhir. Anda yakin ingin keluar?"
        onConfirm={() => {
          setConfirmLogout(false);
          handleLogout();
        }}
        onCancel={() => setConfirmLogout(false)}
      />
    </div>
  );
}
