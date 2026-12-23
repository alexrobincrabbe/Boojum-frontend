import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { useAuth } from "../../contexts/AuthContext";
import { accountAPI } from "../../services/api";

const linkStyle: React.CSSProperties = { color: "#71bbe9", textDecoration: "underline" };

export default function DeleteAccountPage() {
  const { isAuthenticated, logout, user } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async (event: React.FormEvent) => {
    event.preventDefault();
    if (confirm !== "DELETE") {
      toast.error("Type DELETE to confirm account deletion.");
      return;
    }
    if (!window.confirm("Delete your Boojum account permanently?")) {
      return;
    }
    setDeleting(true);
    try {
      await accountAPI.deleteAccount({ password, confirm });
      logout();
      toast.success("Your account has been deleted.");
      navigate("/");
    } catch (error: unknown) {
      const message =
        typeof error === "object" && error && "response" in error
          ? (error as { response?: { data?: { error?: string } } }).response?.data?.error
          : undefined;
      toast.error(message || "Could not delete the account.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-3xl mx-auto" style={{ color: "#e2e8f0", lineHeight: 1.8 }}>
        <h1 style={{ color: "#facc15", fontSize: "2rem", fontWeight: 700, marginBottom: "8px" }}>
          Delete your Boojum account
        </h1>
        <p style={{ color: "#94a3b8", marginBottom: "24px" }}>
          Boojum Games · website and Android app
        </p>

        <p>
          This page is for players of <strong>Boojum</strong>, including the Android app
          published by Boojum Games. You can request deletion of your account and associated
          data here, even if you have uninstalled the app.
        </p>

        <h2 style={{ color: "#71bbe9", fontSize: "1.15rem", marginTop: "28px" }}>
          How to delete your account
        </h2>
        <ol style={{ paddingLeft: "20px" }}>
          <li>Sign in on this website with the same account you use in the Boojum app.</li>
          <li>Return to this page if you are not already here.</li>
          <li>Type DELETE, enter your password if you use one, and confirm deletion.</li>
        </ol>
        <p>
          If you cannot sign in, email{" "}
          <a href="mailto:privacy@boojumgames.com" style={linkStyle}>
            privacy@boojumgames.com
          </a>{" "}
          from the address on the account and ask us to delete it. We will respond within 30 days.
        </p>

        <h2 style={{ color: "#71bbe9", fontSize: "1.15rem", marginTop: "28px" }}>
          What is deleted
        </h2>
        <p>
          Deleting your account permanently removes your login, email address, profile,
          scores, saved boards, and other data tied to that account. This cannot be undone.
          Anonymised gameplay statistics that no longer identify you may be kept. We may
          retain limited records where the law requires it, or to resolve disputes.
        </p>
        <p>
          More detail is in the{" "}
          <Link to="/privacy-policy" style={linkStyle}>
            privacy policy
          </Link>
          .
        </p>

        {isAuthenticated ? (
          <form
            onSubmit={(event) => void handleDelete(event)}
            style={{
              marginTop: "28px",
              padding: "20px",
              border: "1px solid #71bbe9",
              borderRadius: "12px",
              background: "#13132a",
            }}
          >
            <p style={{ marginTop: 0 }}>
              Signed in as <strong>{user?.username}</strong>. This will permanently delete
              that account.
            </p>
            <label htmlFor="delete-password" style={{ display: "block", marginBottom: "6px" }}>
              Password (leave blank if you only use Google Sign-In)
            </label>
            <input
              id="delete-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              style={{
                display: "block",
                width: "100%",
                marginBottom: "14px",
                padding: "8px 10px",
                background: "#0e0d1d",
                color: "#e2e8f0",
                border: "1px solid #71bbe9",
                borderRadius: "6px",
              }}
            />
            <label htmlFor="delete-confirm" style={{ display: "block", marginBottom: "6px" }}>
              Type DELETE to confirm
            </label>
            <input
              id="delete-confirm"
              type="text"
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              required
              style={{
                display: "block",
                width: "100%",
                marginBottom: "16px",
                padding: "8px 10px",
                background: "#0e0d1d",
                color: "#e2e8f0",
                border: "1px solid #71bbe9",
                borderRadius: "6px",
              }}
            />
            <button
              type="submit"
              disabled={deleting}
              style={{
                background: "#ef4444",
                color: "#fff",
                border: "none",
                borderRadius: "6px",
                padding: "10px 16px",
                cursor: "pointer",
                fontWeight: 700,
              }}
            >
              {deleting ? "Deleting…" : "Delete account"}
            </button>
          </form>
        ) : (
          <p style={{ marginTop: "28px" }}>
            <Link
              to="/login?next=/delete-account"
              style={{
                display: "inline-block",
                background: "#facc15",
                color: "#0e0d1d",
                textDecoration: "none",
                fontWeight: 700,
                borderRadius: "6px",
                padding: "10px 16px",
              }}
            >
              Sign in to delete your account
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
