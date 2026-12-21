# Fieldwork

A fictional-data demo of teacher-approved assessment of handwritten work. It includes five role portals: teacher, student, parent, principal/coordinator and school admin. The demo is independent and is not affiliated with Paatam.

- [Business spec](BUSINESS-SPEC.md): actors, lifecycle, business rules, feature catalog with Works/Simulated/Placeholder status, and seed data
- [Review](REVIEW.md): critic and business-analyst findings on v1 and how v2 resolves them

## Try it

Open the app and start on **Start here**. Use **Viewing as** in the top bar to switch roles, and the second picker to choose which teacher, student or guardian you are. The 11-step journey links straight to each screen. A five-minute path:

1. Student → Integers Homework → **Use sample photos** → tick the declaration → **Submit work**.
2. Teacher → Integers Homework → **AI evaluation** → **Run AI evaluation** (about 5 s) → **Open review desk**.
3. Confirm each question → **Approve assessment** → **Results & release** → **Release**.
4. **Family updates** → **Generate draft** → **Approve message** → **Send**.
5. Parent → **Updates** → **Acknowledge**. Student → **My results** → request a re-check → Teacher → **Re-check requests**.

Data is saved in your browser's `localStorage`; reset it from the Start page. Nothing leaves the browser.

## Develop

```bash
npm run dev                         # http://127.0.0.1:4173
npm ci && npx playwright install chromium
npm test                            # end-to-end journeys
DEMO_URL=https://… npm test         # run against a deployment
```

The app has no build step. Vanilla ES modules in `public/` are served as static files: `public/app.js` handles routing, `public/js/<role>.js` contains the role portals, and `public/js/model.js` + `seed.js` contain fixtures and seed data.
