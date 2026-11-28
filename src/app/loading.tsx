export default function Loading() {
  return (
    <div style={{ minHeight: "100vh", background: "#ffffff" }}>
      <div
        className="container"
        style={{
          paddingTop: "1.4rem",
          paddingBottom: "0.75rem",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <div
          style={{
            width: "100%",
            display: "flex",
            justifyContent: "flex-end",
            marginBottom: "0.35rem",
          }}
        >
          <div
            style={{
              width: 24,
              height: 24,
              borderRadius: "50%",
              background: "#f1f2f5",
            }}
          />
        </div>
        <div
          style={{
            width: 86,
            height: 86,
            borderRadius: "50%",
            background: "#f1f2f5",
          }}
        />
        <div
          style={{
            marginTop: "0.85rem",
            width: 140,
            height: 18,
            borderRadius: 6,
            background: "#f1f2f5",
          }}
        />
        <div
          style={{
            marginTop: "0.4rem",
            width: 112,
            height: 12,
            borderRadius: 5,
            background: "#f5f6f8",
          }}
        />
        <div
          style={{
            marginTop: "1.55rem",
            marginBottom: "1.55rem",
            width: 180,
            height: 1,
            background: "#eef0f3",
          }}
        />
      </div>
      <div className="container">
        <div className="ref-listing-grid">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i}>
              <div
                style={{
                  aspectRatio: "1 / 1.12",
                  borderRadius: 14,
                  background: "#f3f4f6",
                  border: "1px solid rgba(20, 20, 26, 0.06)",
                }}
              />
              <div
                style={{
                  marginTop: "0.68rem",
                  height: 13,
                  width: "76%",
                  borderRadius: 5,
                  background: "#f2f3f6",
                }}
              />
              <div
                style={{
                  marginTop: "0.34rem",
                  height: 13,
                  width: "46%",
                  borderRadius: 5,
                  background: "#f5f6f8",
                }}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
