// import { useState } from 'react'
// import heroImg from './assets/hero.png'
// import reactLogo from './assets/react.svg'
// import viteLogo from './assets/vite.svg'
// import './App.css'

// function App() {
//   const [count, setCount] = useState(0)

//   return (
//     <>
//       <section id="center">
//         <div className="hero">
//           <img src={heroImg} className="base" width="170" height="179" alt="" />
//           <img src={reactLogo} className="framework" alt="React logo" />
//           <img src={viteLogo} className="vite" alt="Vite logo" />
//         </div>
//         <div>
//           <h1>Get started</h1>
//           <p>
//             Edit <code>src/App.jsx</code> and save to test <code>HMR</code>
//           </p>
//         </div>
//         <button
//           type="button"
//           className="counter"
//           onClick={() => setCount((count) => count + 1)}
//         >
//           Count is {count}
//         </button>
//       </section>

//       <div className="ticks"></div>

//       <section id="next-steps">
//         <div id="docs">
//           <svg className="icon" role="presentation" aria-hidden="true">
//             <use href="/icons.svg#documentation-icon"></use>
//           </svg>
//           <h2>Documentation</h2>
//           <p>Your questions, answered</p>
//           <ul>
//             <li>
//               <a href="https://vite.dev/" target="_blank">
//                 <img className="logo" src={viteLogo} alt="" />
//                 Explore Vite
//               </a>
//             </li>
//             <li>
//               <a href="https://react.dev/" target="_blank">
//                 <img className="button-icon" src={reactLogo} alt="" />
//                 Learn more
//               </a>
//             </li>
//           </ul>
//         </div>
//         <div id="social">
//           <svg className="icon" role="presentation" aria-hidden="true">
//             <use href="/icons.svg#social-icon"></use>
//           </svg>
//           <h2>Connect with us</h2>
//           <p>Join the Vite community</p>
//           <ul>
//             <li>
//               <a href="https://github.com/vitejs/vite" target="_blank">
//                 <svg
//                   className="button-icon"
//                   role="presentation"
//                   aria-hidden="true"
//                 >
//                   <use href="/icons.svg#github-icon"></use>
//                 </svg>
//                 GitHub
//               </a>
//             </li>
//             <li>
//               <a href="https://chat.vite.dev/" target="_blank">
//                 <svg
//                   className="button-icon"
//                   role="presentation"
//                   aria-hidden="true"
//                 >
//                   <use href="/icons.svg#discord-icon"></use>
//                 </svg>
//                 Discord
//               </a>
//             </li>
//             <li>
//               <a href="https://x.com/vite_js" target="_blank">
//                 <svg
//                   className="button-icon"
//                   role="presentation"
//                   aria-hidden="true"
//                 >
//                   <use href="/icons.svg#x-icon"></use>
//                 </svg>
//                 X.com
//               </a>
//             </li>
//             <li>
//               <a href="https://bsky.app/profile/vite.dev" target="_blank">
//                 <svg
//                   className="button-icon"
//                   role="presentation"
//                   aria-hidden="true"
//                 >
//                   <use href="/icons.svg#bluesky-icon"></use>
//                 </svg>
//                 Bluesky
//               </a>
//             </li>
//           </ul>
//         </div>
//       </section>

//       <div className="ticks"></div>
//       <section id="spacer"></section>
//     </>
//   )
// }

// export default App


import { useEffect, useState } from 'react';
import Auth from './Auth.jsx';

// const API = 'http://localhost:5000';
const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';


export default function App() {
  const [token, setToken] = useState('');
  const [seats, setSeats] = useState([]);
  const [selected, setSelected] = useState(null);
  const [message, setMessage] = useState('');

  async function send(path, body) {
    const res = await fetch(API + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body || {}),
    });
    return { ok: res.ok, data: await res.json() };
  }

  async function loadSeats() {
    const res = await fetch(API + '/shows/1/seats');
    setSeats(await res.json());
  }

  useEffect(() => { loadSeats(); }, []);

  // async function login() {
  //   const { ok, data } = await send('/login', { email: 'test@example.com', password: 'test123' });
  //   if (ok) setToken(data.token);
  //   setMessage(ok ? 'Logged in' : data.error);
  // }

  async function hold(seat) {
    const { ok, data } = await send(`/seats/${seat.id}/hold`);
    if (ok) setSelected(seat);
    setMessage(ok ? data.message : data.error);
    loadSeats();
  }

  async function book() {
    const { ok, data } = await send('/bookings', { seatId: selected.id });
    setMessage(ok ? 'Booking confirmed!' : data.error);
    setSelected(null);
    loadSeats();
  }

  const colors = { available: 'lightgreen', held: 'gold', booked: 'lightgray' };

  return (
    <div style={{ padding: 20 }}>
      <h1>Movie Night</h1>
      {/* {!token && <button onClick={login}>Log in as test user</button>} */}
      {!token && <Auth onLogin={setToken} />}
      {token && <button onClick={() => { setToken(''); setSelected(null); setMessage(''); }}>Log out</button>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 60px)', gap: 10, margin: '20px 0' }}>
        {seats.map((seat) => (
          <button
            key={seat.id}
            disabled={!token || seat.status !== 'available'}
            onClick={() => hold(seat)}
            style={{ background: colors[seat.status], color: 'black' }}
          >
            {seat.seat_no}
          </button>
        ))}
      </div>
      {selected && <button onClick={book}>Confirm {selected.seat_no}</button>}
      <p>{message}</p>
    </div>
  );
}
