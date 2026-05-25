/**
 * greetings.js — Gallery Share
 * ─────────────────────────────
 * Customize this file freely.
 * Add / remove / edit entries in GREETINGS.
 * { text: "...", author: "..." }  — set author to null to hide it.
 */

const GREETINGS = [
    { text: "Simplicity is the ultimate sophistication.", author: "Leonardo da Vinci" },
    { text: "Design is not just what it looks like. Design is how it works.", author: "Steve Jobs" },
    { text: "The details are not the details. They make the design.", author: "Charles Eames" },
    { text: "Everything should be made as simple as possible, but not simpler.", author: "Albert Einstein" },
    { text: "Clarity is the counterbalance of profound thoughts.", author: "Luc de Clapiers" },
    { text: "Make it simple, but significant.", author: "Don Draper" },
    { text: "Good things come to those who share.", author: null },
    { text: "Every file tells a story.", author: null },
    { text: "Stay focused and never give up.", author: null },
    { text: "Work hard in silence. Let success make the noise.", author: null },
    { text: "Sharing is caring — your files are one click away.", author: null },
    { text: "The best way to predict the future is to create it.", author: "Peter Drucker" },
  ];
  
  /** Returns one greeting at random. */
  function randomGreeting() {
    return GREETINGS[Math.floor(Math.random() * GREETINGS.length)];
  }