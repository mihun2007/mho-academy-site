# MHO Music Academy

Website-ul oficial rulează acum ca aplicație statică HTML + Firebase. Repo-ul nu mai folosește ramura React/Vite sau integrarea Supabase; sursa de adevăr este setul de pagini HTML din rădăcina proiectului.

## Stack și structură

- Frontend: pagini HTML statice, Tailwind CDN, JavaScript vanilla
- Backend: Firebase Auth, Firestore, Firebase Storage
- Deploy: Netlify, cu publish direct din rădăcina repo-ului
- Fișiere cheie:
  - `index.html`, `register.html`, `exam.html`, `noutati.html`, `galerie.html`
  - `admin.html` și paginile `admin-*.html`
  - `firebase-shared.js` pentru config și helperi comuni Firebase
  - `admin-gate.js` pentru protejarea paginilor admin
  - `safe-dom.js` pentru escapare și validare de URL-uri înainte de randare

## Rulare locală

```bash
npm run serve
```

Serverul local implicit este [http://localhost:8000](http://localhost:8000).

## Deploy

- Netlify publică directorul rădăcină, conform [netlify.toml](/Users/mihunborinschi/Documents/MihunCode/Cursuri%20MHO/netlify.toml:1)
- Nu există pas de build obligatoriu
- Nu publica `dist/`; acesta este doar artefact local vechi și nu mai reprezintă produsul oficial

## Firebase necesar

Proiectul presupune existența următoarelor servicii:

- Firebase Auth pentru utilizatori și profesori
- Firestore pentru:
  - `users`
  - `presence`
  - `registrations`
  - `exams`
  - `seminars`
  - `seminarRegistrations`
  - `courseAnnouncements`
  - `gallery`
- Firebase Storage pentru:
  - `gallery/...`
  - `profiles/...`
  - `exams/...`

## Model de autorizare

- Utilizatorii obișnuiți au profil în `users/{uid}` cu `role: "student"` în mod implicit
- Profesorii / administratorii trebuie să aibă unul dintre următoarele câmpuri setate în documentul lor:
  - `role: "admin"` sau `role: "teacher"`
  - `roles: ["admin"]` sau `roles: ["teacher"]`
  - `isAdmin: true`
  - `isTeacher: true`
- Accesul la `admin.html` și `admin-*.html` se face doar pentru conturi autentificate care trec verificarea de mai sus

## Reguli Firebase

- Reguli Firestore propuse: [firestore.rules](/Users/mihunborinschi/Documents/MihunCode/Cursuri%20MHO/firestore.rules:1)
- Reguli Storage propuse: [storage.rules](/Users/mihunborinschi/Documents/MihunCode/Cursuri%20MHO/storage.rules:1)
- CORS Storage: [FIREBASE_STORAGE_CORS_SETUP.md](/Users/mihunborinschi/Documents/MihunCode/Cursuri%20MHO/FIREBASE_STORAGE_CORS_SETUP.md:1)

## Observații operaționale

- Linkurile publice către admin sunt ascunse din navigație și meniul mobil
- Randarea datelor persistate trebuie să folosească `SafeDOM` când conținutul intră în `innerHTML`
- Dacă se dorește o migrare viitoare la framework, aceasta trebuie făcută într-un proiect separat sau într-o ramură dedicată, nu reamestecată în această aplicație
