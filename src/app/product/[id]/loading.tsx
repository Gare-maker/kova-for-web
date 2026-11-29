export default function ProductLoading() {
  return (
    <main className="ref-detail-page" style={{ background: "#ffffff" }}>
      <div className="ref-detail-shell">
        <div
          style={{
            aspectRatio: "1 / 1.04",
            borderRadius: 22,
            background: "#eef0ec",
          }}
        />
        <div
          style={{
            padding: "1.75rem",
            borderRadius: 22,
            background: "#ffffff",
            border: "1px solid rgba(28, 33, 32, 0.07)",
            display: "grid",
            gap: "0.95rem",
          }}
        >
          <div style={{ height: 26, width: "68%", background: "#eef0ec", borderRadius: 8 }} />
          <div style={{ height: 18, width: "42%", background: "#eef0ec", borderRadius: 8 }} />
          <div style={{ height: 64, width: "100%", background: "#f3f4f1", borderRadius: 12 }} />
          <div style={{ height: 52, width: "100%", background: "#ebf6ee", borderRadius: 15 }} />
        </div>
      </div>
    </main>
  );
}
