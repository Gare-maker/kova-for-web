export default function Loading() {
  return (
    <div style={{ minHeight: "100vh", background: "#fafaf8" }}>
      <div
        className="container"
        style={{
          paddingTop: "2.35rem",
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
            marginBottom: "1.1rem",
          }}
        >
          <div
            style={{
              width: 26,
              height: 26,
              borderRadius: "50%",
              background: "#ebede9",
            }}
          />
        </div>
        <div
          style={{
            width: 96,
            height: 96,
            borderRadius: "50%",
            background: "#ebede9",
          }}
        />
        <div
          style={{
            marginTop: "1rem",
            width: 148,
            height: 20,
            borderRadius: 7,
            background: "#ebede9",
          }}
        />
        <div
          style={{
            marginTop: "0.42rem",
            width: 118,
            height: 13,
            borderRadius: 5,
            background: "#f1f3ef",
          }}
        />
        <div
          style={{
            marginTop: "1.9rem",
            marginBottom: "2.1rem",
            width: 190,
            height: 1,
            background: "#e3e7e3",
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
                  borderRadius: 18,
                  background: "#eef0ec",
                  border: "1px solid rgba(28, 33, 32, 0.06)",
                }}
              />
              <div
                style={{
                  marginTop: "0.82rem",
                  height: 13,
                  width: "76%",
                  borderRadius: 5,
                  background: "#ebede9",
                }}
              />
              <div
                style={{
                  marginTop: "0.38rem",
                  height: 13,
                  width: "46%",
                  borderRadius: 5,
                  background: "#f1f3ef",
                }}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
