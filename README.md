# Module 6 library frontend

React and Vite frontend for our team's library application (books, members and loans).
It talks to the [backend](https://github.com/BigStupidTech/language-of-computation-week6-assignment-backend) through its API.

## Run it (Mac or Windows)

1. Install [Node.js](https://nodejs.org/) (current LTS or newer).
2. Clone the backend into a **sister folder**, never inside this one, and start it from its README:

   ~~~text
   language-of-computation/
     week6-assignment-backend/
     week6-assignment-frontend/
   ~~~

3. From this folder, run:

   ~~~text
   npm install
   npm run dev
   ~~~

4. Open http://localhost:5173. The Books page should list 20 of 10,000 books.

The backend only accepts requests from port 5173. If that port is busy, stop whatever is using it.
If your backend is not on port 8000, copy `.env.example` to `.env.local`, change the URL, and restart Vite.

## Working together

- Build each part on its own branch, then open a pull request into `main`.
- Pages are in `src/pages`. Use `src/api.js` for every backend call.
- The API is described at http://localhost:8000/openapi.json and http://localhost:8000/docs.
- Run `npm run lint` and `npm run build` before merging.
