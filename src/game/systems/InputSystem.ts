export interface InputCommands {
  moveLeft: boolean;
  moveRight: boolean;
  fire: number | null;  // null=なし, 0/1/2=スロット番号
  selectSlot: number | null;
}

export class InputSystem {
  private keys: Record<string, boolean> = {};
  private pendingFire: number | null = null;

  public attach(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
  }

  public detach(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
  }

  /** 毎 fixedUpdate の先頭に呼ぶ。コマンドを返してpendingFireをリセット。 */
  public pollCommands(unlockedSlots: number): InputCommands {
    const fire = this.pendingFire;
    this.pendingFire = null;

    let selectSlot: number | null = null;
    if (this.keys['1'] && unlockedSlots >= 1) selectSlot = 0;
    if (this.keys['2'] && unlockedSlots >= 2) selectSlot = 1;
    if (this.keys['3'] && unlockedSlots >= 3) selectSlot = 2;

    return {
      moveLeft: !!(this.keys['ArrowLeft'] || this.keys['a'] || this.keys['A']),
      moveRight: !!(this.keys['ArrowRight'] || this.keys['d'] || this.keys['D']),
      fire,
      selectSlot,
    };
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    this.keys[e.key] = true;
    // スペースまたは専用キーで発射コマンドをキュー
    if (e.key === ' ') this.pendingFire = -1; // -1 = selectedSlotを使用
    if (e.key === 'j' || e.key === 'J' || e.key === 'q' || e.key === 'Q') this.pendingFire = 0;
    if (e.key === 'k' || e.key === 'K' || e.key === 'w' || e.key === 'W') this.pendingFire = 1;
    if (e.key === 'l' || e.key === 'L' || e.key === 'e' || e.key === 'E') this.pendingFire = 2;
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys[e.key] = false;
  };
}
