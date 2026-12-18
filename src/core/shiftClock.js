// Reloj del turno en minutos de juego (0 → duración). Formatea la hora de pared.
export class ShiftClock {
  constructor({ startHour, durationMinutes }) {
    this.startHour = startHour;
    this.durationMinutes = durationMinutes;
    this.elapsed = 0;
  }

  advance(minutes) {
    this.elapsed = Math.min(this.durationMinutes, this.elapsed + Math.max(0, minutes));
  }

  canFinish(minutes) {
    return !this.isOver && Number.isFinite(minutes) && minutes >= 0 && minutes <= this.remaining + 1e-9;
  }

  get isOver() {
    return this.elapsed >= this.durationMinutes - 1e-9;
  }

  get progress() {
    return this.elapsed / this.durationMinutes;
  }

  get remaining() {
    return Math.max(0, this.durationMinutes - this.elapsed);
  }

  formatTime(elapsed = this.elapsed) {
    const totalMinutes = Math.floor(this.startHour * 60 + elapsed);
    const hours = Math.floor(totalMinutes / 60) % 24;
    const minutes = totalMinutes % 60;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  }

  formatRange() {
    return `${this.formatTime(0)}–${this.formatTime(this.durationMinutes)}`;
  }
}
