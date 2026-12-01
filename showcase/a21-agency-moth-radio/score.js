{
  const letters = ['--', '---', '-', '....'];
  const unit = 0.125;
  let time = 0.50;
  const pulses = [];
  for (const [letter, symbols] of letters.entries()) {
    for (const [index, symbol] of [...symbols].entries()) {
      const length = (symbol === '-' ? 3 : 1) * unit;
      pulses.push({ letter, index, time, length });
      time += length + unit;
    }
    time += 2 * unit;
  }
  globalThis.mothScore = { pulses, letters, unit, duration: 6 };
}
