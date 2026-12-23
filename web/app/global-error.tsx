"use client";

// The last resort: the page's own frame failed, so this one brings its own <html> and uses nothing of the site's.
export default function GlobalError() {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#0c0b0e", color: "#ecebe6", font: "17px/1.5 system-ui, -apple-system, 'Segoe UI', sans-serif" }}>
        <main style={{ maxWidth: 520, padding: 24 }}>
          <h1 style={{ fontSize: "1.6rem", margin: "0 0 8px" }}>Something went wrong.</h1>
          <p style={{ margin: "0 0 16px" }}>PitchIQ didn&rsquo;t load. It&rsquo;s a problem on our side, and nothing you saved is lost. Try again in a minute.</p>
          <p><button type="button" onClick={() => window.location.reload()} style={{ font: "inherit", padding: "10px 18px", minHeight: 44 }}>Try again</button></p>
        </main>
      </body>
    </html>
  );
}
