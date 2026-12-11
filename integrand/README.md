# Integrand

Revision site for Edexcel A-Level Mathematics (9MA0) and Further Mathematics (9FM0): textbook library, past papers with mark schemes, topic and random practice (past papers, MadasMaths, AI-generated), weakness tracking and progress.

Plain HTML, CSS and JavaScript with no build step.

## Put it on GitHub Pages

1. Unzip all the `integrand-*.zip` files into one folder. The PDFs land in `integrand/pdfs/`.
2. Create a **private** GitHub repository (the folder contains the Pearson textbooks) and push the *contents* of the `integrand` folder to the `main` branch with git or GitHub Desktop. The website uploader is too small for about 1.1 GB. No single file is over 100 MB (the largest PDF is 78 MB).
3. In the repository go to Settings, Pages, choose "Deploy from a branch", branch `main`, folder `/ (root)`, and save. The site appears at `https://<your-username>.github.io/<repository-name>/`.
   - GitHub Pages on a private repository needs a paid GitHub plan. On a free plan, make the repository public (this also makes the textbooks public) or host the folder on another static host.
   - GitHub Pages sites should be under about 1 GB. This one is about 1.1 GB of PDFs, so it may be refused. If it is, host `pdfs/` elsewhere and change the one line in `js/pdfx.js` (`url(p)` in `HttpFiles`) to point at it.
4. To try it on your own computer first: run any static server that supports HTTP Range requests from this folder (for example `npx http-server`). Python's built-in `http.server` does not support Range, so PDFs will not open with it.

## What works outside Claude

- Textbook library, past papers and mark schemes, MadasMaths question crops with hidden answers and solutions, topic and random practice from past papers and MadasMaths, specification, weakness tracking, progress, dark mode. PDFs are read from `pdfs/` with HTTP Range requests.
- Progress is kept in the browser's local storage on each device, not in a Claude account.
- AI-generated questions and AI marking need Claude and will show as unavailable.
- KaTeX and MathLive (maths display and the answer editor) load from a CDN, so you need an internet connection.

## Layout

`index.html`, `css/`, `js/`, `data/` (topic data and the MadasMaths question index), `img/`, `vendor/` (pdf.js 3.11.174), `pdfs/` (textbooks, past papers, mark schemes, MadasMaths). `.nojekyll` stops GitHub from processing the files.
