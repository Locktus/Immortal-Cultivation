import { FormEvent, useEffect, useState } from "react";

export function AccountSettings() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"loading" | "ready" | "saved" | "error">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("/api/auth/me")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error?.message ?? "Unable to load account.");
        setUsername(data.user.username);
        setEmail(data.user.email);
        setStatus("ready");
      })
      .catch((caught) => {
        setStatus("error");
        setMessage(caught instanceof Error ? caught.message : "Unable to load account.");
      });
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("loading");
    setMessage("");
    try {
      const response = await fetch("/api/users/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error?.message ?? "Unable to update account.");
      setUsername(data.user.username);
      setStatus("saved");
      setMessage("Account settings saved.");
    } catch (caught) {
      setStatus("error");
      setMessage(caught instanceof Error ? caught.message : "Unable to update account.");
    }
  }

  return (
    <main className="page">
      <div className="page-heading">
        <p className="eyebrow">Account</p>
        <h1>Account Settings</h1>
      </div>
      <section className="content-card">
        {status === "loading" && message === "" ? (
          <p>Loading account...</p>
        ) : (
          <form className="form-stack" onSubmit={submit}>
            <label>
              Username
              <input value={username} onChange={(event) => setUsername(event.target.value)} minLength={3} maxLength={30} required />
            </label>
            <label>
              Email
              <input value={email} readOnly />
            </label>
            {message && <p className={status === "error" ? "form-error" : "form-success"} role="status">{message}</p>}
            <button className="primary-button" type="submit" disabled={status === "loading"}>Save Changes</button>
          </form>
        )}
      </section>
    </main>
  );
}
