// Acumula producción y minutos de parada por línea.
export class ProductionSystem {
  constructor(lines) {
    this.byLine = new Map(
      lines.map((line) => [line.id, { lineId: line.id, rate: line.rate, produced: 0, downtime: 0 }]),
    );
  }

  accumulate(minutes, lineStateOf) {
    for (const entry of this.byLine.values()) {
      if (lineStateOf(entry.lineId) === 'running') entry.produced += entry.rate * minutes;
      else entry.downtime += minutes;
    }
  }

  lineEntry(lineId) {
    return this.byLine.get(lineId);
  }

  get totalProduced() {
    let total = 0;
    for (const entry of this.byLine.values()) total += entry.produced;
    return total;
  }

  get totalDowntime() {
    let total = 0;
    for (const entry of this.byLine.values()) total += entry.downtime;
    return total;
  }
}
