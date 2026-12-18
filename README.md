<div align="center">

# MyStory AI

<img alt="React 19" src="https://img.shields.io/badge/React-19-20283B?logo=react"> <img alt="Node.js" src="https://img.shields.io/badge/Node.js-Express-203B32?logo=nodedotjs"> <img alt="MongoDB" src="https://img.shields.io/badge/MongoDB-163B30?logo=mongodb"> <img alt="Gemini" src="https://img.shields.io/badge/Gemini-453778?logo=googlegemini&logoColor=white"> <img alt="Cloudinary" src="https://img.shields.io/badge/Cloudinary-263A83?logo=cloudinary&logoColor=white">


**Build a character. Choose a universe. Turn the page.**

[Gallery](#gallery) · [How it works](#how-it-works) · [Local setup](#local-setup) · [API](#api) · [Try it](#try-it)

![MyStory AI home page with a lantern beside a mountain lake](docs/home.jpg)

**8 universes** · **6 art styles** · **5 languages** · **5, 10 or 20 pages**

</div>

MyStory AI turns a character and a mission into an illustrated book. In *The Night Map*, Mira can read hidden paths by lantern light. Her mission is to find out who is knocking from the far shore of a silent lake. The story is generated up front. Each page gets its illustration when the reader opens it.

## Gallery

| Explore Universes | Character Studio |
| --- | --- |
| [![Eight illustrated world cards](docs/universes.jpg)](docs/universes.jpg) | [![Character editor with personality previews](docs/create.jpg)](docs/create.jpg) |

### Inside the reader

[![The Night Map open in the reader with its illustration, narration and bookmark controls](docs/reader.jpg)](docs/reader.jpg)

*Screenshots from a local build using a demo account and sample story.*

<details>
<summary><strong>Recreate the character behind The Night Map</strong></summary>

| Character Studio field | Example |
| --- | --- |
| Name and age | Mira, 19 |
| Personality | Adventurous |
| Universe | Fantasy |
| Power | Reveal hidden paths by lantern light |
| Location | A mountain lake that mirrors the night sky |
| Goal | Find the source of the knocking before the last star fades |
| Style and language | Watercolor · English |
| Length | 5 pages |

Each run can produce a different story and artwork.

</details>

## How it works

1. **Create a character.** Choose a personality, power, setting and goal. A reference photo is optional. Upload consent and permission to use the photo for AI illustration are separate choices.
2. **Write the book.** Gemini generates the story in English, Hindi, Japanese, French or Spanish. MongoDB stores the pages and illustration prompts.
3. **Illustrate on demand.** The reader requests artwork for missing pages. The server calls Pollinations and saves images in Cloudinary. Reopening an illustrated page reuses its artwork.
4. **Read and return.** Switch themes, play music, enter fullscreen or use browser narration with highlighting. Available voices depend on the device. Reading position is saved in the current browser.
5. **Export.** Download PDF appears on the final page once all pages have illustration records and the final image has loaded. A 10-page story therefore unlocks export on page 10. The reader reports images it couldn't include.

```mermaid
flowchart TD
  UI["React reader and studio"] -->|Cookie-authenticated requests| API["Express API"]
  API --> DB["MongoDB"]
  API --> G["Gemini · story text"]
  API --> P["Pollinations · artwork"]
  API --> C["Cloudinary · images"]
  API --> M["SMTP · verification codes"]
```

| Area | Implementation |
| --- | --- |
| [Frontend](frontend/src) | React, Vite, React Router, Tailwind CSS, Framer Motion and Axios |
| [Reader](frontend/src/pages/StoryReader.jsx) | Web Speech API, browser audio, local storage and jsPDF |
| [Backend](backend/src) | Express, Mongoose, bcrypt, JWT in an HTTP-only cookie and Nodemailer |
| [Media](backend/src/services/imageService.js) | Pollinations, Cloudinary and authenticated retrieval for personalized artwork |

## Local setup

Use Node.js 24 with npm, MongoDB locally or on Atlas, SMTP credentials, Gemini and Pollinations API keys, and a Cloudinary account. Provider usage may incur charges.

### 1. Install dependencies

Open PowerShell in the folder where you want to keep the project. Skip the first two lines if you already have the repository open at its root. The copy commands preserve existing environment files.

```powershell
git clone https://github.com/SnehaVerm/MyStory-AI.git
cd MyStory-AI
if (!(Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
if (!(Test-Path frontend/.env)) { Copy-Item frontend/.env.example frontend/.env }
npm ci --prefix backend
npm ci --prefix frontend
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

### 2. Configure the environment

Paste the generated random value into JWT_SECRET in backend/.env. Keep it private.

| File | Settings |
| --- | --- |
| [Backend template](backend/.env.example) | Set MONGO_URI, JWT_SECRET, EMAIL_HOST, EMAIL_PORT, EMAIL_USER and EMAIL_PASS. The default MongoDB address assumes a local database. |
| Backend AI services | Fill GEMINI_API_KEY and POLLINATIONS_API_KEY. Check the three sample model IDs against the models available to your accounts. |
| Backend media | Fill CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET. |
| [Frontend template](frontend/.env.example) | VITE_API_URL defaults to http://localhost:5000/api. Keep the /api suffix. Vite exposes this value to browsers. |

### 3. Start both apps

Run each command in its own terminal from the project root.

```powershell
npm run dev --prefix backend
```

```powershell
npm run dev --prefix frontend
```

Open [the app](http://localhost:5173) and check [API health](http://localhost:5000/api/health). Use the same hostname on both sides. If Vite changes ports, update CLIENT_URL and restart the backend.

## API

All paths below start with /api. Story and upload endpoints require a session cookie.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | /auth/signup, /auth/verify-otp | Request and verify a signup code |
| POST | /auth/login, /auth/logout | Start or clear a session |
| GET | /auth/me | Restore the signed-in user |
| POST | /auth/forgot-password, /auth/reset-password | Recover an account |
| POST | /upload/character | Upload one JPG, PNG or WebP image up to 5 MB with consent |
| POST | /story/generate | Create a book |
| GET | /story/my-stories, /story/:id | List or read saved books |
| POST | /story/:id/pages/:pageNumber/image | Generate a missing illustration |
| GET | /story/:id/pages/:pageNumber/illustration | Fetch private artwork |
| DELETE | /story/:id | Remove a book from the library |

## Try it

1. Register with a working email address and enter the signup code.
2. Open **Explore Universes** and choose **Fantasy**. Try the Mira example above without a photo.
3. Open page two, bookmark it and reload in the same browser. Check that the reader restores your position.
4. Open each remaining page and let its illustration load. On page five, choose **Download PDF** and check the exported text and images.

To build the frontend locally, run `npm run build --prefix frontend`. Before sharing changes, run `git status` and check that local environment files are excluded.

## Operational notes

- Story creation and illustration generation each allow five requests per IP per 15 minutes. Longer books may need a pause. After a 429 response, wait for the window to reset and retry the missing page.
- Story deletion removes the database record. Cloudinary media cleanup needs a separate retention policy.
- Password reset clears the current cookie. Previously issued tokens on other devices can remain valid until expiry.
- For deployment, use HTTPS and same-site frontend and API hosts for the current cookie settings. Configure a fallback to index.html for React Router paths. Keep secrets on the server and exclude local environment files from version control.

---

<div align="center">

Built by [**Sneha Verma**](https://github.com/SnehaVerm) · [Explore the code](https://github.com/SnehaVerm/MyStory-AI) · [Report an issue](https://github.com/SnehaVerm/MyStory-AI/issues)

</div>
