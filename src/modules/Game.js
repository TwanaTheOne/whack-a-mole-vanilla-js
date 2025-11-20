// src/modules/Game.js
import { Mole } from './Mole.js';

// Spelklass med start/paus/fortsätt/reset, timer och mullvadar
export class Game {
  constructor({ boardEl, scoreEl, timeEl, missesEl, startBtn, resetBtn }) {
    this.boardEl = boardEl;
    this.scoreEl = scoreEl;
    this.timeEl = timeEl;
    this.missesEl = missesEl;
    this.startBtn = startBtn;
    this.resetBtn = resetBtn;

    this.gridSize = 3;
    this.duration = 60; // sekunder

    this.state = {
      score: 0,
      misses: 0,
      timeLeft: this.duration,
      running: false,
      paused: false
    };

    this._tickId = null;
    this._spawnId = null;
    this._activeMoles = new Set();

    this.handleBoardClick = this.handleBoardClick.bind(this);
  }

  init() {
    this.createGrid(this.gridSize);
    this.updateHud();

    // Eventdelegering
    this.boardEl.addEventListener('click', this.handleBoardClick);
    this.boardEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        this.handleBoardClick(e);
      }
    });
  }

  createGrid(size = 3) {
    this.boardEl.innerHTML = '';
    for (let i = 0; i < size * size; i++) {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'cell';
      cell.setAttribute('aria-label', `Hål ${i + 1}`);
      this.boardEl.appendChild(cell);
    }
  }

  // Anropas från start-knappen
  /*handleStartPause() {
    // Första gången: starta nytt spel
    if (!this.state.running && this.state.timeLeft === this.duration) {
      this.start();
      return;
    }

    // Pågående spel: toggla paus / fortsätt
    if (this.state.running && !this.state.paused) {
      this.pause();
    } else if (this.state.running && this.state.paused) {
      this.resume();
    }
  }*/

  start() {
    if (this.state.running) return;

    this.state.running = true;
    this.state.paused = false;
    this.state.score = 0;
    this.state.misses = 0;
    this.state.timeLeft = this.duration;
    this.updateHud();

    this._startTimer();
    this._scheduleNextMole();

    if (this.startBtn) {
      this.startBtn.textContent = 'Starta';
    }
  }

  pause() {
    if (!this.state.running || this.state.paused) return;
    this.state.paused = true;

    if (this.startBtn) {
      this.startBtn.textContent = 'Fortsätt';
    }
  }

  resume() {
    if (!this.state.running || !this.state.paused) return;
    this.state.paused = false;

    this._scheduleNextMole();

    if (this.startBtn) {
      this.startBtn.textContent = 'Pausa';
    }
  }

  reset() {
    this.state.running = false;
    this.state.paused = false;

    if (this._tickId) {
      clearInterval(this._tickId);
      this._tickId = null;
    }
    if (this._spawnId) {
      clearTimeout(this._spawnId);
      this._spawnId = null;
    }

    for (const mole of this._activeMoles) {
      mole.disappear();
    }
    this._activeMoles.clear();

    this.state.score = 0;
    this.state.misses = 0;
    this.state.timeLeft = this.duration;
    this.updateHud();

    if (this.startBtn) {
      this.startBtn.textContent = 'Starta';
    }
  }

  _startTimer() {
    if (this._tickId) {
      clearInterval(this._tickId);
    }

    this._tickId = setInterval(() => {
      if (!this.state.running || this.state.paused) return;

      this.state.timeLeft -= 1;
      if (this.state.timeLeft < 0) this.state.timeLeft = 0;
      this.updateHud();

      if (this.state.timeLeft <= 0) {
        this._endGame();
      }
    }, 1000);
  }

  _scheduleNextMole() {
    if (this._spawnId) {
      clearTimeout(this._spawnId);
    }

    if (!this.state.running || this.state.paused || this.state.timeLeft <= 0) {
      return;
    }

    const delay = this._getCurrentSpawnDelay();

    this._spawnId = setTimeout(() => {
      if (!this.state.running || this.state.paused) return;
      this.spawnMole();
      this._scheduleNextMole();
    }, delay);
  }

  _getCurrentSpawnDelay() {
    const progress = 1 - this.state.timeLeft / this.duration; // 0 → 1
    const maxDelay = 900;
    const minDelay = 400;
    const delay = maxDelay - (maxDelay - minDelay) * progress;
    return Math.max(minDelay, Math.floor(delay));
  }

  _getCurrentTTL() {
    const progress = 1 - this.state.timeLeft / this.duration;
    const maxTtl = 1000;
    const minTtl = 450;
    const ttl = maxTtl - (maxTtl - minTtl) * progress;
    return Math.max(minTtl, Math.floor(ttl));
  }

  _endGame() {
    this.state.running = false;
    this.state.paused = false;

    if (this._tickId) {
      clearInterval(this._tickId);
      this._tickId = null;
    }
    if (this._spawnId) {
      clearTimeout(this._spawnId);
      this._spawnId = null;
    }

    for (const mole of this._activeMoles) {
      mole.disappear();
    }
    this._activeMoles.clear();

    this.state.timeLeft = 0;
    this.updateHud();

    if (this.startBtn) {
      this.startBtn.textContent = 'Starta';
    }
  }

  spawnMole() {
    const emptyCells = [
      ...this.boardEl.querySelectorAll('.cell:not(.has-mole)')
    ];
    if (!emptyCells.length) return;

    const cell =
      emptyCells[Math.floor(Math.random() * emptyCells.length)];

    const ttl = this._getCurrentTTL();
    const mole = new Mole(cell, ttl);
    this._activeMoles.add(mole);

    // onExpire = mullvaden hann försvinna → miss om spelet kör och inte pausat
    mole.appear(() => {
      this._activeMoles.delete(mole);
      if (this.state.running && !this.state.paused) {
        this.state.misses += 1;
        this.updateHud();
      }
    });
  }

  handleBoardClick(e) {
    const cell = e.target.closest('.cell');
    if (!cell || !this.state.running || this.state.paused) return;

    const hitMole = [...this._activeMoles].find(
      (mole) => mole.cellEl === cell && mole.isVisible()
    );

    if (hitMole) {
      hitMole.disappear();
      this._activeMoles.delete(hitMole);
      this.state.score += 1;
    } else {
      this.state.misses += 1;
    }

    this.updateHud();
  }

  updateHud() {
    this.scoreEl.textContent = `Poäng: ${this.state.score}`;
    this.timeEl.textContent = `Tid: ${this.state.timeLeft}`;
    this.missesEl.textContent = `Missar: ${this.state.misses}`;
  }
}
