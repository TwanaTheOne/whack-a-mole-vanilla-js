// src/main.js
import { Game } from './modules/Game.js';

const ui = {
  boardEl: document.querySelector('#board'),
  scoreEl: document.querySelector('#score'),
  timeEl: document.querySelector('#time'),
  missesEl: document.querySelector('#misses'),
  startBtn: document.querySelector('#startBtn'),
  resetBtn: document.querySelector('#resetBtn')
};

const game = new Game(ui);
game.init();

// Start-knappen: starta spelet
ui.startBtn.addEventListener('click', () => {
  game.start();
});

// Reset-knappen: återställ spelet
ui.resetBtn.addEventListener('click', () => {
  game.reset();
});
