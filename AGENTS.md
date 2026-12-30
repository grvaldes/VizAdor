# VizAdor
- Communicate in English. Write interface copy and project documentation in Spanish.
- Before each change, check git status and reread relevant files from disk, especially public/bancos.js and any mappings. Preserve manual edits, including uncommitted work.
- Keep the app static and usable offline. Keep proprietary workbooks, images and sensitive mappings outside public/ and Git. Never log or upload their contents. Use synthetic data in CI.
- Run npm test (builds Vue before running node tests/viewer.cjs) after changes. Update the explicit Pages file list when adding public assets.
