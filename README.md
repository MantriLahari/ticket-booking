# Ticket Booking System

A seat booking app that prevents two users from booking the same seat.

**Live demo:** https://ticket-booking-rust-nine.vercel.app/
(The first load may take about a minute while the free server wakes up.)

## Features
- Register and log in (bcrypt password hashing, JWT)
- Live seat status: available, held, booked
- A selected seat is held for 5 minutes
- Booking is saved in a database transaction

## Tech stack
React, Node.js, Express, PostgreSQL. Hosted on Vercel, Render and Neon.

## How double booking is prevented
A seat is checked and held in a single conditional `UPDATE`,
so only one of many simultaneous requests can succeed.

## Load test (local machine)
500 concurrent requests for one seat: 1 succeeded, 499 rejected,
0 errors, p95 latency under 1.5 s.

## Run locally
1. Create a PostgreSQL database with the tables used in `server/index.js`.
2. Add `DATABASE_URL` and `JWT_SECRET` to `server/.env`.
3. In `server`: `npm install`, then `node index.js`
4. In `client`: `npm install`, then `npm run dev`
