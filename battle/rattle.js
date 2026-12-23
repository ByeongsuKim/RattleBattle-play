// Rattle로 컴파일한 프로그램을 브라우저에서 돌립니다. 바이트를 주면, 다음 입력을 기다릴 때까지 쓴 바이트를 돌려줍니다.
class RattleProgram {
  static async load(base64) {
    const text = atob(base64), bytes = new Uint8Array(text.length);
    for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
    const it = new RattleProgram();
    it.x = (await WebAssembly.instantiate(bytes)).instance.exports;
    it.start();
    return it;
  }
  start() { this.x.start(); this.ended = !this.x.run(); }
  send(bytes) {
    const x = this.x;
    new Uint8Array(x.memory.buffer, x.inbox(), bytes.length).set(bytes);
    x.give(bytes.length); this.ended = !x.run();
    if (this.ended && x.status() >= 1000) throw new Error('Rattle 프로그램이 멈췄습니다: ' + x.status());
    return new Uint8Array(x.memory.buffer, x.outbox(), x.size());
  }
  // 입력을 한 번에 다 받고 끝나는 프로그램에 씁니다.
  once(bytes) {
    this.start();
    const first = this.send(bytes).slice();
    if (this.ended) return first;
    this.x.give(0); this.x.close(); this.x.run();
    if (this.x.status() >= 1000) throw new Error('Rattle 프로그램이 멈췄습니다: ' + this.x.status());
    const rest = new Uint8Array(this.x.memory.buffer, this.x.outbox(), this.x.size()), all = new Uint8Array(first.length + rest.length);
    all.set(first); all.set(rest, first.length);
    return all;
  }
}
