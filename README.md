# AutoMart MERN

Full AutoMart marketplace rebuilt as a working MERN project using:

- React + Vite frontend
- Express + MongoDB + Mongoose backend
- JWT authentication
- Socket.io real-time buyer/seller chat
- Seller listing management with image uploads
- Admin panel for user blocking and listing moderation

## Included MVP Modules

- User registration, login, and profile API
- Car listing CRUD with city, brand, body type, price, and verification filters
- Vehicle detail pages with YouTube embeds
- Buyer/seller real-time chat
- Admin moderation for users and listings
- MongoDB-backed persistent storage

## Quick Start

1. Copy env files:

```powershell
Copy-Item .\server\.env.example .\server\.env
Copy-Item .\client\.env.example .\client\.env
```

2. Start MongoDB:

- Option A: local MongoDB on `mongodb://127.0.0.1:27017/automart`
- Option B: run `docker compose up -d`
- Option C: use MongoDB Atlas and replace `MONGODB_URI` in `server/.env`

3. Install dependencies if needed:

```powershell
cmd /c npm install
cmd /c npm install --prefix server
cmd /c npm install --prefix client
```

4. Run the project:

```powershell
cmd /c npm run dev
```

Frontend: `http://localhost:5173`
Backend: `http://localhost:5000`

## Seeded Accounts

- Admin: `admin@automart.pk` / `admin123`
- Seller: `seller@automart.pk` / `seller123`
- Buyer: `buyer@automart.pk` / `buyer123`

## Notes

- The backend seeds sample users, listings, and an initial chat thread on first run.
- Uploaded seller images are stored in `server/uploads`.
- Seeded listing images are remote URLs; sellers can replace them with their own uploaded images.
