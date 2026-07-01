# Resume Critic

An AI-powered resume reviewer. Upload a PDF or Word resume and get an ATS-compatibility score, section-by-section feedback, and concrete recommendations — presented in a glassmorphic, animated UI.

## What it does

- Drag-and-drop (or click to browse) resume upload, PDF/DOC/DOCX up to 5MB
- Sends the document to Claude for analysis and renders the response as:
  - Overall score + ATS compatibility score
  - Per-section scores (format, content, keywords, experience)
  - Strengths, weaknesses, and improvement suggestions
  - A bento-grid results dashboard with actionable recommendations

## Tech stack

- React 19 (Create React App)
- Tailwind CSS 4
- lucide-react icons

## Getting started

```bash
npm install
npm start
```

Runs at [http://localhost:3000](http://localhost:3000).

```bash
npm run build   # production build
npm test        # test runner
```
