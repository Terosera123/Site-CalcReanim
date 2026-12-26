# Project instructions

- Use Graphify for every codebase investigation. Check `graphify-out/graph.json` first, then use `graphify query`, `graphify explain`, or `graphify path` to orient before searching source files.
- If the graph is missing or stale, run `graphify update .` to refresh the local code graph. Read source files to verify relevant details and for information the graph does not cover.
- Follow Ponytail's preference for the smallest maintainable solution. Preserve clinical calculations, add boundary tests for changes, and keep web and Android behavior aligned where applicable. Update the service worker cache version when static assets change.
