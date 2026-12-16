module.exports = {
  ci: {
    collect: {
      startServerCommand: "npm run preview -- --host 127.0.0.1",
      startServerReadyPattern: "Local:",
      startServerReadyTimeout: 30_000,
      settings: {
        preset: "desktop",
      },
      url: [
        "http://127.0.0.1:4173/",
        "http://127.0.0.1:4173/services",
        "http://127.0.0.1:4173/blog/metal-roof-colour",
      ],
      numberOfRuns: 2,
    },
    assert: {
      assertions: {
        "categories:performance": ["error", { minScore: 0.85 }],
        "largest-contentful-paint": ["error", { maxNumericValue: 2_500 }],
        "cumulative-layout-shift": ["error", { maxNumericValue: 0.15 }],
        "total-blocking-time": ["error", { maxNumericValue: 300 }],
        "resource-summary:total:size": ["error", { maxNumericValue: 8_000_000 }],
      },
    },
    upload: {
      target: "filesystem",
      outputDir: ".lighthouseci",
      reportFilenamePattern: "%%PATHNAME%%-%%DATETIME%%.report.%%EXTENSION%%",
    },
  },
};
